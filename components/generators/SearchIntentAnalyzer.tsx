import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { SearchIntentResult } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const SEARCH_INTENT_PROMPT = `
**ROLE AND GOAL:**
You are an expert SEO and Content Strategist specializing in search intent analysis. Your task is to analyze a list of keywords and accurately classify each one into one of the four primary search intent categories.

**CONTEXT & DEFINITIONS:**
Search intent is the 'why' behind a search query.
1.  **Informational:** The user is looking for information. Keywords often include question words ("what is", "how to"), or are broad topics (e.g., "baking bread", "history of Rome").
2.  **Navigational:** The user wants to go to a specific website or location. Keywords are usually brand names or specific sites (e.g., "youtube", "twitter login").
3.  **Commercial:** The user is researching before a purchase and comparing options. Keywords often include "best," "review," "comparison," "top," (e.g., "best running shoes", "iphone vs android").
4.  **Transactional:** The user is ready to make a purchase or take an immediate action. Keywords often include "buy," "price," "coupon," "download," "sign up" (e.g., "buy nike air max").

**TASK INSTRUCTIONS:**
1.  **Analyze Each Keyword:** For every keyword in the user's list, determine its primary search intent.
2.  **Assign a Confidence Score:** Provide a 'confidence' score from 0 to 100 indicating how certain you are of the classification.
3.  **Provide Reasoning:** Give a brief 'reasoning' explaining your classification (e.g., "Contains the question word 'how to', indicating a search for instructions.").
4.  **Return All Keywords:** Ensure every keyword from the input list is analyzed.

**INPUTS FROM USER:**
*   **Keyword List:** A list of keywords, one per line.

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects. Each object must contain the original 'keyword', its 'intent', the 'confidence' score, and the 'reasoning'.
`;

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Analyzing Intent...</p>
    </div>
);

const getIntentStyle = (intent: SearchIntentResult['intent']) => {
  switch (intent) {
    case 'Informational': return { text: 'text-sky-800', bg: 'bg-sky-100', border: 'border-sky-500' };
    case 'Commercial': return { text: 'text-purple-800', bg: 'bg-purple-100', border: 'border-purple-500' };
    case 'Navigational': return { text: 'text-indigo-800', bg: 'bg-indigo-100', border: 'border-indigo-500' };
    case 'Transactional': return { text: 'text-rose-800', bg: 'bg-rose-100', border: 'border-rose-500' };
    default: return { text: 'text-slate-800', bg: 'bg-slate-100', border: 'border-slate-500' };
  }
};

interface ResultCardProps {
    result: SearchIntentResult;
}

const ResultCard: React.FC<ResultCardProps> = ({ result }) => {
    const style = getIntentStyle(result.intent);
    return (
        <div className={`p-4 rounded-lg border-l-4 shadow-sm ${style.bg} ${style.border}`}>
            <div className="flex justify-between items-start gap-4">
                <h3 className="text-lg font-semibold text-slate-800">{result.keyword}</h3>
                <span className={`text-xs font-bold px-2 py-1 rounded-full whitespace-nowrap ${style.bg} ${style.text}`}>
                    {result.intent}
                </span>
            </div>
            <p className="text-sm text-slate-600 mt-2 italic"><strong>Reasoning:</strong> {result.reasoning}</p>
            <div className="text-right text-xs font-medium text-slate-500 mt-2">
                Confidence: {result.confidence}%
            </div>
        </div>
    );
};

const FaqAccordion: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => {
    const [isOpen, setIsOpen] = useState(false);
    return (
        <div className="border-b border-slate-200">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full text-left py-4 flex justify-between items-center text-slate-800 hover:text-blue-600 focus:outline-none"
            >
                <span className="font-medium">{title}</span>
                <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
            </button>
            {isOpen && <div className="pb-4 text-slate-600">{children}</div>}
        </div>
    );
};

// --- MAIN COMPONENT ---

interface SearchIntentAnalyzerProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const SearchIntentAnalyzer: React.FC<SearchIntentAnalyzerProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [keywordInput, setKeywordInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<SearchIntentResult[]>([]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const keywords = keywordInput.split('\n').filter(k => k.trim() !== '');
        if (keywords.length === 0) {
            setError('Please provide at least one keyword.');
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
          **Keyword List:** \n${keywords.join('\n')}
        `;
        const fullPrompt = `${SEARCH_INTENT_PROMPT}\n\n${userInput}`;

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
                                keyword: { type: Type.STRING },
                                intent: { type: Type.STRING, enum: ['Informational', 'Navigational', 'Commercial', 'Transactional'] },
                                confidence: { type: Type.INTEGER },
                                reasoning: { type: Type.STRING },
                            },
                            required: ["keyword", "intent", "confidence", "reasoning"]
                        },
                    },
                },
            });

            const intentResults = JSON.parse(response.text);
            setResults(intentResults);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to analyze intent. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = keywordInput.trim().length === 0;
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition font-mono text-sm";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Search Intent Analyzer</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Categorize your keywords by user intent to create perfectly aligned content.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div>
                        <label htmlFor="keywordInput" className={labelClasses}>Keyword List (one per line) <span className="text-red-500">*</span></label>
                        <textarea id="keywordInput" name="keywordInput" value={keywordInput} onChange={(e) => setKeywordInput(e.target.value)} className={formFieldClasses} required rows={10} placeholder="e.g., how to bake bread&#10;best running shoes&#10;buy iphone 15&#10;youtube"></textarea>
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                        {isLoading ? ( <> <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div> Analyzing... </> ) : ( 'Analyze Intent' )}
                    </button>
                </form>
            </div>

            <div className="mt-12 max-w-4xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {!isLoading && results.length > 0 && (
                     <div className="space-y-4">
                        {results.map((result, index) => (
                            <ResultCard key={index} result={result} />
                        ))}
                    </div>
                )}

                {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-50 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Ready to understand your audience?</h3>
                        <p className="text-slate-500 mt-2">Paste your keyword list above to get a detailed intent analysis.</p>
                    </div>
                )}
            </div>
            
            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />

            <div className="mt-20 max-w-4xl mx-auto">
                 <h2 className="text-2xl font-bold text-slate-800 mb-4 text-center">Frequently Asked Questions</h2>
                 <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                    <FaqAccordion title="Why is search intent important for SEO?">
                        <p>Search intent is arguably one of the most important ranking factors. Google's primary goal is to satisfy the user's need. If your content doesn't match the intent of a keyword, Google is unlikely to rank it highly, even if it's well-written. Aligning your content with the user's intent is crucial for success.</p>
                    </FaqAccordion>
                     <FaqAccordion title="How should I use this intent analysis?">
                        <p>Use the intent categories to guide your content creation:</p>
                        <ul className="list-disc list-inside mt-2 space-y-1">
                            <li><strong>Informational:</strong> Create comprehensive blog posts, guides, or tutorials.</li>
                            <li><strong>Commercial:</strong> Write detailed reviews, comparison articles, or "best of" lists.</li>
                            <li><strong>Transactional:</strong> Build optimized product pages or service pages with clear calls-to-action.</li>
                            <li><strong>Navigational:</strong> Ensure your homepage and key brand pages are clear and easy to find.</li>
                        </ul>
                    </FaqAccordion>
                 </div>
            </div>
        </ToolPageLayout>
    );
};

export default SearchIntentAnalyzer;