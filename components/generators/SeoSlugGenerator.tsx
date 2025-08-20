import React, { useState, useMemo } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { SeoSlug } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const SEO_SLUG_PROMPT = `
**ROLE AND GOAL:**
You are an expert SEO specialist with a deep understanding of URL structure and optimization. Your task is to generate clean, keyword-rich, and user-friendly URL slugs from a given page title or headline.

**STRICT CONSTRAINTS:**
1.  **Lowercase:** All slugs MUST be in lowercase.
2.  **Hyphenated:** All spaces MUST be replaced with hyphens.
3.  **No Special Characters:** Remove all special characters (e.g., ?, !, :, ', ").
4.  **Remove Stop Words:** Remove common English stop words (e.g., "a", "an", "the", "in", "on", "is", "of", "for") to improve conciseness, unless they are essential for context.
5.  **Concise:** Keep slugs as short as possible while retaining the core keywords and meaning.

**INPUTS FROM USER:**
*   **Page Title:** [User's Page Title]

**TASK INSTRUCTIONS:**
1.  **Analyze Title:** Identify the primary keywords and core topic from the user's page title.
2.  **Generate Variations:** Generate 5-8 distinct, SEO-optimized slugs based on the title.
3.  **Provide Reasoning and Score:** For each slug, provide:
    - A brief 'reasoning' explaining the optimization performed (e.g., "Removed stop words for brevity," "Focused on primary keyword," "Simplified for clarity").
    - An 'seoScore' from 0-100, where a higher score indicates better optimization based on conciseness, keyword relevance, and adherence to best practices.

**OUTPUT FORMAT:**
Provide your response as a JSON array of objects. Each object must contain 'slug', 'reasoning', and 'seoScore'.
`;

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 dark:border-blue-400"></div>
        <p className="ml-4 text-slate-600 dark:text-slate-400">Generating Slugs...</p>
    </div>
);

interface ResultCardProps {
    result: SeoSlug;
    onCopy: () => void;
    isCopied: boolean;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, onCopy, isCopied }) => {
    const getScoreColor = (s: number) => {
        if (s < 85) return 'text-yellow-600 dark:text-yellow-400';
        return 'text-green-600 dark:text-green-400';
    };

    return (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow duration-200">
            <div className="flex justify-between items-start gap-4">
                <div className="flex-grow">
                    <p className="text-lg font-mono text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-slate-700 px-2 py-1 rounded-md inline-block">/{result.slug}</p>
                    <div className="flex items-center gap-4 mt-3">
                        <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm text-slate-700 dark:text-slate-300">SEO Score:</span>
                            <span className={`font-bold text-xl ${getScoreColor(result.seoScore)}`}>{result.seoScore}</span>
                        </div>
                        <p className="text-sm text-slate-600 dark:text-slate-400 border-l-2 border-slate-200 dark:border-slate-600 pl-4">{result.reasoning}</p>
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

interface SeoSlugGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const SeoSlugGenerator: React.FC<SeoSlugGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [pageTitle, setPageTitle] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<SeoSlug[]>([]);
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
        const fullPrompt = `${SEO_SLUG_PROMPT}\n\n${userInput}`;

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
                                reasoning: { type: Type.STRING },
                                seoScore: { type: Type.INTEGER },
                            },
                            required: ["slug", "reasoning", "seoScore"]
                        },
                    },
                },
            });

            const generatedSlugs = JSON.parse(response.text);
            setResults(generatedSlugs);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate slugs. Please check your API key and try again. Details: ${errorMessage}`);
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
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">SEO Slug Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600 dark:text-slate-400">Create clean, keyword-rich URL slugs that are easy for users and search engines to understand.</p>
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
                            'Generate Slugs'
                        )}
                    </button>
                </form>
            </div>

            <div className="mt-12 max-w-4xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {!isLoading && results.length > 0 && (
                     <div className="space-y-4">
                        <h2 className="text-2xl font-bold text-slate-800 dark:text-white text-center mb-4">Generated Slugs:</h2>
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
                        <h3 className="text-xl font-medium text-slate-700 dark:text-slate-200">Ready for a clean URL?</h3>
                        <p className="text-slate-500 dark:text-slate-400 mt-2">Enter your page title above and your optimized slugs will appear here.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
            
            <div className="mt-20 max-w-4xl mx-auto">
                 <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-4 text-center">Frequently Asked Questions</h2>
                 <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
                    <FaqAccordion title="What is a URL slug?">
                        <p>A URL slug is the part of a URL that comes after the domain name and identifies a specific page. For example, in `https://example.com/how-to-bake-bread`, the slug is `how-to-bake-bread`. It should be a concise, readable description of the page's content.</p>
                    </FaqAccordion>
                     <FaqAccordion title="Why are SEO-friendly slugs important?">
                        <p>Well-structured slugs are important for two main reasons:</p>
                        <ul className="list-disc list-inside mt-2 space-y-1">
                            <li><strong>User Experience:</strong> A clean slug helps users understand what the page is about before they even click on it.</li>
                            <li><strong>Search Engines:</strong> Keywords in the slug can help search engines like Google understand the page's topic, which can be a minor ranking factor.</li>
                        </ul>
                    </FaqAccordion>
                     <FaqAccordion title="What are 'stop words' and why are they removed?">
                        <p>Stop words are common words like "the," "a," "in," and "for." They are often removed from URL slugs to make them shorter and more focused on the important keywords. Since search engines usually ignore these words anyway, removing them cleans up the URL without losing any SEO value.</p>
                    </FaqAccordion>
                    <FaqAccordion title="Should my slug exactly match my page title?">
                        <p>Not necessarily. Page titles are written for humans and can be longer or more descriptive. Slugs should be short, concise, and focused on the core keywords for SEO and user-friendliness. It's best practice to create a shorter slug from a longer page title.</p>
                    </FaqAccordion>
                 </div>
            </div>
        </ToolPageLayout>
    );
};

export default SeoSlugGenerator;