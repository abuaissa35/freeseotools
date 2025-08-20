import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { CommercialIntentResult } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const COMMERCIAL_INTENT_PROMPT = `
**ROLE AND GOAL:**
You are an expert SEO and Conversion Rate Optimization (CRO) specialist. Your task is to analyze a list of keywords and determine the commercial intent behind each one.

**CONTEXT & DEFINITIONS:**
Commercial intent reflects how close a user is to making a purchase.
- **High Intent:** The user is ready to buy now. Keywords include "buy," "price," "coupon," "for sale," specific product model numbers. (e.g., "buy iPhone 15 pro max").
- **Medium Intent:** The user is actively researching and comparing options. Keywords include "best," "review," "vs," "top," "comparison." (e.g., "best noise cancelling headphones").
- **Low Intent:** The user is in the early stages of research, but the topic is product-aware. Keywords include "what is," "how does X work," but related to a product category. (e.g., "how do air fryers work").
- **None (Informational):** The user is purely looking for information with no clear path to a purchase. (e.g., "who is the president," "history of the internet").

**TASK INSTRUCTIONS:**
1.  **Analyze Each Keyword:** For every keyword in the user's list, determine its commercial intent.
2.  **Assign a Score:** Provide a 'commercialScore' from 0 to 100.
    - 90-100 for High intent.
    - 60-89 for Medium intent.
    - 20-59 for Low intent.
    - 0-19 for None/Informational.
3.  **Assign a Level:** Categorize the score into an 'intentLevel': 'High', 'Medium', 'Low', or 'None'.
4.  **Provide Reasoning:** Give a brief 'reasoning' explaining your classification (e.g., "Contains the transactional term 'buy'.", "Uses 'best', indicating a comparison of products.").
5.  **Return All Keywords:** Ensure every keyword from the input list is analyzed.

**INPUTS FROM USER:**
*   **Keyword List:** A list of keywords, one per line.

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects. Each object must contain the 'keyword', its 'commercialScore', its 'intentLevel', and its 'reasoning'.
`;

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Detecting Intent...</p>
    </div>
);

const getIntentLevelStyle = (level: CommercialIntentResult['intentLevel']) => {
  switch (level) {
    case 'High': return { text: 'text-red-800', bg: 'bg-red-100' };
    case 'Medium': return { text: 'text-purple-800', bg: 'bg-purple-100' };
    case 'Low': return { text: 'text-yellow-800', bg: 'bg-yellow-100' };
    case 'None': return { text: 'text-sky-800', bg: 'bg-sky-100' };
    default: return { text: 'text-slate-800', bg: 'bg-slate-100' };
  }
};

const CompetitionMeter: React.FC<{ score: number }> = ({ score }) => {
    const getScoreStyle = (s: number) => {
        if (s < 20) return { bg: 'bg-sky-500' }; // None
        if (s < 60) return { bg: 'bg-yellow-500' }; // Low
        if (s < 90) return { bg: 'bg-purple-500' }; // Medium
        return { bg: 'bg-red-500' }; // High
    };
    const style = getScoreStyle(score);
    const widthPercentage = Math.max(2, score); // give it a min width

    return (
        <div className="w-full">
            <div className="w-full bg-slate-200 rounded-full h-2.5">
                <div className={`${style.bg} h-2.5 rounded-full transition-all duration-500`} style={{ width: `${widthPercentage}%` }}></div>
            </div>
        </div>
    );
};


interface ResultCardProps {
    result: CommercialIntentResult;
}

const ResultCard: React.FC<ResultCardProps> = ({ result }) => {
    const style = getIntentLevelStyle(result.intentLevel);
    return (
        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
            <div className="flex justify-between items-start gap-4 mb-3">
                <h3 className="text-lg font-semibold text-slate-800 flex-grow">{result.keyword}</h3>
                <span className={`text-xs font-bold px-2 py-1 rounded-full whitespace-nowrap ${style.bg} ${style.text}`}>
                    {result.intentLevel} Intent
                </span>
            </div>
            <div className="flex items-center gap-4 mb-2">
                <span className="text-sm font-medium text-slate-600 w-28">Commercial Score</span>
                <CompetitionMeter score={result.commercialScore} />
                <span className="text-sm font-bold text-slate-800 w-8 text-right">{result.commercialScore}</span>
            </div>
            <p className="text-sm text-slate-500 italic"><strong>Reasoning:</strong> {result.reasoning}</p>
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

interface CommercialIntentDetectorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const CommercialIntentDetector: React.FC<CommercialIntentDetectorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [keywordInput, setKeywordInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<CommercialIntentResult[]>([]);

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
        const fullPrompt = `${COMMERCIAL_INTENT_PROMPT}\n\n${userInput}`;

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
                                commercialScore: { type: Type.INTEGER },
                                intentLevel: { type: Type.STRING, enum: ['High', 'Medium', 'Low', 'None'] },
                                reasoning: { type: Type.STRING },
                            },
                            required: ["keyword", "commercialScore", "intentLevel", "reasoning"]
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
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Commercial Intent Detector</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Analyze your keyword list to identify high-value, conversion-focused search terms.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div>
                        <label htmlFor="keywordInput" className={labelClasses}>Keyword List (one per line) <span className="text-red-500">*</span></label>
                        <textarea id="keywordInput" name="keywordInput" value={keywordInput} onChange={(e) => setKeywordInput(e.target.value)} className={formFieldClasses} required rows={10} placeholder="e.g., best coffee beans&#10;how to make espresso&#10;buy Breville espresso machine&#10;what is a flat white"></textarea>
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                        {isLoading ? ( <> <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div> Detecting... </> ) : ( 'Detect Commercial Intent' )}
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
                        <h3 className="text-xl font-medium text-slate-700">Ready to find buying keywords?</h3>
                        <p className="text-slate-500 mt-2">Paste your keyword list above to get a detailed analysis.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
            
            <div className="mt-20 max-w-4xl mx-auto">
                 <h2 className="text-2xl font-bold text-slate-800 mb-4 text-center">Frequently Asked Questions</h2>
                 <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                    <FaqAccordion title="Why should I care about commercial intent?">
                        <p>Keywords with high commercial intent are used by people who are close to making a purchase. Targeting these keywords in your product pages, service pages, and ad campaigns can lead to a much higher return on investment than targeting purely informational keywords.</p>
                    </FaqAccordion>
                     <FaqAccordion title="What's the difference between this and the Search Intent Analyzer?">
                        <p>The Search Intent Analyzer gives a broad classification (Informational, Commercial, etc.). This tool goes a step further by focusing specifically *within* the commercial and transactional space. It provides a granular score (0-100) to help you prioritize keywords that are most likely to lead to a sale.</p>
                    </FaqAccordion>
                 </div>
            </div>
        </ToolPageLayout>
    );
};

export default CommercialIntentDetector;