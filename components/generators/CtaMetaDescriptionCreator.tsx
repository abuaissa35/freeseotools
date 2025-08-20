
import React, { useState, useMemo } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { CtaMetaDescription } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const CTA_META_PROMPT = `
**ROLE AND GOAL:**
You are an expert Direct Response Copywriter and SEO specialist. Your primary task is to write meta descriptions (140-160 characters) that are entirely focused on driving a specific user action. The description must build desire and climax with a powerful Call-to-Action (CTA).

**STRICT CONSTRAINTS:**
1.  **Character Count:** Each meta description MUST be between 140 and 160 characters. This is non-negotiable.
2.  **Action-Oriented:** The entire description must lead towards the CTA.
3.  **Clarity and Flow:** The description must be grammatically correct and sound natural.
4.  **No Quotation Marks:** Do not wrap the final description in quotation marks.

**INPUTS FROM USER:**
*   Product/Service: [User's Product/Service]
*   Target Audience: [User's Target Audience]
*   Unique Benefit/Offer: [User's Benefit/Offer]
*   Call-to-Action (CTA) Type: [User's selected CTA]

**TASK INSTRUCTIONS:**
1.  **Understand the Offer:** Analyze the product/service and its unique benefit.
2.  **Craft the Hook:** Start with a compelling hook that speaks directly to the target audience's needs or desires.
3.  **Build Value:** Briefly explain the primary benefit.
4.  **Integrate the CTA:** End with the specified Call-to-Action. Make it a clear and direct command.
5.  **Score the Action:** Provide an 'actionScore' (0-100) that rates how effectively the description persuades the user to click and take action.
6.  **Identify the CTA:** State the exact 'ctaUsed' in your response.
7.  **Generate Variations:** Provide 8-10 distinct variations, each focused on driving the action.

**OUTPUT FORMAT:**
Provide your response as a JSON array of objects. Each object must contain 'description', 'characterCount', 'ctaUsed', and 'actionScore'.
`;

const callToActionOptions = [
    'Shop Now', 'Learn More', 'Sign Up Free', 'Get Started', 'Download Now',
    'Book Your Spot', 'Claim Your Offer', 'Request a Demo', 'Subscribe Today'
];


// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 dark:border-blue-400"></div>
        <p className="ml-4 text-slate-600 dark:text-slate-400">Creating Descriptions...</p>
    </div>
);

interface ResultCardProps {
    result: CtaMetaDescription;
    isFavorited: boolean;
    onToggleFavorite: () => void;
    onCopy: () => void;
    isCopied: boolean;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, isFavorited, onToggleFavorite, onCopy, isCopied }) => {
    const getScoreColor = (s: number) => {
        if (s < 60) return 'text-orange-500';
        if (s < 85) return 'text-yellow-600';
        return 'text-green-600';
    };
    
    const getCharCountColor = (count: number) => {
        if (count > 160 || count < 140) return 'text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-900/50';
        return 'text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-700';
    };

    return (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow duration-200">
            <div className="flex justify-between items-start gap-4">
                <p className="text-slate-700 dark:text-slate-300">{result.description}</p>
                <div className="flex flex-col justify-start items-center gap-2 self-stretch">
                    <button onClick={onToggleFavorite} title={isFavorited ? "Remove from favorites" : "Add to favorites"} className="p-2 text-slate-500 dark:text-slate-400 hover:text-yellow-500 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
                        <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 ${isFavorited ? 'text-yellow-400 fill-current' : 'text-slate-400'}`} viewBox="0 0 20 20" fill="none" stroke="currentColor">
                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" strokeWidth="1.25" />
                        </svg>
                    </button>
                    <button onClick={onCopy} title="Copy description" className="p-2 text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
                        {isCopied ? (
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                        ) : (
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                            </svg>
                        )}
                    </button>
                </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-x-3 gap-y-2 items-center text-xs">
                <span className={`font-bold px-2 py-0.5 rounded-full bg-green-100 dark:bg-green-900/50 ${getScoreColor(result.actionScore)}`}>
                    Action Score: {result.actionScore}
                </span>
                <span className="font-medium px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-300">
                    CTA: {result.ctaUsed}
                </span>
                <span className={`font-medium px-2 py-0.5 rounded-full ${getCharCountColor(result.characterCount)}`}>
                    Chars: {result.characterCount}
                </span>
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

interface CtaMetaDescriptionCreatorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const CtaMetaDescriptionCreator: React.FC<CtaMetaDescriptionCreatorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        productService: '',
        targetAudience: '',
        uniqueBenefit: '',
        callToAction: 'Shop Now',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<CtaMetaDescription[]>([]);
    const [favorites, setFavorites] = useState<CtaMetaDescription[]>([]);
    const [copiedDesc, setCopiedDesc] = useState<string | null>(null);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };
    
    const handleToggleFavorite = (descToToggle: CtaMetaDescription) => {
        setFavorites(prev => {
            const isAlreadyFavorited = prev.some(fav => fav.description === descToToggle.description);
            if (isAlreadyFavorited) {
                return prev.filter(fav => fav.description !== descToToggle.description);
            } else {
                return [...prev, descToToggle];
            }
        });
    };

    const handleCopy = (description: string) => {
        navigator.clipboard.writeText(description);
        setCopiedDesc(description);
        setTimeout(() => setCopiedDesc(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.productService || !formData.uniqueBenefit) {
            setError('Please fill out all required fields.');
            return;
        }

        if (!apiKey) {
            setError('API Key not found. Please set your Gemini API Key in the settings.');
            return;
        }

        setIsLoading(true);
        setError(null);
        setResults([]);
        setFavorites([]);

        const userInput = `
          **INPUTS FROM USER:**
          *   Product/Service: \`${formData.productService}\`
          *   Target Audience: \`${formData.targetAudience || 'General Audience'}\`
          *   Unique Benefit/Offer: \`${formData.uniqueBenefit}\`
          *   Call-to-Action (CTA) Type: \`${formData.callToAction}\`
        `;
        const fullPrompt = `${CTA_META_PROMPT}\n\n${userInput}`;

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
                                characterCount: { type: Type.INTEGER },
                                ctaUsed: { type: Type.STRING },
                                actionScore: { type: Type.INTEGER },
                            },
                            required: ["description", "characterCount", "ctaUsed", "actionScore"]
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
    
    const favoritedDescsSet = useMemo(() => new Set(favorites.map(f => f.description)), [favorites]);
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500";
    const labelClasses = "block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">CTA Meta Description Creator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600 dark:text-slate-400">Generate action-focused meta descriptions designed to drive clicks and conversions.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white dark:bg-slate-800 p-6 md:p-8 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
                    <div>
                        <label htmlFor="productService" className={labelClasses}>Product / Service {requiredSpan}</label>
                        <input type="text" id="productService" name="productService" value={formData.productService} onChange={handleInputChange} className={formFieldClasses} required placeholder="e.g., handcrafted leather wallets" />
                    </div>
                    <div>
                        <label htmlFor="uniqueBenefit" className={labelClasses}>Unique Benefit / Offer {requiredSpan}</label>
                         <textarea id="uniqueBenefit" name="uniqueBenefit" value={formData.uniqueBenefit} onChange={handleInputChange} className={formFieldClasses} required rows={2} placeholder="e.g., Made with sustainable Italian leather, free shipping"></textarea>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="targetAudience" className={labelClasses}>Target Audience</label>
                            <input type="text" id="targetAudience" name="targetAudience" value={formData.targetAudience} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., stylish professionals" />
                        </div>
                        <div>
                            <label htmlFor="callToAction" className={labelClasses}>Call to Action Type</label>
                            <select id="callToAction" name="callToAction" value={formData.callToAction} onChange={handleInputChange} className={formFieldClasses}>
                                {callToActionOptions.map(cta => <option key={cta}>{cta}</option>)}
                            </select>
                        </div>
                    </div>
                    <button type="submit" disabled={isLoading} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 dark:disabled:bg-slate-600 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                         {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Generating...' : 'Generate CTA Descriptions'}
                    </button>
                </form>
            </div>

            <div className="mt-12 max-w-4xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {favorites.length > 0 && (
                    <div className="mb-8">
                        <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-yellow-500" viewBox="0 0 20 20" fill="currentColor"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg>
                            Favorited Descriptions
                        </h2>
                         <div className="space-y-4">
                            {favorites.map((result, index) => (
                                <ResultCard 
                                    key={`fav-${index}`} 
                                    result={result} 
                                    isFavorited={true}
                                    onToggleFavorite={() => handleToggleFavorite(result)}
                                    onCopy={() => handleCopy(result.description)}
                                    isCopied={copiedDesc === result.description}
                                />
                            ))}
                        </div>
                        <hr className="my-8 border-slate-200 dark:border-slate-700"/>
                    </div>
                )}

                {!isLoading && results.length > 0 && (
                     <div className="space-y-4">
                        {results.map((result, index) => (
                          <ResultCard 
                            key={index} 
                            result={result} 
                            isFavorited={favoritedDescsSet.has(result.description)}
                            onToggleFavorite={() => handleToggleFavorite(result)}
                            onCopy={() => handleCopy(result.description)}
                            isCopied={copiedDesc === result.description}
                          />
                        ))}
                    </div>
                )}

                {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 dark:bg-slate-800/50 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700">
                        <h3 className="text-xl font-medium text-slate-700 dark:text-slate-200">Ready to drive action?</h3>
                        <p className="text-slate-500 dark:text-slate-400 mt-2">Fill out the form above and your action-focused descriptions will appear here.</p>
                    </div>
                )}
            </div>
            
            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />

            <div className="mt-20 max-w-4xl mx-auto">
                 <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-4 text-center">Frequently Asked Questions</h2>
                 <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
                    <FaqAccordion title="What is a CTA-focused meta description?">
                        <p>Unlike a standard meta description that simply describes a page, a CTA-focused one is written like a mini-advertisement. Its primary goal is to persuade the user to perform a specific action (like "Shop Now" or "Sign Up") directly from the search results page, which can significantly improve your click-through rate.</p>
                    </FaqAccordion>
                    <FaqAccordion title="What is an 'Action Score'?">
                        <p>The Action Score (0-100) is the AI's estimate of how effective the description is at compelling a user to click. It considers factors like the clarity of the benefit, the strength of the verb in the call-to-action, and the overall sense of urgency or value presented.</p>
                    </FaqAccordion>
                     <FaqAccordion title="When should I use this tool?">
                        <p>This tool is ideal for pages where you want to drive a specific conversion. It's perfect for product pages, service pages, landing pages for lead magnets (like ebooks or webinars), and any page where the primary goal is for the user to take a direct action.</p>
                    </FaqAccordion>
                 </div>
            </div>
        </ToolPageLayout>
    );
};

export default CtaMetaDescriptionCreator;
