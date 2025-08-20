import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { CompetitorKeywordCategory } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const COMPETITOR_ANALYZER_PROMPT = `
**ROLE AND GOAL:**
You are an expert SEO and Content Strategist. Your task is to analyze a piece of text content from a competitor's webpage and extract all relevant keywords. You must categorize these keywords to provide actionable insights for understanding their SEO strategy.

**CONTEXT:**
You are analyzing a competitor's content to understand their keyword strategy. This helps in identifying content gaps and optimization opportunities. Your analysis should be thorough, identifying not just obvious keywords but also thematic phrases and questions.

**TASK INSTRUCTIONS:**
1.  **Analyze the provided text content.** Read through the entire text to understand its topic, structure, and intent.
2.  **Extract keywords and phrases.** Identify primary keywords (1-2 word core topics), long-tail keywords (3+ word specific phrases), and any questions present in the text (either as headings or in the body).
3.  **Group the keywords into logical categories:**
    *   "Primary Keywords"
    *   "Long-tail Phrases"
    *   "Question-Based Keywords"
4.  **Count Occurrences:** For each extracted keyword/phrase, accurately count how many times it appears in the provided text.
5.  **Assign Type:** Label each keyword with its corresponding type: 'Primary', 'Long-tail', or 'Question'.

**INPUTS FROM USER:**
*   **Content Body:** [User-pasted text]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects. Each object represents a category. The 'categoryName' must be one of the three specified above. The 'keywords' array must contain objects with 'term', 'type', and 'occurrences'.
`;

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Analyzing Content...</p>
    </div>
);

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

interface CompetitorKeywordsAnalyzerProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const CompetitorKeywordsAnalyzer: React.FC<CompetitorKeywordsAnalyzerProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [competitorContent, setCompetitorContent] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<CompetitorKeywordCategory[]>([]);
    const [copiedKeyword, setCopiedKeyword] = useState<string | null>(null);

    const handleCopy = (term: string, isAll = false, keywords: { term: string }[] = []) => {
        const textToCopy = isAll ? keywords.map(k => k.term).join('\n') : term;
        navigator.clipboard.writeText(textToCopy);
        setCopiedKeyword(term);
        setTimeout(() => setCopiedKeyword(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!competitorContent.trim()) {
            setError('Competitor Content is a required field.');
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
          **Content Body:** \`${competitorContent}\`
        `;
        const fullPrompt = `${COMPETITOR_ANALYZER_PROMPT}\n\n${userInput}`;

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
                                            type: { type: Type.STRING, enum: ['Primary', 'Long-tail', 'Question'] },
                                            occurrences: { type: Type.INTEGER },
                                        },
                                        required: ["term", "type", "occurrences"]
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
            setError(`Failed to analyze content. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !competitorContent.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Competitor Keywords Analyzer</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Extract and analyze the keyword strategy from your competitor's content.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div>
                        <label htmlFor="competitorContent" className={labelClasses}>Competitor Content <span className="text-red-500">*</span></label>
                        <textarea id="competitorContent" name="competitorContent" value={competitorContent} onChange={(e) => setCompetitorContent(e.target.value)} className={formFieldClasses} required rows={10} placeholder="Paste the full text from your competitor's article here..."></textarea>
                        <p className="text-xs text-slate-500 mt-2">
                           <strong>Note:</strong> We use a text input to avoid technical issues with scraping live websites (CORS). For best results, copy and paste the main body content of the competitor's page.
                        </p>
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                        {isLoading ? ( <> <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div> Analyzing... </> ) : ( 'Analyze Keywords' )}
                    </button>
                </form>
            </div>

            <div className="mt-12 max-w-7xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {!isLoading && results.length > 0 && (
                     <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {results.map((category, index) => (
                            <div key={index} className="bg-white p-5 rounded-xl border border-slate-200 shadow-lg flex flex-col">
                                <div className="flex justify-between items-center mb-4 border-b-2 border-blue-200 pb-3">
                                    <h3 className="text-xl font-bold text-slate-900">{category.categoryName}</h3>
                                    <button onClick={() => handleCopy(category.categoryName, true, category.keywords)} className="text-sm font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1.5 transition-colors">
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                        </svg>
                                        {copiedKeyword === category.categoryName ? 'Copied!' : 'Copy All'}
                                    </button>
                                </div>
                                <div className="space-y-1">
                                    {category.keywords.map((keyword, kIndex) => (
                                        <div key={kIndex} className="flex items-center justify-between gap-2 p-3 rounded-lg hover:bg-slate-100 transition-colors border-b border-slate-100 last:border-b-0">
                                            <button onClick={() => handleCopy(keyword.term)} className="text-left font-medium text-slate-800 hover:text-blue-600 w-full break-words flex-1">
                                                {copiedKeyword === keyword.term ? <span className="text-green-600 font-bold">Copied!</span> : keyword.term}
                                            </button>
                                            <div className="flex-shrink-0">
                                                 <span className="inline-flex items-center gap-1.5 py-1 px-2.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                                    Occurrences: <strong className="ml-1">{keyword.occurrences}</strong>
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
                    <div className="text-center py-16 px-6 bg-slate-50 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Ready to analyze your competition?</h3>
                        <p className="text-slate-500 mt-2">Paste your competitor's content above to get started.</p>
                    </div>
                )}
            </div>
            
            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
            
            <div className="mt-20 max-w-4xl mx-auto">
                 <h2 className="text-2xl font-bold text-slate-800 mb-4 text-center">Frequently Asked Questions</h2>
                 <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                    <FaqAccordion title="Why can't I just enter a URL?">
                        <p>Web browsers have security policies (like CORS) that prevent a website from directly fetching content from another website. To provide a reliable tool that works for everyone without needing a complex backend server, we use a text-pasting method. This ensures you can analyze any content you have access to.</p>
                    </FaqAccordion>
                     <FaqAccordion title="How should I use the extracted keywords?">
                        <p>This analysis gives you a blueprint of your competitor's on-page SEO strategy. You can use it to:</p>
                        <ul className="list-disc list-inside mt-2 space-y-1">
                            <li><strong>Identify Content Gaps:</strong> See which primary and long-tail keywords they are targeting that you might be missing.</li>
                            <li><strong>Improve Your Content:</strong> Ensure your content covers the topic more comprehensively by including relevant keywords and answering the questions they address.</li>
                            <li><strong>Find New Content Ideas:</strong> The "Question-Based Keywords" are a great source of inspiration for new blog posts or FAQ sections.</li>
                        </ul>
                    </FaqAccordion>
                     <FaqAccordion title="What do the keyword categories mean?">
                        <ul className="list-disc list-inside mt-2 space-y-1">
                           <li><strong>Primary Keywords:</strong> These are the main, high-level topics the content is about. They are usually 1-2 words long.</li>
                           <li><strong>Long-tail Phrases:</strong> These are more specific, multi-word phrases that target a more niche audience. They often have higher conversion intent.</li>
                           <li><strong>Question-Based Keywords:</strong> These are questions the content answers, perfect for capturing featured snippets on Google.</li>
                        </ul>
                    </FaqAccordion>
                 </div>
            </div>
        </ToolPageLayout>
    );
};

export default CompetitorKeywordsAnalyzer;