import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { FaqItem } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const FAQ_GENERATOR_PROMPT = `
**ROLE AND GOAL:**
You are an expert Content Strategist and Subject Matter Expert. Your mission is to generate a comprehensive, well-structured, and helpful FAQ (Frequently Asked Questions) list based on a user's topic.

**CONTEXT:**
A good FAQ section anticipates user questions, provides clear and concise answers, and improves user experience and SEO by directly addressing search queries.

**TASK INSTRUCTIONS:**
1.  **Analyze the Topic:** Deeply understand the user's primary topic and industry to anticipate the most relevant and common user questions.
2.  **Generate Q&A Pairs:** Generate a list of 10-15 relevant question-and-answer pairs.
3.  **Vary Question Difficulty:** Ensure the questions cover a range of complexities. For each Q&A pair, you MUST provide:
    -   A clear and concise 'question'.
    -   A helpful 'answer' that directly addresses the question. The answer length should correspond to the user's requested 'Answer Style'.
    -   A 'difficulty' level ('Basic', 'Intermediate', 'Advanced').
    -   A logical 'category' for the question (e.g., "General", "Technical", "Pricing", "Usage", "Troubleshooting").

**INPUTS FROM USER:**
*   **Primary Topic:** [User's Primary Topic]
*   **Industry/Niche (Optional):** [User's Industry]
*   **Answer Style:** [User's chosen style: Brief, Detailed, Comprehensive]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects. Each object represents an FAQ item and must conform to the specified schema.
`;


// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Generating FAQs...</p>
    </div>
);

interface ResultCardProps {
    result: FaqItem;
    onCopy: () => void;
    isCopied: boolean;
}

const FaqResult: React.FC<ResultCardProps> = ({ result, onCopy, isCopied }) => {
    const [isOpen, setIsOpen] = useState(false);

    const getDifficultyColor = (level: string) => {
        if (level === 'Basic') return 'bg-green-100 text-green-800';
        if (level === 'Intermediate') return 'bg-yellow-100 text-yellow-800';
        if (level === 'Advanced') return 'bg-red-100 text-red-800';
        return 'bg-slate-100 text-slate-800';
    };
    
    return (
        <div className="bg-white border border-slate-200 rounded-lg shadow-sm">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full text-left p-4 flex justify-between items-center hover:bg-slate-50"
            >
                <span className="font-semibold text-slate-800 flex-grow pr-4">{result.question}</span>
                <div className="flex-shrink-0 flex items-center gap-2">
                    <span className={`text-xs font-bold px-2 py-1 rounded-full ${getDifficultyColor(result.difficulty)}`}>{result.difficulty}</span>
                    <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 text-slate-500 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                </div>
            </button>
            {isOpen && (
                <div className="p-4 border-t border-slate-200">
                    <div className="flex justify-between items-start">
                         <p className="text-slate-600 whitespace-pre-line flex-grow">{result.answer}</p>
                         <button onClick={onCopy} title="Copy Q&A" className="ml-4 p-2 text-slate-500 hover:text-blue-600 rounded-full hover:bg-slate-100 transition-colors">
                             {isCopied ? (
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                             ) : (
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                             )}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

// --- MAIN COMPONENT ---

interface FaqGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const FaqGenerator: React.FC<FaqGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        primaryTopic: '',
        industry: '',
        answerStyle: 'Detailed',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<FaqItem[]>([]);
    const [copiedQuestion, setCopiedQuestion] = useState<string | null>(null);

    const handleCopy = (question: string, answer: string) => {
        const textToCopy = `Q: ${question}\nA: ${answer}`;
        navigator.clipboard.writeText(textToCopy);
        setCopiedQuestion(question);
        setTimeout(() => setCopiedQuestion(null), 2000);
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
          *   **Industry/Niche (Optional):** \`${formData.industry}\`
          *   **Answer Style:** \`${formData.answerStyle}\`
        `;
        const fullPrompt = `${FAQ_GENERATOR_PROMPT}\n\n${userInput}`;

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
                                question: { type: Type.STRING },
                                answer: { type: Type.STRING },
                                difficulty: { type: Type.STRING },
                                category: { type: Type.STRING },
                            },
                            required: ["question", "answer", "difficulty", "category"]
                        },
                    },
                },
            });

            const generatedFaqs = JSON.parse(response.text);
            setResults(generatedFaqs);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate FAQs. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.primaryTopic.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">FAQ Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Instantly generate comprehensive FAQ lists for any topic, product, or service.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div>
                        <label htmlFor="primaryTopic" className={labelClasses}>Primary Topic / Product Name <span className="text-red-500">*</span></label>
                        <input type="text" id="primaryTopic" name="primaryTopic" value={formData.primaryTopic} onChange={(e) => setFormData(p => ({...p, primaryTopic: e.target.value}))} className={formFieldClasses} required placeholder="e.g., Sourdough Bread, iPhone 15" />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="industry" className={labelClasses}>Industry / Niche (Optional)</label>
                            <input type="text" id="industry" name="industry" value={formData.industry} onChange={(e) => setFormData(p => ({...p, industry: e.target.value}))} className={formFieldClasses} placeholder="e.g., Home Baking, Consumer Electronics" />
                        </div>
                        <div>
                            <label htmlFor="answerStyle" className={labelClasses}>Answer Style</label>
                             <select id="answerStyle" name="answerStyle" value={formData.answerStyle} onChange={(e) => setFormData(p => ({...p, answerStyle: e.target.value}))} className={formFieldClasses}>
                                <option>Brief</option>
                                <option>Detailed</option>
                                <option>Comprehensive</option>
                            </select>
                        </div>
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                         {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Generating...' : 'Generate FAQs'}
                    </button>
                </form>
            </div>

            <div className="mt-12 max-w-4xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {!isLoading && results.length > 0 && (
                     <div className="space-y-4">
                      {results.map((result, index) => (
                          <FaqResult 
                            key={index} 
                            result={result} 
                            onCopy={() => handleCopy(result.question, result.answer)}
                            isCopied={copiedQuestion === result.question}
                          />
                        ))}
                    </div>
                )}

                {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Ready to answer your users' questions?</h3>
                        <p className="text-slate-500 mt-2">Enter your topic above to generate a helpful FAQ list.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />

        </ToolPageLayout>
    );
};

export default FaqGenerator;