import React, { useState, useMemo } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { SlugVariation } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const SLUG_VARIATIONS_PROMPT = `
**ROLE AND GOAL:**
You are an expert SEO specialist focused on URL optimization. Your task is to generate several different URL slug variations from a single page title, each following a different strategic approach.

**STRICT CONSTRAINTS:**
1.  All slugs MUST be lowercase and use hyphens for spaces.
2.  Remove all special characters.

**INPUTS FROM USER:**
*   Page Title: [User's Page Title]

**TASK INSTRUCTIONS:**
Generate 4-5 distinct slug variations. For each, you MUST:
1.  Follow a specific strategy from the list below.
2.  Provide the 'slug' itself.
3.  State the 'strategy' used (e.g., "Best Practice", "Descriptive", "Keyword-Focused", "Short & Sweet").
4.  Assign an 'seoScore' (0-100) indicating its optimization level for that specific strategy.

**STRATEGIES:**
*   **Best Practice:** The ideal balance. Remove stop words, keep it concise but understandable. (e.g., for "The Ultimate Guide to Baking Sourdough Bread", generate "ultimate-guide-sourdough-bread").
*   **Descriptive:** Keep more words for clarity, even if it's longer. Might keep some stop words for context. (e.g., "the-ultimate-guide-to-baking-sourdough-bread").
*   **Keyword-Focused:** Be ruthless. Cut down to only the absolute core keywords. (e.g., "sourdough-bread-guide").
*   **Short & Sweet:** Make it as short as humanly possible, almost like a URL shortener. Might use abbreviations. (e.g., "sourdough-guide").

**OUTPUT FORMAT:**
Provide your response as a JSON array of objects, each containing 'slug', 'strategy', and 'seoScore'.
`;

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 dark:border-blue-400"></div>
        <p className="ml-4 text-slate-600 dark:text-slate-400">Generating Variations...</p>
    </div>
);

interface ResultCardProps {
    result: SlugVariation;
    onCopy: () => void;
    isCopied: boolean;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, onCopy, isCopied }) => {
    const getScoreColor = (s: number) => {
        if (s < 85) return 'text-yellow-600 dark:text-yellow-400';
        return 'text-green-600 dark:text-green-400';
    };

    const getStrategyColor = (strategy: string) => {
        switch (strategy) {
            case 'Best Practice': return 'bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-300';
            case 'Descriptive': return 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-800 dark:text-indigo-300';
            case 'Keyword-Focused': return 'bg-purple-100 dark:bg-purple-900/50 text-purple-800 dark:text-purple-300';
            case 'Short & Sweet': return 'bg-pink-100 dark:bg-pink-900/50 text-pink-800 dark:text-pink-300';
            default: return 'bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-300';
        }
    };

    return (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow duration-200">
            <div className="flex justify-between items-start gap-4">
                <div className="flex-grow">
                    <p className="text-lg font-mono text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-slate-700 px-2 py-1 rounded-md inline-block">/{result.slug}</p>
                    <div className="flex items-center gap-4 mt-3">
                        <span className={`text-xs font-bold px-2 py-1 rounded-full ${getStrategyColor(result.strategy)}`}>
                            {result.strategy}
                        </span>
                         <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm text-slate-700 dark:text-slate-300">SEO Score:</span>
                            <span className={`font-bold text-xl ${getScoreColor(result.seoScore)}`}>{result.seoScore}</span>
                        </div>
                    </div>
                </div>
                <button onClick={onCopy} title="Copy slug" className="flex-shrink-0 p-2 text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors self-center">
                     {isCopied ? (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                     ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                     )}
                </button>
            </div>
        </div>
    );
};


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

// --- MAIN COMPONENT ---

interface SlugVariationsGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const SlugVariationsGenerator: React.FC<SlugVariationsGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [pageTitle, setPageTitle] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<SlugVariation[]>([]);
    const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

    const handleCopy = (slug: string) => {
        navigator.clipboard.writeText(slug);
        setCopiedSlug(slug);
        setTimeout(() => setCopiedSlug(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!pageTitle.trim()) {
            setError('Page Title is a required field.');
            return;
        }

        if (!apiKey) {
            setError('API Key not found. Please set your Gemini API Key in the settings.');
            return;
        }

        setIsLoading(true);
        setError(null);
        setResults([]);

        const userInput = `**Page Title:** \`${pageTitle}\``;
        const fullPrompt = `${SLUG_VARIATIONS_PROMPT}\n\n${userInput}`;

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
                                slug: { type: Type.STRING },
                                strategy: { type: Type.STRING },
                                seoScore: { type: Type.INTEGER },
                            },
                            required: ["slug", "strategy", "seoScore"]
                        },
                    },
                },
            });

            const generatedSlugs = JSON.parse(response.text);
            setResults(generatedSlugs);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate slug variations. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !pageTitle.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500";
    const labelClasses = "block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1";

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">Slug Variations Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600 dark:text-slate-400">Generate multiple URL slug options with different strategic approaches.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white dark:bg-slate-800 p-6 md:p-8 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
                    <div>
                        <label htmlFor="pageTitle" className={labelClasses}>Page Title or Headline <span className="text-red-500">*</span></label>
                        <input type="text" id="pageTitle" name="pageTitle" value={pageTitle} onChange={(e) => setPageTitle(e.target.value)} className={formFieldClasses} required placeholder="e.g., The Ultimate Guide to Baking Sourdough Bread" />
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 dark:disabled:bg-slate-600 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                        {isLoading ? (
                            <>
                                <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>
                                Generating...
                            </>
                        ) : (
                            'Generate Variations'
                        )}
                    </button>
                </form>
            </div>

            <div className="mt-12 max-w-4xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {!isLoading && results.length > 0 && (
                     <div className="space-y-4">
                        <h2 className="text-2xl font-bold text-slate-800 dark:text-white text-center mb-4">Generated Slug Variations:</h2>
                        {results.map((result, index) => (
                          <ResultCard 
                            key={index} 
                            result={result}
                            onCopy={() => handleCopy(result.slug)}
                            isCopied={copiedSlug === result.slug}
                          />
                        ))}
                    </div>
                )}

                {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 dark:bg-slate-800/50 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700">
                        <h3 className="text-xl font-medium text-slate-700 dark:text-slate-200">Need some URL options?</h3>
                        <p className="text-slate-500 dark:text-slate-400 mt-2">Enter your page title above and your slug variations will appear here.</p>
                    </div>
                )}
            </div>
            
            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />

            <div className="mt-20 max-w-4xl mx-auto">
                 <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-4 text-center">Frequently Asked Questions</h2>
                 <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
                    <FaqAccordion title="Why would I need different slug variations?">
                        <p>Different contexts call for different URL styles. A 'Best Practice' slug is great for your website's SEO. A 'Descriptive' slug might be better for sharing on a forum where clarity is key. A 'Short & Sweet' slug is perfect for social media platforms like Twitter where character space is limited.</p>
                    </FaqAccordion>
                     <FaqAccordion title="What's the difference between 'Descriptive' and 'Keyword-Focused'?">
                        <ul className="list-disc list-inside mt-2 space-y-1">
                          <li><strong>Descriptive</strong> slugs prioritize human readability, even if it makes the URL longer. They might keep some stop words (like 'to' or 'a') to maintain the natural flow of the phrase.</li>
                          <li><strong>Keyword-Focused</strong> slugs are more aggressive in their optimization. They cut everything except the absolute most important keywords to create a short, powerful slug for SEO.</li>
                        </ul>
                    </FaqAccordion>
                     <FaqAccordion title="Is a shorter slug always better for SEO?">
                        <p>Generally, yes. Shorter URLs are easier for users to read, copy, and share. Search engines also tend to prefer concise, clear URLs. However, a slug should never be so short that it becomes cryptic or loses its meaning. The 'Best Practice' variation is usually the ideal balance.</p>
                    </FaqAccordion>
                    <FaqAccordion title="Which variation should I choose?">
                        <p>For most blog posts and website pages, the **'Best Practice'** slug is your safest and most effective choice. Use the other variations for specific needs: **'Descriptive'** for when you need maximum clarity for human readers, and **'Short & Sweet'** for social media or places where space is tight.</p>
                    </FaqAccordion>
                 </div>
            </div>
        </ToolPageLayout>
    );
};

export default SlugVariationsGenerator;