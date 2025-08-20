import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { BreadcrumbResult } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const BREADCRUMB_PROMPT = `
**ROLE AND GOAL:**
You are an expert in User Experience (UX) and SEO, specializing in website navigation. Your task is to generate clear, concise, and keyword-rich breadcrumb navigation text from a given page title and its site hierarchy.

**STRICT CONSTRAINTS:**
1.  **Concise:** Keep each part of the breadcrumb trail short and to the point.
2.  **Keyword-Rich:** Retain the most important keywords from the page title for the final part of the trail.
3.  **User-Friendly:** The path must be logical and easy for a user to understand their location on the site.

**INPUTS FROM USER:**
*   **Page Title:** [User's Page Title]
*   **Site Hierarchy (Optional):** [User's Site Hierarchy, e.g., Home > Blog > SEO]

**TASK INSTRUCTIONS:**
1.  **Analyze Inputs:** Understand the page's topic from the title and its position from the hierarchy.
2.  **Generate Variations:** Generate 4-6 distinct breadcrumb path variations.
3.  **Provide Rationale:** For each variation, provide a brief 'reasoning' explaining the optimization choices made (e.g., "Shortened for clarity while keeping the core topic," "Used a more descriptive keyword for the final step," "Simplified for mobile view").
4.  **Assign an SEO Score:** For each path, provide an 'seoScore' from 0-100, where a higher score indicates a better balance of user-friendliness, conciseness, and keyword relevance.


**Example Logic:**
- If Page Title is "The Ultimate Guide to Baking Sourdough Bread for Beginners"
- The final breadcrumb item should be a shortened, optimized version like "Beginner's Sourdough Guide" or "Baking Sourdough Bread".

**OUTPUT FORMAT:**
Provide your response as a JSON array of objects. Each object must contain 'path', 'reasoning', and 'seoScore'.
`;

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 dark:border-blue-400"></div>
        <p className="ml-4 text-slate-600 dark:text-slate-400">Generating Breadcrumbs...</p>
    </div>
);

interface ResultCardProps {
    result: BreadcrumbResult;
    onCopy: () => void;
    isCopied: boolean;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, onCopy, isCopied }) => {
    const breadcrumbParts = result.path.split('>').map(part => part.trim());
    const getScoreColor = (s: number) => {
        if (s < 85) return 'text-yellow-600 dark:text-yellow-400';
        return 'text-green-600 dark:text-green-400';
    };

    return (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow duration-200">
            <div className="flex justify-between items-start gap-4">
                <div className="flex-grow">
                    <div className="flex items-center flex-wrap text-sm text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-700 px-3 py-2 rounded-md">
                        {breadcrumbParts.map((part, index) => (
                            <React.Fragment key={index}>
                                <span className={index === breadcrumbParts.length - 1 ? 'font-bold text-slate-800 dark:text-slate-100' : 'hover:underline cursor-pointer'}>
                                    {part}
                                </span>
                                {index < breadcrumbParts.length - 1 && <span className="mx-2 text-slate-400 dark:text-slate-500">&gt;</span>}
                            </React.Fragment>
                        ))}
                    </div>
                     <div className="flex items-center gap-4 mt-3">
                        <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm text-slate-700 dark:text-slate-300">SEO Score:</span>
                            <span className={`font-bold text-xl ${getScoreColor(result.seoScore)}`}>{result.seoScore}</span>
                        </div>
                        <p className="text-sm text-slate-600 dark:text-slate-400 border-l-2 border-slate-200 dark:border-slate-600 pl-4">{result.reasoning}</p>
                    </div>
                </div>
                <button onClick={onCopy} title="Copy breadcrumb path" className="flex-shrink-0 p-2 text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors self-center">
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

interface BreadcrumbTextGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const BreadcrumbTextGenerator: React.FC<BreadcrumbTextGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        pageTitle: '',
        siteHierarchy: '',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<BreadcrumbResult[]>([]);
    const [copiedPath, setCopiedPath] = useState<string | null>(null);

    const handleCopy = (path: string) => {
        navigator.clipboard.writeText(path);
        setCopiedPath(path);
        setTimeout(() => setCopiedPath(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.pageTitle.trim()) {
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

        const userInput = `
          **INPUTS FROM USER:**
          *   **Page Title:** \`${formData.pageTitle}\`
          *   **Site Hierarchy (Optional):** \`${formData.siteHierarchy || 'Not provided'}\`
        `;
        const fullPrompt = `${BREADCRUMB_PROMPT}\n\n${userInput}`;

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
                                path: { type: Type.STRING },
                                reasoning: { type: Type.STRING },
                                seoScore: { type: Type.INTEGER },
                            },
                            required: ["path", "reasoning", "seoScore"]
                        },
                    },
                },
            });

            const generatedBreadcrumbs = JSON.parse(response.text);
            setResults(generatedBreadcrumbs);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate breadcrumbs. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.pageTitle.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500";
    const labelClasses = "block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1";

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">Breadcrumb Text Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600 dark:text-slate-400">Create clear and concise navigation paths that improve user experience and SEO.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white dark:bg-slate-800 p-6 md:p-8 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
                    <div>
                        <label htmlFor="pageTitle" className={labelClasses}>Page Title <span className="text-red-500">*</span></label>
                        <input type="text" id="pageTitle" name="pageTitle" value={formData.pageTitle} onChange={(e) => setFormData({...formData, pageTitle: e.target.value})} className={formFieldClasses} required placeholder="e.g., The Best Dog Breeds for Small Apartments" />
                    </div>
                    <div>
                        <label htmlFor="siteHierarchy" className={labelClasses}>Site Hierarchy (Optional)</label>
                        <input type="text" id="siteHierarchy" name="siteHierarchy" value={formData.siteHierarchy} onChange={(e) => setFormData({...formData, siteHierarchy: e.target.value})} className={formFieldClasses} placeholder="e.g., Home > Blog > Pets" />
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 dark:disabled:bg-slate-600 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                        {isLoading ? (
                            <>
                                <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>
                                Generating...
                            </>
                        ) : (
                            'Generate Breadcrumbs'
                        )}
                    </button>
                </form>
            </div>

            <div className="mt-12 max-w-4xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {!isLoading && results.length > 0 && (
                     <div className="space-y-4">
                        <h2 className="text-2xl font-bold text-slate-800 dark:text-white text-center mb-4">Generated Breadcrumbs:</h2>
                        {results.map((result, index) => (
                          <ResultCard 
                            key={index} 
                            result={result}
                            onCopy={() => handleCopy(result.path)}
                            isCopied={copiedPath === result.path}
                          />
                        ))}
                    </div>
                )}

                {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 dark:bg-slate-800/50 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700">
                        <h3 className="text-xl font-medium text-slate-700 dark:text-slate-200">Ready to improve your site navigation?</h3>
                        <p className="text-slate-500 dark:text-slate-400 mt-2">Enter your page title above and your optimized breadcrumbs will appear here.</p>
                    </div>
                )}
            </div>
            
            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />

            <div className="mt-20 max-w-4xl mx-auto">
                 <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-4 text-center">Frequently Asked Questions</h2>
                 <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
                    <FaqAccordion title="What are breadcrumbs?">
                        <p>Breadcrumbs are a type of secondary navigation scheme that reveals the user’s location in a website. They trace a path from the user's current page back to the homepage. For example: `Home > Services > Web Design`.</p>
                    </FaqAccordion>
                     <FaqAccordion title="Why are breadcrumbs important for SEO and UX?">
                        <p>Breadcrumbs are great for both users and search engines:</p>
                        <ul className="list-disc list-inside mt-2 space-y-1">
                            <li><strong>For Users (UX):</strong> They help users understand their location on your site and easily navigate back to higher-level pages.</li>
                            <li><strong>For SEO:</strong> They provide clear navigation paths for search engine crawlers, helping them understand your site structure. Google also sometimes shows breadcrumbs in search results, which can make your listing more appealing.</li>
                        </ul>
                    </FaqAccordion>
                     <FaqAccordion title="What makes a good breadcrumb?">
                        <p>A good breadcrumb is logical, concise, and accurate. It should clearly show the hierarchy of the site and the last item in the trail should be the title of the current page (often shortened for clarity).</p>
                    </FaqAccordion>
                    <FaqAccordion title="Why is the Site Hierarchy input optional?">
                        <p>If you provide the hierarchy, the AI can create a more accurate and context-aware breadcrumb. If you leave it blank, the AI will generate logical paths based on the page title alone, which is still very useful for brainstorming how your content might fit into a site structure.</p>
                    </FaqAccordion>
                 </div>
            </div>
        </ToolPageLayout>
    );
};

export default BreadcrumbTextGenerator;