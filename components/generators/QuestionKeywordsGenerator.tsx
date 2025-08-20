import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { QuestionKeywordCategory } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const QUESTION_KEYWORDS_PROMPT = `
**ROLE AND GOAL:**
You are a "People Also Ask" specialist and SEO content strategist. Your task is to take a primary topic and generate a comprehensive list of question-based keywords that real users are likely to ask on search engines like Google. The goal is to uncover the specific questions your audience has, allowing for the creation of targeted content.

**CONTEXT:**
Question keywords directly address user problems and are excellent for creating FAQ sections, blog posts, and video content. They often target the informational search intent.

**TASK INSTRUCTIONS:**
1.  **Analyze the Primary Topic:** Understand the core subject and its various facets.
2.  **Generate Questions:** Brainstorm a comprehensive list of questions (20-30) related to the topic.
3.  **Categorize by Interrogative Word:** Group the generated questions into logical categories based on the interrogative word used (e.g., "What", "Why", "How", "When", "Where", "Are/Can/Is").
4.  **Provide SEO Insights:** For each question, you MUST provide:
    -   An estimated 'searchVolume' level ('Low', 'Medium', 'High').
    -   The most likely user 'intent' ('Informational', 'Commercial', 'Navigational', 'Transactional').

**INPUTS FROM USER:**
*   **Primary Topic:** [User's Primary Topic]
*   **Industry/Niche (Optional):** [User's Industry]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects. Each object represents a category and must contain a 'categoryName' (e.g., "What Questions") and an array of 'keywords'. Each keyword object within this array must contain the 'question', its 'intent', and its 'searchVolume'.
`;

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 dark:border-blue-400"></div>
        <p className="ml-4 text-slate-600 dark:text-slate-400">Generating Questions...</p>
    </div>
);

const FaqAccordion: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => {
    const [isOpen, setIsOpen] = useState(false);
    return (
        <div className="border-b border-slate-200 dark:border-slate-700">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full text-left py-4 flex justify-between items-center text-slate-800 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 focus:outline-none"
            >
                <span className="font-medium">{title}</span>
                <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
            </button>
            {isOpen && <div className="pb-4 text-slate-600 dark:text-slate-400">{children}</div>}
        </div>
    );
};

const getIntentBadgeColor = (intent: 'Informational' | 'Commercial' | 'Navigational' | 'Transactional') => {
  switch (intent) {
    case 'Informational': return 'bg-sky-100 dark:bg-sky-900/50 text-sky-800 dark:text-sky-300';
    case 'Commercial': return 'bg-purple-100 dark:bg-purple-900/50 text-purple-800 dark:text-purple-300';
    case 'Navigational': return 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-800 dark:text-indigo-300';
    case 'Transactional': return 'bg-rose-100 dark:bg-rose-900/50 text-rose-800 dark:text-rose-300';
    default: return 'bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-300';
  }
};

// --- MAIN COMPONENT ---

interface QuestionKeywordsGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const QuestionKeywordsGenerator: React.FC<QuestionKeywordsGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        primaryTopic: '',
        niche: '',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<QuestionKeywordCategory[]>([]);
    const [copiedKeyword, setCopiedKeyword] = useState<string | null>(null);

    const handleCopy = (term: string, isAll = false, keywords: { question: string }[] = []) => {
        const textToCopy = isAll ? keywords.map(k => k.question).join('\n') : term;
        navigator.clipboard.writeText(textToCopy);
        setCopiedKeyword(term);
        setTimeout(() => setCopiedKeyword(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.primaryTopic.trim()) {
            setError('Primary Topic is a required field.');
            return;
        }

        if (!apiKey) {
            setError('API Key not found. Please set your Gemini API Key in the settings.');
            return;
        }

        setIsLoading(true);
        setError(null);
        setResults([]);

        const userInput = `
          **INPUTS FROM USER:**
          *   **Primary Topic:** \`${formData.primaryTopic}\`
          *   **Industry/Niche (Optional):** \`${formData.niche}\`
        `;
        const fullPrompt = `${QUESTION_KEYWORDS_PROMPT}\n\n${userInput}`;

        try {
            const ai = new GoogleGenAI({ apiKey });
            const response = await ai.models.generateContent({
                model: "gemini-2.5-flash",
                contents: fullPrompt,
                config: {
                    responseMimeType: "application/json",
                    responseSchema: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                categoryName: { type: Type.STRING },
                                keywords: {
                                    type: Type.ARRAY,
                                    items: {
                                        type: Type.OBJECT,
                                        properties: {
                                            question: { type: Type.STRING },
                                            intent: { type: Type.STRING, enum: ['Informational', 'Commercial', 'Navigational', 'Transactional'] },
                                            searchVolume: { type: Type.STRING, enum: ['Low', 'Medium', 'High'] },
                                        },
                                        required: ["question", "intent", "searchVolume"]
                                    }
                                }
                            },
                            required: ["categoryName", "keywords"]
                        },
                    },
                },
            });

            const generatedKeywords = JSON.parse(response.text);
            setResults(generatedKeywords);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate questions. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.primaryTopic.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500";
    const labelClasses = "block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1";

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">Question Keywords Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600 dark:text-slate-400">Discover what your audience is asking with "People Also Ask" style keyword suggestions.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white dark:bg-slate-800 p-6 md:p-8 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="primaryTopic" className={labelClasses}>Primary Topic <span className="text-red-500">*</span></label>
                            <input type="text" id="primaryTopic" name="primaryTopic" value={formData.primaryTopic} onChange={(e) => setFormData({...formData, primaryTopic: e.target.value})} className={formFieldClasses} required placeholder="e.g., sourdough bread" />
                        </div>
                        <div>
                            <label htmlFor="niche" className={labelClasses}>Industry / Niche (Optional)</label>
                            <input type="text" id="niche" name="niche" value={formData.niche} onChange={(e) => setFormData({...formData, niche: e.target.value})} className={formFieldClasses} placeholder="e.g., home baking" />
                        </div>
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 dark:disabled:bg-slate-600 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                        {isLoading ? ( <> <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div> Generating... </> ) : ( 'Generate Questions' )}
                    </button>
                </form>
            </div>

            <div className="mt-12 max-w-7xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {!isLoading && results.length > 0 && (
                     <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {results.map((category, index) => (
                            <div key={index} className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg flex flex-col">
                                <div className="flex justify-between items-center mb-4 border-b-2 border-blue-200 dark:border-blue-800 pb-3">
                                    <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">{category.categoryName}</h3>
                                    <button onClick={() => handleCopy(category.categoryName, true, category.keywords)} className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 flex items-center gap-1.5 transition-colors">
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                        </svg>
                                        {copiedKeyword === category.categoryName ? 'Copied!' : 'Copy All'}
                                    </button>
                                </div>
                                <div className="space-y-1">
                                    {category.keywords.map((keyword, kIndex) => (
                                        <div key={kIndex} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700/50 transition-colors border-b border-slate-100 dark:border-slate-700 last:border-b-0">
                                            <button onClick={() => handleCopy(keyword.question)} className="text-left font-medium text-slate-800 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 w-full break-words flex-1">
                                                {copiedKeyword === keyword.question ? <span className="text-green-600 dark:text-green-400 font-bold">Copied!</span> : keyword.question}
                                            </button>
                                            <div className="flex items-center gap-2 flex-shrink-0 self-start sm:self-center">
                                                <span className="inline-flex items-center gap-1.5 py-1 px-2.5 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-300">
                                                    Volume: <strong className="ml-1">{keyword.searchVolume}</strong>
                                                </span>
                                                <span className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${getIntentBadgeColor(keyword.intent)}`}>
                                                    {keyword.intent}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 dark:bg-slate-800/50 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700">
                        <h3 className="text-xl font-medium text-slate-700 dark:text-slate-200">Ready to uncover user questions?</h3>
                        <p className="text-slate-500 dark:text-slate-400 mt-2">Enter your topic above to find out what people are asking.</p>
                    </div>
                )}
            </div>
            
            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />

            <div className="mt-20 max-w-4xl mx-auto">
                 <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-4 text-center">Frequently Asked Questions</h2>
                 <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
                    <FaqAccordion title="Why should I target question keywords?">
                        <p>Question keywords are powerful because they directly match user intent. When you answer a specific question, you provide immense value, which builds trust. This type of content is also ideal for capturing featured snippets (answer boxes) on Google and for optimizing for voice search.</p>
                    </FaqAccordion>
                     <FaqAccordion title="How should I use these questions in my content?">
                        <p>These questions are perfect for:</p>
                        <ul className="list-disc list-inside mt-2 space-y-1">
                            <li>Creating an FAQ section on a product or service page.</li>
                            <li>Using as H2 or H3 subheadings within a blog post.</li>
                            <li>Inspiring new blog post ideas, where each post answers one of the more complex questions.</li>
                            <li>Scripting video content that addresses these common queries.</li>
                        </ul>
                    </FaqAccordion>
                     <FaqAccordion title="What is 'User Intent'?">
                        <p>User intent is the 'why' behind a search query. Understanding it helps you create content that satisfies the user's needs.</p>
                        <ul className="list-disc list-inside mt-2 space-y-1">
                           <li><strong>Informational:</strong> The user wants to learn something (e.g., "what is..."). Your content should be educational and comprehensive.</li>
                           <li><strong>Commercial:</strong> The user is researching before making a purchase (e.g., "best..."). Your content should be comparative and helpful.</li>
                           <li><strong>Navigational:</strong> The user wants to go to a specific website (e.g., "youtube"). It's hard to rank for these unless you are the brand.</li>
                           <li><strong>Transactional:</strong> The user wants to complete an action, like buying something (e.g., "buy...").</li>
                        </ul>
                    </FaqAccordion>
                 </div>
            </div>
        </ToolPageLayout>
    );
};

export default QuestionKeywordsGenerator;