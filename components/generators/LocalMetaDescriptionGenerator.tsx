import React, { useState, useMemo } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { LocalMetaDescription } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const LOCAL_META_PROMPT = `
**ROLE AND GOAL:**
You are an expert Local SEO Specialist and copywriter. Your primary task is to generate compelling, location-specific meta descriptions tailored for local businesses. The goal is to improve local search visibility and drive clicks from nearby customers.

**STRICT CONSTRAINTS:**
1.  **Character Count:** Each meta description MUST be between 140 and 160 characters. This is non-negotiable.
2.  **Local Focus:** The description MUST include the business's City and State. It should feel distinctly local.
3.  **Clarity and Flow:** The description must be grammatically correct and sound natural.
4.  **No Quotation Marks:** Do not wrap the final description in quotation marks.

**INPUTS FROM USER:**
*   **Business Name:** [User's Business Name]
*   **Industry/Type:** [User's Industry]
*   **Primary Service/Product:** [User's Primary Service]
*   **City:** [User's City]
*   **State/Province:** [User's State]
*   **Primary Keyword:** [User's Primary Keyword]
*   **Tone of Voice:** [User's Selected Tone]
*   **Phone Number:** [User's Phone Number, if provided]
*   **Call-to-Action:** [User's CTA preference]

**TASK INSTRUCTIONS:**
1.  **Prioritize Local Signals:** Weave the **City** and **State** naturally into the description. Use local modifiers where appropriate (e.g., "your local...", "in the heart of...").
2.  **Integrate Business Info:** Include the **Business Name** and **Primary Service/Product**.
3.  **Use Keywords:** Seamlessly integrate the **Primary Keyword**.
4.  **Adopt the Tone:** Write in the specified **Tone of Voice**.
5.  **Include Contact/CTA:** If a **Phone Number** is provided, consider adding it if it fits. End with a strong local **Call-to-Action** (e.g., "Visit our [City] store today!", "Call for a free estimate.", "Stop by for the best...").
6.  **Score Local SEO:** Provide a 'localSeoScore' (0-100) that rates how well the description is optimized for local search, based on the inclusion of location, business name, service, and a clear local CTA.
7.  **Generate Variations:** Provide 8-10 distinct variations.

**OUTPUT FORMAT:**
Provide your response as a JSON array of objects. Each object must contain 'description', 'characterCount', and 'localSeoScore'.
`;

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 dark:border-blue-400"></div>
        <p className="ml-4 text-slate-600 dark:text-slate-400">Generating Local Descriptions...</p>
    </div>
);

interface ResultCardProps {
    result: LocalMetaDescription;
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
                <div className="flex-grow">
                    <p className="text-slate-700 dark:text-slate-300">{result.description}</p>
                    <div className="mt-3 flex flex-wrap gap-x-3 gap-y-2 items-center text-xs">
                        <span className={`font-bold px-2 py-0.5 rounded-full bg-green-100 dark:bg-green-900/50 ${getScoreColor(result.localSeoScore)}`}>
                            Local SEO Score: {result.localSeoScore}
                        </span>
                        <span className={`font-medium px-2 py-0.5 rounded-full ${getCharCountColor(result.characterCount)}`}>
                            Chars: {result.characterCount}
                        </span>
                    </div>
                </div>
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

interface LocalMetaDescriptionGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const LocalMetaDescriptionGenerator: React.FC<LocalMetaDescriptionGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        businessName: '',
        industry: '',
        primaryService: '',
        city: '',
        state: '',
        primaryKeyword: '',
        toneOfVoice: 'Friendly',
        phoneNumber: '',
        callToAction: 'Visit Us Today',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<LocalMetaDescription[]>([]);
    const [favorites, setFavorites] = useState<LocalMetaDescription[]>([]);
    const [copiedDesc, setCopiedDesc] = useState<string | null>(null);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };
    
    const handleToggleFavorite = (descToToggle: LocalMetaDescription) => {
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
        if (!formData.businessName || !formData.primaryService || !formData.city || !formData.state || !formData.primaryKeyword) {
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
          *   **Business Name:** \`${formData.businessName}\`
          *   **Industry/Type:** \`${formData.industry || 'Not specified'}\`
          *   **Primary Service/Product:** \`${formData.primaryService}\`
          *   **City:** \`${formData.city}\`
          *   **State/Province:** \`${formData.state}\`
          *   **Primary Keyword:** \`${formData.primaryKeyword}\`
          *   **Tone of Voice:** \`${formData.toneOfVoice}\`
          *   **Phone Number:** \`${formData.phoneNumber || 'Not provided'}\`
          *   **Call-to-Action:** \`${formData.callToAction}\`
        `;
        const fullPrompt = `${LOCAL_META_PROMPT}\n\n${userInput}`;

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
                                localSeoScore: { type: Type.INTEGER },
                            },
                            required: ["description", "characterCount", "localSeoScore"]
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
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">Local Meta Description Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600 dark:text-slate-400">Create meta descriptions optimized to attract customers in your specific service area.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white dark:bg-slate-800 p-6 md:p-8 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="businessName" className={labelClasses}>Business Name {requiredSpan}</label>
                            <input type="text" id="businessName" name="businessName" value={formData.businessName} onChange={handleInputChange} className={formFieldClasses} required placeholder="e.g., Joe's Pizza" />
                        </div>
                         <div>
                            <label htmlFor="primaryService" className={labelClasses}>Primary Service/Product {requiredSpan}</label>
                            <input type="text" id="primaryService" name="primaryService" value={formData.primaryService} onChange={handleInputChange} className={formFieldClasses} required placeholder="e.g., Authentic NY-style pizza" />
                        </div>
                    </div>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="city" className={labelClasses}>City {requiredSpan}</label>
                            <input type="text" id="city" name="city" value={formData.city} onChange={handleInputChange} className={formFieldClasses} required placeholder="e.g., Brooklyn" />
                        </div>
                        <div>
                            <label htmlFor="state" className={labelClasses}>State/Province {requiredSpan}</label>
                            <input type="text" id="state" name="state" value={formData.state} onChange={handleInputChange} className={formFieldClasses} required placeholder="e.g., NY" />
                        </div>
                    </div>
                     <div>
                        <label htmlFor="primaryKeyword" className={labelClasses}>Primary Keyword {requiredSpan}</label>
                        <input type="text" id="primaryKeyword" name="primaryKeyword" value={formData.primaryKeyword} onChange={handleInputChange} className={formFieldClasses} required placeholder="e.g., pizza delivery Brooklyn" />
                    </div>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="toneOfVoice" className={labelClasses}>Tone of Voice</label>
                            <select id="toneOfVoice" name="toneOfVoice" value={formData.toneOfVoice} onChange={handleInputChange} className={formFieldClasses}>
                                <option>Friendly</option>
                                <option>Professional</option>
                                <option>Family-Owned</option>
                                <option>Urgent</option>
                            </select>
                        </div>
                        <div>
                            <label htmlFor="phoneNumber" className={labelClasses}>Phone Number (Optional)</label>
                            <input type="tel" id="phoneNumber" name="phoneNumber" value={formData.phoneNumber} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., (555) 123-4567" />
                        </div>
                    </div>

                    <button type="submit" disabled={isLoading} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 dark:disabled:bg-slate-600 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                        {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Generating...' : 'Generate Local Descriptions'}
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
                        <h3 className="text-xl font-medium text-slate-700 dark:text-slate-200">Ready to attract local customers?</h3>
                        <p className="text-slate-500 dark:text-slate-400 mt-2">Fill out your business details to generate hyper-local meta descriptions.</p>
                    </div>
                )}
            </div>
            
            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />

            <div className="mt-20 max-w-4xl mx-auto">
                 <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-4 text-center">Frequently Asked Questions</h2>
                 <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
                    <FaqAccordion title="Why do I need a special meta description for local SEO?">
                        <p>Local searchers have high intent. They are often looking for a service or product *right now*, near them. A local meta description that includes your city, service, and a call-to-action (like a phone number) directly answers their need, making them much more likely to click on your result over a generic one.</p>
                    </FaqAccordion>
                    <FaqAccordion title="What is the 'Local SEO Score'?">
                        <p>The Local SEO Score (0-100) is the AI's estimate of how well the description is optimized to attract local customers. It considers the natural inclusion of the business name, service, city, state, and a strong call-to-action relevant to a local business.</p>
                    </FaqAccordion>
                 </div>
            </div>
        </ToolPageLayout>
    );
};

export default LocalMetaDescriptionGenerator;