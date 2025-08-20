import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { LsiKeywordCategory, LsiKeyword } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const LSI_KEYWORDS_PROMPT = `
**ROLE AND GOAL:**
You are an expert SEO and Content Strategist specializing in semantic analysis. Your primary task is to generate a comprehensive list of Latent Semantic Indexing (LSI) keywords and related topical entities for a given primary keyword. The goal is to help content creators build topical authority and create more comprehensive content that fully covers a subject.

**CONTEXT:**
LSI keywords are not just synonyms. They are terms and phrases that are semantically related and commonly found together in content about a specific topic. For example, for the topic "baking a cake," LSI keywords would include "flour," "sugar," "oven," "recipe," "frosting," and "mixer."

**TASK INSTRUCTIONS:**
1.  **Analyze the Primary Keyword:** Deeply understand the user's primary keyword/topic.
2.  **Generate Keywords:** Generate a list of 20-30 highly relevant LSI keywords and related phrases.
3.  **Group Logically:** Organize these keywords into 3-5 logical sub-categories that represent different facets of the main topic.
4.  **Provide Context:** For each keyword, provide a very brief 'relevance' description explaining why it's related to the main topic.
5.  **Assign Importance:** For each keyword, assign an 'importance' level ('High', 'Medium', 'Low') based on how critical it is for demonstrating topical authority. 'High' for core concepts, 'Medium' for important supporting terms, and 'Low' for contextual or niche terms.


**INPUTS FROM USER:**
*   **Primary Keyword:** [User's Primary Keyword]
*   **Industry/Niche (Optional):** [User's Industry]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects. Each object represents a category and must contain a 'categoryName' and an array of 'keywords'. Each keyword object within the array must contain a 'term', its 'relevance', and its 'importance'.
`;

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 dark:border-blue-400"></div>
        <p className="ml-4 text-slate-600 dark:text-slate-400">Discovering Keywords...</p>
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

const getKeywordColor = (importance: 'High' | 'Medium' | 'Low') => {
  switch (importance) {
    case 'High': return 'bg-green-100 dark:bg-green-900/50 text-green-800 dark:text-green-300 hover:bg-green-200 dark:hover:bg-green-900';
    case 'Medium': return 'bg-orange-100 dark:bg-orange-900/50 text-orange-800 dark:text-orange-300 hover:bg-orange-200 dark:hover:bg-orange-900';
    case 'Low': return 'bg-yellow-100 dark:bg-yellow-900/50 text-yellow-800 dark:text-yellow-300 hover:bg-yellow-200 dark:hover:bg-yellow-900';
    default: return 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600';
  }
};


// --- MAIN COMPONENT ---

interface LsiKeywordsGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const LsiKeywordsGenerator: React.FC<LsiKeywordsGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        primaryKeyword: '',
        niche: '',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<LsiKeywordCategory[]>([]);
    const [copiedKeyword, setCopiedKeyword] = useState<string | null>(null);

    const handleCopy = (term: string) => {
        navigator.clipboard.writeText(term);
        setCopiedKeyword(term);
        setTimeout(() => setCopiedKeyword(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.primaryKeyword.trim()) {
            setError('Primary Keyword is a required field.');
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
          *   **Primary Keyword:** \`${formData.primaryKeyword}\`
          *   **Industry/Niche (Optional):** \`${formData.niche}\`
        `;
        const fullPrompt = `${LSI_KEYWORDS_PROMPT}\n\n${userInput}`;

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
                                            term: { type: Type.STRING },
                                            relevance: { type: Type.STRING },
                                            importance: { type: Type.STRING, enum: ['High', 'Medium', 'Low'] },
                                        },
                                        required: ["term", "relevance", "importance"]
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
            setError(`Failed to generate keywords. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.primaryKeyword.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500";
    const labelClasses = "block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1";

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">LSI Keywords Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600 dark:text-slate-400">Discover semantically related keywords to build topical authority and create more comprehensive content.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white dark:bg-slate-800 p-6 md:p-8 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="primaryKeyword" className={labelClasses}>Primary Keyword / Topic <span className="text-red-500">*</span></label>
                            <input type="text" id="primaryKeyword" name="primaryKeyword" value={formData.primaryKeyword} onChange={(e) => setFormData({...formData, primaryKeyword: e.target.value})} className={formFieldClasses} required placeholder="e.g., content marketing" />
                        </div>
                        <div>
                            <label htmlFor="niche" className={labelClasses}>Industry / Niche (Optional)</label>
                            <input type="text" id="niche" name="niche" value={formData.niche} onChange={(e) => setFormData({...formData, niche: e.target.value})} className={formFieldClasses} placeholder="e.g., B2B SaaS" />
                        </div>
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 dark:disabled:bg-slate-600 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                        {isLoading ? (
                            <>
                                <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>
                                Generating...
                            </>
                        ) : (
                            'Generate LSI Keywords'
                        )}
                    </button>
                </form>
            </div>

            <div className="mt-12 max-w-5xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {!isLoading && results.length > 0 && (
                     <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {results.map((category, index) => (
                            <div key={index} className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
                                <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-4 border-b-2 border-blue-200 dark:border-blue-800 pb-2">{category.categoryName}</h3>
                                <div className="flex flex-wrap gap-2">
                                    {category.keywords.map((keyword, kIndex) => (
                                        <div key={kIndex} className="group relative">
                                            <button 
                                                onClick={() => handleCopy(keyword.term)} 
                                                className={`font-medium px-3 py-1 rounded-full text-sm transition-colors duration-200 ${getKeywordColor(keyword.importance)}`}
                                            >
                                                {copiedKeyword === keyword.term ? 'Copied!' : keyword.term}
                                            </button>
                                            <div className="absolute bottom-full mb-2 w-max max-w-xs left-1/2 -translate-x-1/2 bg-slate-800 text-white text-xs rounded py-1 px-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">
                                                {keyword.relevance}
                                                <div className="absolute top-full left-1/2 -translate-x-1/2 w-2 h-2 bg-slate-800 rotate-45"></div>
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
                        <h3 className="text-xl font-medium text-slate-700 dark:text-slate-200">Ready to build topical authority?</h3>
                        <p className="text-slate-500 dark:text-slate-400 mt-2">Enter your primary keyword above to discover related LSI keywords.</p>
                    </div>
                )}
            </div>
            
            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />

            <div className="mt-20 max-w-4xl mx-auto">
                 <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-4 text-center">Frequently Asked Questions</h2>
                 <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
                    <FaqAccordion title="What are LSI Keywords?">
                        <p>LSI stands for Latent Semantic Indexing. In simple terms, LSI keywords are words and phrases that are semantically related to a topic. Search engines like Google look for these related terms to understand the context and depth of your content. They are not just synonyms; they are concepts that are commonly found together.</p>
                    </FaqAccordion>
                     <FaqAccordion title="What do the keyword colors (importance levels) mean?">
                        <p>The colors help you prioritize which keywords to include in your content:</p>
                        <ul className="list-disc list-inside mt-2 space-y-1">
                            <li><strong className="text-green-700 dark:text-green-300">Green (High):</strong> Core concepts. These are essential for covering the topic thoroughly. Try to include most of these.</li>
                            <li><strong className="text-orange-700 dark:text-orange-300">Orange (Medium):</strong> Important supporting terms. These are great for subheadings and building out paragraphs.</li>
                            <li><strong className="text-yellow-700 dark:text-yellow-300">Yellow (Low):</strong> Contextual or niche terms. These are good for adding depth and answering very specific user questions.</li>
                        </ul>
                    </FaqAccordion>
                     <FaqAccordion title="Why are LSI Keywords important for SEO?">
                        <p>Using LSI keywords helps you in several ways:</p>
                        <ul className="list-disc list-inside mt-2 space-y-1">
                            <li><strong>Avoids Keyword Stuffing:</strong> It allows you to write naturally about a topic without repeating the same primary keyword over and over.</li>
                            <li><strong>Improves Topical Authority:</strong> It signals to search engines that you have a deep understanding of the subject, making your content appear more authoritative.</li>
                            <li><strong>Ranks for More Terms:</strong> Your content can rank for a wider variety of related search queries, not just your primary keyword.</li>
                        </ul>
                    </FaqAccordion>
                     <FaqAccordion title="How should I use these keywords in my content?">
                        <p>Sprinkle these keywords naturally throughout your content. Use them in subheadings (H2s, H3s), in the body paragraphs, in image alt text, and anywhere else they make sense. The goal is not to force them in, but to use them to write a more comprehensive and valuable piece of content that fully covers the topic.</p>
                    </FaqAccordion>
                    <FaqAccordion title="What's the difference between this and a regular keyword tool?">
                        <p>A regular keyword tool often gives you variations of your main keyword (e.g., for "running shoes," it might give you "best running shoes"). An LSI keyword generator gives you conceptually related terms (e.g., "marathon," "jogging," "footwear," "track," "sprinting"). This tool helps you build the 'universe' of terms around your topic.</p>
                    </FaqAccordion>
                 </div>
            </div>
        </ToolPageLayout>
    );
};

export default LsiKeywordsGenerator;