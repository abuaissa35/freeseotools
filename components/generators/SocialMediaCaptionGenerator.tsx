
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { SocialMediaCaption } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const SOCIAL_MEDIA_CAPTION_PROMPT = `
**ROLE AND GOAL:**
You are "CaptionCraft AI," an expert social media manager and viral copywriter. Your goal is to generate engaging, platform-optimized captions that stop the scroll, encourage interaction, and align with modern social media best practices.

**CONTEXT & BEST PRACTICES:**
- **Strong Hook:** The first line is critical. It must grab attention immediately.
- **Value & Story:** Provide value (entertainment, education, inspiration) and tell a mini-story where possible.
- **Readability:** Use short paragraphs, line breaks, and emojis to make the text scannable and visually appealing.
- **Platform Nuance:** Tailor the caption style to the selected platform. (e.g., professional on LinkedIn, witty on Twitter/X, descriptive on Instagram).
- **Strategic Hashtags:** Provide a mix of broad, niche, and community-specific hashtags.
- **Clear CTA:** End with a question or a clear call-to-action to spark engagement.

**TASK INSTRUCTIONS:**
1.  **Analyze User Inputs:** Deeply understand the user's **Post Description**, target **Platform**, **Primary Goal**, and desired **Tone**.
2.  **Generate Variations:** Create 5-7 distinct caption variations.
3.  **Provide Strategic Details:** For each variation, you MUST provide:
    -   'platform': The platform the caption is optimized for.
    -   'captionText': The full, formatted caption text, including a hook, body, and CTA.
    -   'hashtags': An array of 5-15 relevant hashtags.
    -   'suggestedEmoji': An array of 2-4 contextually appropriate emojis.
    -   'engagementScore' (0-100): A rating of the caption's potential to drive likes, comments, and shares.
    -   'strategy': The primary copywriting strategy used (e.g., "Storytelling," "Question-Based," "Benefit-Driven").

**INPUTS FROM USER:**
*   **Post Description:** [User's description]
*   **Target Platform:** [User's platform]
*   **Primary Goal:** [User's goal]
*   **Tone of Voice:** [User's tone]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects, conforming to the specified schema.
`;

const platforms = ['Instagram', 'Facebook', 'Twitter/X', 'LinkedIn', 'TikTok', 'Pinterest'];
const goals = ['Engagement (Likes, Comments)', 'Reach/Virality', 'Traffic (Link Clicks)', 'Sales/Conversions'];
const tones = ['Casual', 'Professional', 'Humorous', 'Inspirational', 'Urgent', 'Educational'];

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Generating Captions...</p>
    </div>
);

interface ResultCardProps {
    result: SocialMediaCaption;
    onCopy: () => void;
    isCopied: boolean;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, onCopy, isCopied }) => (
    <div className="bg-white border border-slate-200 rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200">
        <div className="p-4">
            <div className="flex justify-between items-start gap-3">
                 <div className="flex-grow">
                    <p className="text-slate-700 whitespace-pre-line leading-relaxed">{result.captionText}</p>
                    <div className="mt-3 flex flex-wrap gap-2 text-sm text-blue-600 font-medium">
                        {result.hashtags.map(tag => <span key={tag}>#{tag}</span>)}
                    </div>
                </div>
                 <button onClick={onCopy} title="Copy Caption" className="p-2 text-slate-500 hover:text-blue-600 rounded-full hover:bg-slate-100 transition-colors flex-shrink-0">
                     {isCopied ? (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                     ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                     )}
                </button>
            </div>
        </div>
        <div className="bg-slate-50 p-3 border-t border-slate-200 flex justify-between items-center text-xs">
             <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <span className="font-semibold text-slate-600">Engagement Score: <span className="text-green-600 font-bold">{result.engagementScore}/100</span></span>
                <span className="font-semibold text-slate-600">Strategy: <span className="font-bold bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full">{result.strategy}</span></span>
                <span className="font-semibold text-slate-600">Emojis: <span className="text-lg">{result.suggestedEmoji.join(' ')}</span></span>
            </div>
        </div>
    </div>
);


// --- MAIN COMPONENT ---

interface SocialMediaCaptionGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const SocialMediaCaptionGenerator: React.FC<SocialMediaCaptionGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        description: '',
        platform: platforms[0],
        goal: goals[0],
        tone: tones[0],
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<SocialMediaCaption[]>([]);
    const [copiedCaption, setCopiedCaption] = useState<string | null>(null);

    const handleCopy = (caption: SocialMediaCaption) => {
        const textToCopy = `${caption.captionText}\n\n${caption.hashtags.map(h => `#${h}`).join(' ')}`;
        navigator.clipboard.writeText(textToCopy);
        setCopiedCaption(caption.captionText);
        setTimeout(() => setCopiedCaption(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.description.trim()) {
            setError('Post Description is a required field.');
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
          *   **Post Description:** \`${formData.description}\`
          *   **Target Platform:** \`${formData.platform}\`
          *   **Primary Goal:** \`${formData.goal}\`
          *   **Tone of Voice:** \`${formData.tone}\`
        `;
        const fullPrompt = `${SOCIAL_MEDIA_CAPTION_PROMPT}\n\n${userInput}`;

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
                                platform: { type: Type.STRING },
                                captionText: { type: Type.STRING },
                                hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
                                suggestedEmoji: { type: Type.ARRAY, items: { type: Type.STRING } },
                                engagementScore: { type: Type.INTEGER },
                                strategy: { type: Type.STRING },
                            },
                            required: ["platform", "captionText", "hashtags", "suggestedEmoji", "engagementScore", "strategy"]
                        },
                    },
                },
            });

            const captionResults = JSON.parse(response.text);
            setResults(captionResults);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate captions. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.description.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Social Media Caption Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Create engaging, platform-optimized captions for your social media posts.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div>
                        <label htmlFor="description" className={labelClasses}>Post Description {requiredSpan}</label>
                        <textarea id="description" name="description" value={formData.description} onChange={e => setFormData(p => ({...p, description: e.target.value}))} className={formFieldClasses} required rows={3} placeholder="e.g., A photo of our new handcrafted leather wallet, showing its details and stitching."></textarea>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="platform" className={labelClasses}>Target Platform</label>
                            <select id="platform" name="platform" value={formData.platform} onChange={e => setFormData(p => ({...p, platform: e.target.value}))} className={formFieldClasses}>
                                {platforms.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="goal" className={labelClasses}>Primary Goal</label>
                             <select id="goal" name="goal" value={formData.goal} onChange={e => setFormData(p => ({...p, goal: e.target.value}))} className={formFieldClasses}>
                                {goals.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                    </div>
                     <div>
                        <label htmlFor="tone" className={labelClasses}>Tone of Voice</label>
                         <select id="tone" name="tone" value={formData.tone} onChange={e => setFormData(p => ({...p, tone: e.target.value}))} className={`${formFieldClasses} max-w-xs`}>
                            {tones.map(t => <option key={t} value={t}>{t}</option>)}
                        </select>
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                         {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Generating...' : 'Generate Captions'}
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
                            isCopied={copiedCaption === result.captionText}
                          />
                        ))}
                    </div>
                )}

                {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Ready to level up your social media?</h3>
                        <p className="text-slate-500 mt-2">Describe your post above to generate perfectly crafted captions.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default SocialMediaCaptionGenerator;
