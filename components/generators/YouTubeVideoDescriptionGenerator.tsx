
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { YouTubeVideoDescription } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const YOUTUBE_DESC_PROMPT = `
**ROLE AND GOAL:**
You are "VidScribe AI," an expert YouTube SEO and content strategist. Your mission is to generate highly effective, SEO-optimized YouTube video descriptions that boost visibility, engagement, and watch time.

**CONTEXT & BEST PRACTICES:**
A great YouTube description is a powerful tool. It should:
1.  **Hook the Viewer (First 1-3 lines):** The first ~125-200 characters are visible before the "Show More" click. This part must be compelling and include primary keywords.
2.  **Provide a Detailed Summary:** Elaborate on what the video is about, naturally weaving in primary and secondary keywords. This helps YouTube's algorithm understand the content.
3.  **Use Timestamps:** For longer videos, timestamps are crucial for user experience and can appear as "chapters" in the search results. Generate placeholder timestamps based on the talking points.
4.  **Include a Clear Call-to-Action (CTA):** Prompt viewers to subscribe, like, comment, or visit a link.
5.  **Add Relevant Links:** Include placeholders for social media, websites, affiliate products, or related videos.
6.  **Use Strategic Hashtags:** Include 3-5 primary hashtags for categorization and discoverability.

**TASK INSTRUCTIONS:**
1.  **Analyze User Inputs:** Deeply analyze the **Video Title**, **Main Keywords**, and **Video Summary/Talking Points**.
2.  **Generate Variations:** Generate 3-5 distinct description variations.
3.  **Craft Optimized Descriptions:** For each variation, you MUST provide:
    -   'description': A complete, formatted description including a hook, summary, placeholder timestamps (e.g., 00:00 - Intro), CTA, and placeholder links. Use line breaks (\\n) for readability.
    -   'hashtags': An array of 3-5 highly relevant hashtags.
    -   'seoScore' (0-100): A rating of how well the description is optimized for YouTube's algorithm.
    -   'characterCount': The total character count.
    -   'keywordPlacement': A brief summary of how well keywords are placed in the first few lines.
    -   'hookStrength': A rating ('Strong', 'Medium', 'Weak') of the opening lines.

**INPUTS FROM USER:**
*   **Video Title:** [User's Video Title]
*   **Main Keywords:** [User's Main Keywords, comma-separated]
*   **Video Summary / Talking Points:** [User's Summary]
*   **Tone of Voice:** [User's Tone]
*   **Call to Action (CTA):** [User's CTA]
*   **Links to Include (Optional):** [User's Links]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects, conforming to the specified schema.
`;

const toneOptions = ['Professional', 'Casual', 'Energetic', 'Educational', 'Entertaining', 'Witty'];

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
        <p className="ml-4 text-slate-600">Generating Descriptions...</p>
    </div>
);

interface ResultCardProps {
    result: YouTubeVideoDescription;
    onCopy: () => void;
    isCopied: boolean;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, onCopy, isCopied }) => (
    <div className="bg-white border border-slate-200 rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200">
        <div className="p-4">
            <h3 className="font-bold text-lg mb-2 text-slate-800">Generated Description</h3>
            <div className="bg-slate-50 p-3 rounded-md text-sm text-slate-700 whitespace-pre-line leading-relaxed max-h-60 overflow-y-auto">
                {result.description}
            </div>
            <div className="mt-3 flex flex-wrap gap-2 text-sm font-medium text-blue-600">
                {result.hashtags.map(tag => <span key={tag}>#{tag}</span>)}
            </div>
        </div>
        <div className="bg-slate-50 p-3 border-t border-slate-200 flex justify-between items-center">
             <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                <span className="font-semibold text-slate-600">SEO Score: <span className="text-green-600 font-bold">{result.seoScore}/100</span></span>
                <span className="font-semibold text-slate-600">Hook: <span className="font-bold">{result.hookStrength}</span></span>
                <span className="font-semibold text-slate-600">Chars: <span className="font-bold">{result.characterCount}</span></span>
            </div>
            <button onClick={onCopy} title="Copy Description & Hashtags" className="p-2 text-slate-500 hover:text-blue-600 rounded-full hover:bg-slate-200 transition-colors">
                 {isCopied ? (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                 ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                 )}
            </button>
        </div>
    </div>
);


// --- MAIN COMPONENT ---

interface YouTubeVideoDescriptionGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const YouTubeVideoDescriptionGenerator: React.FC<YouTubeVideoDescriptionGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        title: '',
        keywords: '',
        summary: '',
        tone: 'Casual',
        cta: 'Subscribe for more content!',
        links: '',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<YouTubeVideoDescription[]>([]);
    const [copiedDesc, setCopiedDesc] = useState<string | null>(null);

    const handleCopy = (desc: YouTubeVideoDescription) => {
        const textToCopy = `${desc.description}\n\n${desc.hashtags.map(h => `#${h}`).join(' ')}`;
        navigator.clipboard.writeText(textToCopy);
        setCopiedDesc(desc.description);
        setTimeout(() => setCopiedDesc(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.title.trim() || !formData.keywords.trim() || !formData.summary.trim()) {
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
          *   **Video Title:** \`${formData.title}\`
          *   **Main Keywords:** \`${formData.keywords}\`
          *   **Video Summary / Talking Points:** \`${formData.summary}\`
          *   **Tone of Voice:** \`${formData.tone}\`
          *   **Call to Action (CTA):** \`${formData.cta}\`
          *   **Links to Include (Optional):** \`${formData.links}\`
        `;
        const fullPrompt = `${YOUTUBE_DESC_PROMPT}\n\n${userInput}`;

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
                                hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
                                seoScore: { type: Type.INTEGER },
                                characterCount: { type: Type.INTEGER },
                                keywordPlacement: { type: Type.STRING },
                                hookStrength: { type: Type.STRING, enum: ['Strong', 'Medium', 'Weak'] },
                            },
                            required: ["description", "hashtags", "seoScore", "characterCount", "keywordPlacement", "hookStrength"]
                        },
                    },
                },
            });

            const descResults = JSON.parse(response.text);
            setResults(descResults);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate descriptions. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.title.trim() || !formData.keywords.trim() || !formData.summary.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">YouTube Video Description Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Craft SEO-optimized video descriptions that rank higher and get more clicks.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                         <div>
                            <label htmlFor="title" className={labelClasses}>Video Title {requiredSpan}</label>
                            <input type="text" id="title" name="title" value={formData.title} onChange={(e) => setFormData(p => ({...p, title: e.target.value}))} className={formFieldClasses} required placeholder="e.g., How to Make the Perfect Iced Coffee" />
                        </div>
                        <div>
                            <label htmlFor="keywords" className={labelClasses}>Main Keywords {requiredSpan}</label>
                            <input type="text" id="keywords" name="keywords" value={formData.keywords} onChange={(e) => setFormData(p => ({...p, keywords: e.target.value}))} className={formFieldClasses} required placeholder="e.g., iced coffee, coffee recipe, homemade" />
                        </div>
                    </div>
                    <div>
                        <label htmlFor="summary" className={labelClasses}>Video Summary / Talking Points {requiredSpan}</label>
                        <textarea id="summary" name="summary" value={formData.summary} onChange={(e) => setFormData(p => ({...p, summary: e.target.value}))} className={formFieldClasses} required rows={4} placeholder="e.g., - Choosing the right coffee beans&#10;- Cold brew vs. hot brew method&#10;- Adding milk and sweeteners"></textarea>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="tone" className={labelClasses}>Tone of Voice</label>
                             <select id="tone" name="tone" value={formData.tone} onChange={(e) => setFormData(p => ({...p, tone: e.target.value}))} className={formFieldClasses}>
                                {toneOptions.map(tone => <option key={tone} value={tone}>{tone}</option>)}
                            </select>
                        </div>
                        <div>
                           <label htmlFor="cta" className={labelClasses}>Call to Action (CTA)</label>
                           <input type="text" id="cta" name="cta" value={formData.cta} onChange={(e) => setFormData(p => ({...p, cta: e.target.value}))} className={formFieldClasses} placeholder="e.g., Subscribe for more coffee tips!" />
                        </div>
                    </div>
                    <div>
                        <label htmlFor="links" className={labelClasses}>Links to Include (Optional, one per line)</label>
                        <textarea id="links" name="links" value={formData.links} onChange={(e) => setFormData(p => ({...p, links: e.target.value}))} className={formFieldClasses} rows={2} placeholder="e.g., My Instagram: https://...&#10;Coffee Grinder I Use: https://..."></textarea>
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-red-600 text-white font-bold py-3 px-4 rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                         {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Generating...' : 'Generate Descriptions'}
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
                            onCopy={() => handleCopy(result)}
                            isCopied={copiedDesc === result.description}
                          />
                        ))}
                    </div>
                )}

                {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Ready to optimize your videos?</h3>
                        <p className="text-slate-500 mt-2">Fill out your video details above to get started.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default YouTubeVideoDescriptionGenerator;
