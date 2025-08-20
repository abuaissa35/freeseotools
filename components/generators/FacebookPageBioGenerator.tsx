
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { FacebookPageBio } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const FACEBOOK_BIO_PROMPT = `
**ROLE AND GOAL:**
You are "BioSpark AI," an expert social media and branding copywriter specializing in Facebook business pages. Your task is to generate compelling, SEO-optimized, and brand-aligned bios that clearly communicate what a business does and encourages users to take action.

**STRICT CONSTRAINTS:**
1.  **Character Count:** All bios MUST be under the 255-character limit for Facebook bios. Aim for 150-250 characters for optimal presentation.
2.  **Clarity & Value Prop:** The bio must immediately state what the business is/does and what makes it unique (its USP).
3.  **No Quotation Marks:** Do not wrap the final bio text in quotation marks.

**INPUTS FROM USER:**
*   Business Name: [User's Business Name]
*   Industry/Category: [User's Industry]
*   Key Services/Products: [User's Services/Products]
*   Unique Selling Proposition (USP): [User's USP]
*   Location (Optional): [User's Location]
*   Website URL (Optional): [User's Website]
*   Tone of Voice: [User's Tone]

**TASK INSTRUCTIONS:**
1.  **Analyze Inputs:** Synthesize all user inputs to understand the business's core identity.
2.  **Generate Variations:** Generate 3-5 distinct bio variations.
3.  **Craft Compelling Bios:** For each bio, you MUST provide:
    -   'bioText': A clear, engaging bio that includes the business name, what it does, and its USP. If a location is provided, integrate it naturally.
    -   'characterCount': The exact character count of the bio text.
    -   'seoScore' (0-100): A score rating how well the bio is optimized for discovery, based on keyword integration (from services/products), location mention, and clarity.
    -   'callToAction': The clear call-to-action used in the bio. It should be a strong, action-oriented phrase (e.g., "Visit our website," "Call us today," "Shop the collection"). If a website URL is provided, the CTA should direct users there.

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects, conforming to the specified schema.
`;

const toneOptions = ['Professional', 'Friendly', 'Creative', 'Authoritative', 'Witty', 'Inspirational'];

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Generating Bios...</p>
    </div>
);

interface ResultCardProps {
    result: FacebookPageBio;
    onCopy: () => void;
    isCopied: boolean;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, onCopy, isCopied }) => {
    const getCharCountColor = (count: number) => {
        if (count > 255) return 'text-red-600 bg-red-100';
        if (count > 230) return 'text-yellow-600 bg-yellow-100';
        return 'text-green-600 bg-green-100';
    };

    return (
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow duration-200">
            <div className="flex justify-between items-start gap-4">
                <p className="text-slate-700 flex-grow">{result.bioText}</p>
                <button onClick={onCopy} title="Copy Bio" className="flex-shrink-0 p-2 text-slate-500 hover:text-blue-600 rounded-full hover:bg-slate-100 transition-colors">
                     {isCopied ? (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                     ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                     )}
                </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2 items-center text-xs">
                <span className={`font-bold px-2 py-1 rounded-full ${getCharCountColor(result.characterCount)}`}>
                    {result.characterCount} / 255 Chars
                </span>
                <span className="font-medium px-2 py-1 rounded-full bg-blue-100 text-blue-800">
                    SEO Score: {result.seoScore}
                </span>
                <span className="font-medium px-2 py-1 rounded-full bg-purple-100 text-purple-800">
                    CTA: {result.callToAction}
                </span>
            </div>
        </div>
    );
};


// --- MAIN COMPONENT ---

interface FacebookPageBioGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const FacebookPageBioGenerator: React.FC<FacebookPageBioGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        businessName: '',
        industry: '',
        services: '',
        usp: '',
        location: '',
        website: '',
        tone: 'Friendly',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<FacebookPageBio[]>([]);
    const [copiedBio, setCopiedBio] = useState<string | null>(null);

    const handleCopy = (bio: string) => {
        navigator.clipboard.writeText(bio);
        setCopiedBio(bio);
        setTimeout(() => setCopiedBio(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.businessName.trim() || !formData.industry.trim() || !formData.services.trim() || !formData.usp.trim()) {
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

        const userInput = `
          **INPUTS FROM USER:**
          *   Business Name: \`${formData.businessName}\`
          *   Industry/Category: \`${formData.industry}\`
          *   Key Services/Products: \`${formData.services}\`
          *   Unique Selling Proposition (USP): \`${formData.usp}\`
          *   Location (Optional): \`${formData.location}\`
          *   Website URL (Optional): \`${formData.website}\`
          *   Tone of Voice: \`${formData.tone}\`
        `;
        const fullPrompt = `${FACEBOOK_BIO_PROMPT}\n\n${userInput}`;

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
                                bioText: { type: Type.STRING },
                                characterCount: { type: Type.INTEGER },
                                seoScore: { type: Type.INTEGER },
                                callToAction: { type: Type.STRING },
                            },
                            required: ["bioText", "characterCount", "seoScore", "callToAction"]
                        },
                    },
                },
            });

            const bioResults = JSON.parse(response.text);
            setResults(bioResults);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate bios. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.businessName.trim() || !formData.industry.trim() || !formData.services.trim() || !formData.usp.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Facebook Page Bio Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Craft a compelling, SEO-optimized bio for your Facebook business page in seconds.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="businessName" className={labelClasses}>Business Name {requiredSpan}</label>
                            <input type="text" id="businessName" name="businessName" value={formData.businessName} onChange={(e) => setFormData(p => ({...p, businessName: e.target.value}))} className={formFieldClasses} required placeholder="e.g., The Cozy Corner Cafe" />
                        </div>
                        <div>
                            <label htmlFor="industry" className={labelClasses}>Industry / Category {requiredSpan}</label>
                            <input type="text" id="industry" name="industry" value={formData.industry} onChange={(e) => setFormData(p => ({...p, industry: e.target.value}))} className={formFieldClasses} required placeholder="e.g., Restaurant, Coffee Shop" />
                        </div>
                    </div>
                     <div>
                        <label htmlFor="services" className={labelClasses}>Key Services / Products {requiredSpan}</label>
                        <input type="text" id="services" name="services" value={formData.services} onChange={(e) => setFormData(p => ({...p, services: e.target.value}))} className={formFieldClasses} required placeholder="e.g., Artisan coffee, homemade pastries, breakfast" />
                    </div>
                    <div>
                        <label htmlFor="usp" className={labelClasses}>Unique Selling Proposition {requiredSpan}</label>
                        <textarea id="usp" name="usp" value={formData.usp} onChange={(e) => setFormData(p => ({...p, usp: e.target.value}))} className={formFieldClasses} required rows={2} placeholder="e.g., We use locally-sourced, organic ingredients."></textarea>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="location" className={labelClasses}>Location (Optional)</label>
                            <input type="text" id="location" name="location" value={formData.location} onChange={(e) => setFormData(p => ({...p, location: e.target.value}))} className={formFieldClasses} placeholder="e.g., Downtown Springfield" />
                        </div>
                         <div>
                            <label htmlFor="website" className={labelClasses}>Website URL (Optional)</label>
                            <input type="url" id="website" name="website" value={formData.website} onChange={(e) => setFormData(p => ({...p, website: e.target.value}))} className={formFieldClasses} placeholder="https://example.com" />
                        </div>
                    </div>
                     <div>
                        <label htmlFor="tone" className={labelClasses}>Tone of Voice</label>
                         <select id="tone" name="tone" value={formData.tone} onChange={(e) => setFormData(p => ({...p, tone: e.target.value}))} className={formFieldClasses}>
                            {toneOptions.map(tone => <option key={tone} value={tone}>{tone}</option>)}
                        </select>
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                         {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Generating...' : 'Generate Page Bios'}
                    </button>
                </form>
            </div>

            <div className="mt-12 max-w-4xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {!isLoading && results.length > 0 && (
                     <div className="space-y-4">
                      {results.map((result, index) => (
                          <ResultCard 
                            key={index} 
                            result={result}
                            onCopy={() => handleCopy(result.bioText)}
                            isCopied={copiedBio === result.bioText}
                          />
                        ))}
                    </div>
                )}

                {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Ready to make a great first impression?</h3>
                        <p className="text-slate-500 mt-2">Fill out your business details to generate compelling bio options.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default FacebookPageBioGenerator;
