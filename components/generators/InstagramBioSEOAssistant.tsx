
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { InstagramBio } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const INSTAGRAM_BIO_PROMPT = `
**ROLE AND GOAL:**
You are "BioBoost AI," an expert Instagram branding and SEO specialist. Your goal is to generate optimized, searchable, and engaging Instagram bios that capture attention and drive action.

**STRICT CONSTRAINTS:**
1.  **Character Count:** All bios MUST be under the 150-character limit for Instagram bios.
2.  **Clarity & Value:** The bio must clearly state who it's for and what value it provides.
3.  **No Quotation Marks:** Do not wrap the final bio text in quotation marks.

**INPUTS FROM USER:**
*   **Username/Business Name:** [User's Name]
*   **Keywords/Niche:** [User's Keywords]
*   **Tone of Voice:** [User's Tone]
*   **Call to Action (Optional):** [User's CTA]
*   **Include Emojis:** [Yes/No]
*   **Include Hashtags:** [Yes/No]

**TASK INSTRUCTIONS:**
1.  **Analyze Inputs:** Synthesize all user inputs to craft a compelling brand identity.
2.  **Generate Variations:** Create 5-7 distinct bio variations.
3.  **Provide Strategic Details:** For each bio, you MUST provide:
    -   'bioText': A clear, engaging bio with line breaks for readability.
    -   'searchabilityScore' (0-100): A score rating how well the bio is optimized for discovery based on keyword and niche integration.
    -   'hashtags': An array of 1-3 relevant hashtags (if requested, otherwise empty array).
    -   'emojis': An array of 2-4 contextually appropriate emojis (if requested, otherwise empty array).
    -   'callToAction': The clear CTA used in the bio (e.g., "👇 Shop our new collection").

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects, conforming to the specified schema.
`;

const toneOptions = ['Professional', 'Casual', 'Creative', 'Funny', 'Inspirational', 'Minimalist'];

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Crafting Bios...</p>
    </div>
);

interface ResultCardProps {
    result: InstagramBio;
    username: string;
    onCopy: () => void;
    isCopied: boolean;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, username, onCopy, isCopied }) => {
    const getScoreColor = (s: number) => {
        if (s < 60) return 'text-red-500';
        if (s < 85) return 'text-yellow-500';
        return 'text-green-500';
    };

    return (
        <div className="bg-white border border-slate-200 rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200 p-4">
             {/* Header */}
            <div className="flex justify-between items-center">
                <div className="flex items-center gap-3">
                    <div className="w-16 h-16 bg-gradient-to-br from-purple-400 via-pink-500 to-red-500 rounded-full flex items-center justify-center">
                         <div className="w-14 h-14 bg-white rounded-full"></div>
                    </div>
                    <div>
                        <p className="font-bold text-slate-800">{username || 'your_username'}</p>
                        <div className="text-sm font-bold text-green-600">
                           Searchability: {result.searchabilityScore}
                        </div>
                    </div>
                </div>
                 <button onClick={onCopy} title="Copy Bio" className="p-2 text-slate-500 hover:text-blue-600 rounded-full hover:bg-slate-100 transition-colors">
                     {isCopied ? (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                     ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                     )}
                </button>
            </div>
            {/* Bio Text */}
            <div className="mt-4 pl-1">
                 <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                    {result.emojis.join(' ')} {result.bioText}
                </p>
                <div className="mt-2 flex flex-wrap gap-2 text-sm text-blue-600 font-medium">
                    {result.hashtags.map(tag => <span key={tag}>{tag}</span>)}
                </div>
                 <p className="mt-2 text-sm font-semibold text-blue-600 hover:underline cursor-pointer">
                    {result.callToAction}
                </p>
            </div>
        </div>
    );
};


// --- MAIN COMPONENT ---

interface InstagramBioSEOAssistantProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const InstagramBioSEOAssistant: React.FC<InstagramBioSEOAssistantProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        username: '',
        keywords: '',
        tone: 'Friendly',
        callToAction: '',
        includeEmojis: true,
        includeHashtags: true,
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<InstagramBio[]>([]);
    const [copiedBio, setCopiedBio] = useState<string | null>(null);

    const handleCopy = (bio: InstagramBio) => {
        const textToCopy = [
            bio.emojis.join(' '),
            bio.bioText,
            bio.hashtags.join(' '),
            bio.callToAction,
        ].filter(Boolean).join('\n');
        navigator.clipboard.writeText(textToCopy.trim());
        setCopiedBio(bio.bioText);
        setTimeout(() => setCopiedBio(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.keywords.trim()) {
            setError('Keywords/Niche is a required field.');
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
          *   **Username/Business Name:** \`${formData.username}\`
          *   **Keywords/Niche:** \`${formData.keywords}\`
          *   **Tone of Voice:** \`${formData.tone}\`
          *   **Call to Action (Optional):** \`${formData.callToAction}\`
          *   **Include Emojis:** \`${formData.includeEmojis ? 'Yes' : 'No'}\`
          *   **Include Hashtags:** \`${formData.includeHashtags ? 'Yes' : 'No'}\`
        `;
        const fullPrompt = `${INSTAGRAM_BIO_PROMPT}\n\n${userInput}`;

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
                                searchabilityScore: { type: Type.INTEGER },
                                hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
                                emojis: { type: Type.ARRAY, items: { type: Type.STRING } },
                                callToAction: { type: Type.STRING },
                            },
                            required: ["bioText", "searchabilityScore", "hashtags", "emojis", "callToAction"]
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
    
    const isFormIncomplete = !formData.keywords.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Instagram Bio SEO Assistant</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Craft a searchable, engaging, and action-oriented bio to grow your Instagram presence.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="username" className={labelClasses}>Username / Name</label>
                            <input type="text" id="username" name="username" value={formData.username} onChange={(e) => setFormData(p => ({...p, username: e.target.value}))} className={formFieldClasses} placeholder="e.g., @yourbrand" />
                        </div>
                        <div>
                            <label htmlFor="keywords" className={labelClasses}>Keywords / Niche {requiredSpan}</label>
                            <input type="text" id="keywords" name="keywords" value={formData.keywords} onChange={(e) => setFormData(p => ({...p, keywords: e.target.value}))} className={formFieldClasses} required placeholder="e.g., Sustainable Fashion, Vegan Recipes" />
                        </div>
                    </div>
                     <div>
                        <label htmlFor="callToAction" className={labelClasses}>Call to Action (Optional)</label>
                        <input type="text" id="callToAction" name="callToAction" value={formData.callToAction} onChange={(e) => setFormData(p => ({...p, callToAction: e.target.value}))} className={formFieldClasses} placeholder="e.g., 👇 Shop our new collection!, 📧 DM for collabs" />
                    </div>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-end">
                        <div>
                            <label htmlFor="tone" className={labelClasses}>Tone of Voice</label>
                             <select id="tone" name="tone" value={formData.tone} onChange={(e) => setFormData(p => ({...p, tone: e.target.value}))} className={formFieldClasses}>
                                {toneOptions.map(tone => <option key={tone} value={tone}>{tone}</option>)}
                            </select>
                        </div>
                        <div className="flex gap-6">
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input type="checkbox" checked={formData.includeEmojis} onChange={(e) => setFormData(p => ({...p, includeEmojis: e.target.checked}))} className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                                Include Emojis
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer">
                                <input type="checkbox" checked={formData.includeHashtags} onChange={(e) => setFormData(p => ({...p, includeHashtags: e.target.checked}))} className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                                Include Hashtags
                            </label>
                        </div>
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold py-3 px-4 rounded-md hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-pink-500 disabled:bg-slate-400 disabled:opacity-70 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                         {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Generating...' : 'Generate Instagram Bios'}
                    </button>
                </form>
            </div>

            <div className="mt-12 max-w-4xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {!isLoading && results.length > 0 && (
                     <div className="space-y-6">
                      {results.map((result, index) => (
                          <ResultCard 
                            key={index} 
                            result={result}
                            username={formData.username}
                            onCopy={() => handleCopy(result)}
                            isCopied={copiedBio === result.bioText}
                          />
                        ))}
                    </div>
                )}

                {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Ready for a bio that gets results?</h3>
                        <p className="text-slate-500 mt-2">Fill out the form above to get started.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default InstagramBioSEOAssistant;
