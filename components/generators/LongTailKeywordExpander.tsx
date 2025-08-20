import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { LongTailKeywordCategory } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const LONG_TAIL_EXPANDER_PROMPT = `
**ROLE AND GOAL:**
You are an expert Keyword Research Specialist. Your task is to take a short "seed" keyword and expand it into a comprehensive list of long-tail keywords that real users are searching for. The goal is to uncover specific, high-intent search queries.

**CONTEXT:**
Long-tail keywords are longer, more specific phrases. They have lower search volume but often higher conversion rates because they are more specific.

**TASK INSTRUCTIONS:**
1.  **Analyze the Seed Keyword:** Understand the core topic and likely user intents.
2.  **Generate Keywords:** Generate a list of 20-30 long-tail keyword variations.
3.  **Group by Strategy:** Organize these keywords into logical categories based on common search patterns like "Question-Based", "Comparison", "Benefit-Oriented", "Product/Service Specific", etc.
4.  **Provide SEO Metrics:** For each keyword, you MUST provide:
    -   An estimated 'searchVolume' (e.g., "Low", "Medium", "High", "Very High").
    -   An estimated 'competition' level ('Low', 'Medium', 'High').

**INPUTS FROM USER:**
*   **Seed Keyword:** [User's Seed Keyword]
*   **Industry/Niche (Optional):** [User's Industry]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects. Each object represents a category and must contain a 'categoryName' and an array of 'keywords'. Each keyword object must contain a 'term', its 'searchVolume', and its 'competition'.
`;

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 dark:border-blue-400"></div>
        <p className="ml-4 text-slate-600 dark:text-slate-400">Expanding Keywords...</p>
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

const getCompetitionBadgeColor = (competition: 'Low' | 'Medium' | 'High') => {
  switch (competition) {
    case 'Low': return 'bg-green-100 dark:bg-green-900/50 text-green-800 dark:text-green-300';
    case 'Medium': return 'bg-yellow-100 dark:bg-yellow-900/50 text-yellow-800 dark:text-yellow-300';
    case 'High': return 'bg-red-100 dark:bg-red-900/50 text-red-800 dark:text-red-300';
    default: return 'bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-300';
  }
};

// --- MAIN COMPONENT ---

interface LongTailKeywordExpanderProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const LongTailKeywordExpander: React.FC<LongTailKeywordExpanderProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        seedKeyword: '',
        niche: '',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<LongTailKeywordCategory[]>([]);
    const [copiedKeyword, setCopiedKeyword] = useState<string | null>(null);

    const handleCopy = (term: string, isAll = false, keywords: { term: string }[] = []) => {
        const textToCopy = isAll ? keywords.map(k => k.term).join('\n') : term;
        navigator.clipboard.writeText(textToCopy);
        setCopiedKeyword(term);
        setTimeout(() => setCopiedKeyword(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.seedKeyword.trim()) {
            setError('Seed Keyword is a required field.');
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
          *   **Seed Keyword:** \`${formData.seedKeyword}\`
          *   **Industry/Niche (Optional):** \`${formData.niche}\`
        `;
        const fullPrompt = `${LONG_TAIL_EXPANDER_PROMPT}\n\n${userInput}`;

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
                                            searchVolume: { type: Type.STRING },
                                            competition: { type: Type.STRING, enum: ['Low', 'Medium', 'High'] },
                                        },
                                        required: ["term", "searchVolume", "competition"]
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
    
    const isFormIncomplete = !formData.seedKeyword.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500";
    const labelClasses = "block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1";

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">Long-tail Keyword Expander</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600 dark:text-slate-400">Turn short seed keywords into a list of specific, high-intent long-tail phrases.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white dark:bg-slate-800 p-6 md:p-8 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="seedKeyword" className={labelClasses}>Seed Keyword <span className="text-red-500">*</span></label>
                            <input type="text" id="seedKeyword" name="seedKeyword" value={formData.seedKeyword} onChange={(e) => setFormData({...formData, seedKeyword: e.target.value})} className={formFieldClasses} required placeholder="e.g., leather jacket" />
                        </div>
                        <div>
                            <label htmlFor="niche" className={labelClasses}>Industry / Niche (Optional)</label>
                            <input type="text" id="niche" name="niche" value={formData.niche} onChange={(e) => setFormData({...formData, niche: e.target.value})} className={formFieldClasses} placeholder="e.g., sustainable fashion" />
                        </div>
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 dark:disabled:bg-slate-600 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                        {isLoading ? ( <> <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div> Generating... </> ) : ( 'Expand Keywords' )}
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
                                            <button onClick={() => handleCopy(keyword.term)} className="text-left font-medium text-slate-800 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 w-full break-words flex-1">
                                                {copiedKeyword === keyword.term ? <span className="text-green-600 dark:text-green-400 font-bold">Copied!</span> : keyword.term}
                                            </button>
                                            <div className="flex items-center gap-4 flex-shrink-0 self-start sm:self-center">
                                                <span className="inline-flex items-center gap-1.5 py-1 px-2.5 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-300">
                                                    Volume: <strong className="ml-1">{keyword.searchVolume}</strong>
                                                </span>
                                                <span className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${getCompetitionBadgeColor(keyword.competition)}`}>
                                                    {keyword.competition}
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
                        <h3 className="text-xl font-medium text-slate-700 dark:text-slate-200">Ready to go long-tail?</h3>
                        <p className="text-slate-500 dark:text-slate-400 mt-2">Enter your seed keyword above to find more specific, high-intent search phrases.</p>
                    </div>
                )}
            </div>
            
            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />

            <div className="mt-20 max-w-4xl mx-auto">
                 <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-4 text-center">Frequently Asked Questions</h2>
                 <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
                    <FaqAccordion title="What are long-tail keywords?">
                        <p>Long-tail keywords are longer, more specific search phrases. While fewer people search for them, the users who do are often more specific in their intent and closer to making a purchase or taking action. For example, "shoes" is a short-tail keyword, while "women's size 7 waterproof hiking boots" is a long-tail keyword.</p>
                    </FaqAccordion>
                     <FaqAccordion title="Why are long-tail keywords important for SEO?">
                        <p>They are important for several reasons:</p>
                        <ul className="list-disc list-inside mt-2 space-y-1">
                            <li><strong>Less Competition:</strong> It's much easier to rank for a specific phrase than a broad, popular one.</li>
                            <li><strong>Higher Conversion Rates:</strong> Users searching for specific things are often further along in the buying cycle.</li>
                            <li><strong>Voice Search:</strong> Long-tail keywords often mirror the natural language people use in voice search queries.</li>
                        </ul>
                    </FaqAccordion>
                     <FaqAccordion title="How should I interpret 'Search Volume' and 'Competition'?">
                        <p>These are estimates provided by the AI to help you prioritize:</p>
                        <ul className="list-disc list-inside mt-2 space-y-1">
                            <li><strong>Search Volume (Low/Medium/High):</strong> An estimate of how many people are searching for this term.</li>
                            <li><strong>Competition (Low/Medium/High):</strong> An estimate of how difficult it will be to rank on the first page of Google for this term.</li>
                        </ul>
                        <p className="mt-2">The sweet spot is often a keyword with 'Medium' or 'High' volume and 'Low' competition.</p>
                    </FaqAccordion>
                 </div>
            </div>
        </ToolPageLayout>
    );
};

export default LongTailKeywordExpander;