
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { MetaDescription } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const META_DESCRIPTION_PROMPT = `
**ROLE AND GOAL:**
You are an expert SEO copywriter and digital marketing specialist. Your primary task is to generate compelling, SEO-optimized meta descriptions based on user-provided details. The goal is to create descriptions that are highly relevant, enticing to users on a search engine results page (SERP), and designed to maximize click-through rate (CTR).

**WRITING STYLE:**
While adhering to the character limit, write in a compelling, human-first style. Use an active voice and speak directly to the user ("you") to answer their implicit question: "Is this the right link for me?". Focus on benefits, not just features.

**STRICT CONSTRAINTS:**
1.  **Character Count:** Each meta description MUST be between 140 and 160 characters. This is a non-negotiable rule.
2.  **Clarity and Flow:** The description must be a complete, grammatically correct sentence or two. It must sound natural and human-written, not like a list of keywords.
3.  **No Quotation Marks:** Do not wrap the final description in quotation marks.

**TASK INSTRUCTIONS:**
1.  **Analyze the Core Value:** First, deeply analyze the **Page Content Summary** to understand the page's core purpose and the primary benefit for the user. What problem does it solve? What question does it answer?
2.  **Integrate Primary Keyword:** Seamlessly and naturally integrate the **Primary Keyword** into the description. It should appear as early as possible without sacrificing readability.
3.  **Incorporate Secondary Keywords:** If **Secondary Keywords** are provided, try to include one or two if they fit naturally and add value. Do not force them in if it makes the description awkward.
4.  **Adopt the Tone:** Write the entire description in the specified **Tone of Voice**.
5.  **Add a Call to Action:** Conclude the description with a strong call-to-action.
    *   If a specific **Call to Action** is provided (e.g., "Shop Now"), use that exact phrase.
    *   If the user selected "Let AI Decide," choose the most logical CTA based on the content summary (e.g., use "Learn More" for a blog post, "Shop Now" for a product category, "Get Started" for a service).
    *   If the user selected "No CTA," end the description with a compelling statement instead.
6.  **Generate Variations:** Provide 10 distinct variations of the meta description. Each should offer a slightly different angle or hook while adhering to all constraints.
`;

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 dark:border-blue-400"></div>
        <p className="ml-4 text-slate-600 dark:text-slate-400">Generating Descriptions...</p>
    </div>
);

interface ResultCardProps {
    result: MetaDescription;
    onCopy: () => void;
    isCopied: boolean;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, onCopy, isCopied }) => {
    const getCharCountColor = (count: number) => {
        if (count > 160 || count < 120) return 'text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-900/50';
        if (count >= 140 && count <= 160) return 'text-green-600 dark:text-green-400 bg-green-100 dark:bg-green-900/50';
        return 'text-yellow-600 dark:text-yellow-400 bg-yellow-100 dark:bg-yellow-900/50';
    };

    return (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow duration-200">
            <p className="text-slate-700 dark:text-slate-300 mb-3">{result.description}</p>
            <div className="flex justify-between items-center">
                <span className={`text-xs font-bold px-2 py-1 rounded-full ${getCharCountColor(result.char_count)}`}>
                    {result.char_count} / 160 characters
                </span>
                <button onClick={onCopy} title="Copy description" className="flex-shrink-0 p-2 text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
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
        <div className="border-b border-slate-200 dark:border-slate-700 last:border-b-0">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full text-left py-4 flex justify-between items-center text-slate-800 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 focus:outline-none"
            >
                <span className="font-medium">{title}</span>
                <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
            </button>
            {isOpen && <div className="pb-4 text-slate-600 dark:text-slate-400 space-y-2">{children}</div>}
        </div>
    );
};


// --- MAIN COMPONENT ---

interface MetaDescriptionGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const MetaDescriptionGenerator: React.FC<MetaDescriptionGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        primaryKeyword: '',
        contentSummary: '',
        secondaryKeywords: '',
        toneOfVoice: 'Friendly',
        callToAction: 'Let AI Decide',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<MetaDescription[]>([]);
    const [copiedDesc, setCopiedDesc] = useState<string | null>(null);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleCopy = (description: string) => {
        navigator.clipboard.writeText(description);
        setCopiedDesc(description);
        setTimeout(() => setCopiedDesc(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.primaryKeyword.trim() || !formData.contentSummary.trim()) {
            setError('Primary Keyword and Content Summary are required fields.');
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
          *   **Page Content Summary:** \`${formData.contentSummary}\`
          *   **Secondary Keywords:** \`${formData.secondaryKeywords || 'none'}\`
          *   **Tone of Voice:** \`${formData.toneOfVoice}\`
          *   **Call to Action (CTA):** \`${formData.callToAction}\`
        `;
        const fullPrompt = `${META_DESCRIPTION_PROMPT}\n\n${userInput}`;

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
                                description: { type: Type.STRING },
                                char_count: { type: Type.INTEGER },
                            },
                            required: ["description", "char_count"]
                        },
                    },
                },
            });

            const generatedDescriptions = JSON.parse(response.text);
            setResults(generatedDescriptions);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate descriptions. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.primaryKeyword.trim() || !formData.contentSummary.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500";
    const labelClasses = "block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1";
    const helpTextClasses = "text-xs text-slate-500 dark:text-slate-400 mt-1";

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">Instantly Create SEO-Friendly Meta Descriptions</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600 dark:text-slate-400">Craft compelling, keyword-rich meta descriptions that boost your click-through rates and improve your search engine rankings.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white dark:bg-slate-800 p-6 md:p-8 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
                    <div>
                        <label htmlFor="primaryKeyword" className={labelClasses}>Primary Keyword(s) <span className="text-red-500">*</span></label>
                        <input type="text" id="primaryKeyword" name="primaryKeyword" value={formData.primaryKeyword} onChange={handleInputChange} className={formFieldClasses} required placeholder="e.g., sustainable dog toys, digital marketing course" />
                        <p className={helpTextClasses}>Enter the main search term you want this page to rank for. This is the most important input.</p>
                    </div>
                     <div>
                        <label htmlFor="contentSummary" className={labelClasses}>Page Content Summary <span className="text-red-500">*</span></label>
                        <textarea id="contentSummary" name="contentSummary" value={formData.contentSummary} onChange={handleInputChange} className={formFieldClasses} required rows={4} placeholder="e.g., A blog post comparing the top 10 eco-friendly dog toys made from recycled materials, focusing on durability and safety for large breeds."></textarea>
                        <p className={helpTextClasses}>Briefly describe what your page is about. The more detail you provide, the more relevant the meta description will be.</p>
                    </div>
                     <div>
                        <label htmlFor="secondaryKeywords" className={labelClasses}>Secondary Keywords (Optional)</label>
                        <input type="text" id="secondaryKeywords" name="secondaryKeywords" value={formData.secondaryKeywords} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., eco-friendly pet products, non-toxic chew toys" />
                        <p className={helpTextClasses}>Add related keywords to create a richer, more comprehensive description.</p>
                    </div>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="toneOfVoice" className={labelClasses}>Tone of Voice</label>
                            <select id="toneOfVoice" name="toneOfVoice" value={formData.toneOfVoice} onChange={handleInputChange} className={formFieldClasses}>
                                <option>Professional</option>
                                <option>Friendly</option>
                                <option>Witty</option>
                                <option>Persuasive</option>
                                <option>Informational</option>
                                <option>Bold</option>
                            </select>
                        </div>
                        <div>
                            <label htmlFor="callToAction" className={labelClasses}>Call to Action</label>
                            <select id="callToAction" name="callToAction" value={formData.callToAction} onChange={handleInputChange} className={formFieldClasses}>
                                <option>Let AI Decide</option>
                                <option>Learn More</option>
                                <option>Shop Now</option>
                                <option>Get Started</option>
                                <option>Read More</option>
                                <option>Discover How</option>
                                <option>Sign Up Free</option>
                                <option>No CTA</option>
                            </select>
                        </div>
                    </div>

                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 dark:disabled:bg-slate-600 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                        {isLoading ? (
                            <>
                                <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>
                                Generating...
                            </>
                        ) : (
                            '✨ Generate Descriptions'
                        )}
                    </button>
                </form>
            </div>

            <div className="mt-12 max-w-4xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {!isLoading && results.length > 0 && (
                     <div className="space-y-4">
                        <h2 className="text-2xl font-bold text-slate-800 dark:text-white text-center mb-4">Your Generated Meta Descriptions:</h2>
                        {results.map((result, index) => (
                          <ResultCard 
                            key={index} 
                            result={result}
                            onCopy={() => handleCopy(result.description)}
                            isCopied={copiedDesc === result.description}
                          />
                        ))}
                        <div className="pt-4 text-center">
                            <button onClick={handleSubmit} disabled={isLoading} className="text-blue-600 dark:text-blue-400 font-semibold hover:underline">
                                Generate More
                            </button>
                        </div>
                    </div>
                )}

                {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 dark:bg-slate-800/50 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700">
                        <h3 className="text-xl font-medium text-slate-700 dark:text-slate-200">Ready to boost your CTR?</h3>
                        <p className="text-slate-500 dark:text-slate-400 mt-2">Fill out the form above and your SEO-optimized meta descriptions will appear here.</p>
                    </div>
                )}
            </div>
            
            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />

            <div className="mt-20 max-w-4xl mx-auto">
                 <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-4 text-center">Frequently Asked Questions</h2>
                 <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
                    <FaqAccordion title="What makes a great meta description?">
                        <p>A meta description is your 160-character sales pitch on Google. A great one should:</p>
                        <ul className="list-disc list-inside space-y-1 mt-2">
                            <li>Be between 140-160 characters.</li>
                            <li>Include your primary keyword naturally.</li>
                            <li>Be descriptive, compelling, and match the content on the page.</li>
                            <li>Include a call-to-action (CTA) like "Learn more" or "Shop now".</li>
                        </ul>
                    </FaqAccordion>
                    <FaqAccordion title="Why is a meta description important for SEO?">
                        <p>While not a direct ranking factor, a well-written meta description dramatically impacts your click-through rate (CTR). A higher CTR signals to Google that your page is a valuable result for a query, which can indirectly improve your rankings over time.</p>
                    </FaqAccordion>
                     <FaqAccordion title="Will this tool guarantee my page will rank #1?">
                        <p>No tool can guarantee rankings. SEO is a complex strategy involving high-quality content, backlinks, and technical health. This tool helps you perfect one crucial piece of on-page SEO to make your result more appealing to users in search results.</p>
                    </FaqAccordion>
                     <FaqAccordion title="Can I edit the descriptions after they are generated?">
                        <p>Absolutely! Think of these as professionally crafted starting points. You should always review and tweak them to perfectly match your brand voice, add specific details, or test different angles.</p>
                    </FaqAccordion>
                 </div>
            </div>
        </ToolPageLayout>
    );
};

export default MetaDescriptionGenerator;
