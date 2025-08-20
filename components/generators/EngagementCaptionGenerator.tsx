
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { EngagementCaption } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const ENGAGEMENT_CAPTION_PROMPT = `
**ROLE AND GOAL:**
You are "EngageMax AI," an expert social media copywriter specializing in crafting captions that drive high levels of engagement (comments, shares, saves). Your goal is to generate captions that are not just descriptive but are specifically designed to start conversations, tailored for the specified platform.

**PLATFORM-SPECIFIC GUIDELINES:**
*   **Instagram:** Focus on storytelling with a strong hook. Use line breaks for readability. Ask engaging questions. Use a healthy mix of 10-20 niche and broad hashtags. Emojis are essential for personality.
*   **Facebook:** Encourage discussion. Ask open-ended questions. The tone can be more detailed and community-focused. Use 2-4 highly relevant hashtags.
*   **LinkedIn:** Maintain a professional, insightful tone. Provide value through expertise or a unique perspective. End with a question to spark industry conversation. Use 3-5 professional hashtags.
*   **Twitter/X:** Be concise, punchy, and attention-grabbing. Hooks are critical. Ask questions to drive replies and quote tweets. Use 2-3 relevant hashtags.
*   **TikTok:** Captions are short and supplement the video. Relate to a trend, use a viral hook, or ask a question that encourages comments. Use a mix of trending and niche hashtags (5-10).
*   **Pinterest:** Descriptions are like mini-blog posts. Be descriptive and keyword-rich to aid searchability. Encourage users to click through to a link. Use 5-8 niche hashtags.
*   **YouTube (Community Posts):** Be conversational and direct with subscribers. Use polls, questions, or behind-the-scenes updates to foster community. Minimal hashtags needed.
*   **Threads:** Conversational and text-focused. Great for starting discussions with open-ended questions or sharing a quick, valuable insight. Feels like a more casual Twitter. Use 1-3 hashtags.

**TASK INSTRUCTIONS:**
1.  **Analyze User Inputs:** Deeply understand the user's **Post Description**, target **Platform**, desired **Tone**, and the **Main Call-to-Action/Question**.
2.  **Generate Variations:** Create 3-5 distinct caption variations, strictly following the guidelines for the specified platform.
3.  **Provide Strategic Details for Each Caption:**
    -   'captionText': The full, formatted caption. It must end with the user's specified CTA or a related engaging question.
    -   'hashtags': An array of relevant hashtags, optimized for the platform.
    -   'suggestedEmoji': An array of 2-4 contextually appropriate emojis to be sprinkled in the text.
    -   'engagementScore' (0-100): A rating of the caption's potential to drive comments and shares.
    -   'strategy': The primary copywriting strategy used (e.g., "Relatable Storytelling Hook," "Controversial Question," "Benefit-Driven CTA").

**INPUTS FROM USER:**
*   **Post Description:** [User's description]
*   **Target Platform:** [User's platform]
*   **Tone of Voice:** [User's tone]
*   **Main Call-to-Action or Question:** [User's CTA]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects, conforming to the specified schema.
`;

const platforms = ['Instagram', 'Facebook', 'LinkedIn', 'Twitter/X', 'TikTok', 'Pinterest', 'YouTube', 'Threads'];
const tones = ['Inspirational', 'Humorous', 'Educational', 'Professional', 'Casual', 'Provocative'];

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Generating Captions...</p>
    </div>
);

interface ResultCardProps {
    result: EngagementCaption;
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

interface EngagementCaptionGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const EngagementCaptionGenerator: React.FC<EngagementCaptionGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        description: '',
        platform: platforms[0],
        tone: tones[0],
        cta: '',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<EngagementCaption[]>([]);
    const [copiedCaption, setCopiedCaption] = useState<string | null>(null);

    const handleCopy = (caption: EngagementCaption) => {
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
          *   **Tone of Voice:** \`${formData.tone}\`
          *   **Main Call-to-Action or Question:** \`${formData.cta || 'Ask an engaging question'}\`
        `;
        const fullPrompt = `${ENGAGEMENT_CAPTION_PROMPT}\n\n${userInput}`;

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
                                captionText: { type: Type.STRING },
                                hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
                                suggestedEmoji: { type: Type.ARRAY, items: { type: Type.STRING } },
                                engagementScore: { type: Type.INTEGER },
                                strategy: { type: Type.STRING },
                            },
                        },
                    },
                },
            });

            const captionResults = JSON.parse(response.text);
            setResults(captionResults);

        } catch (err) {
            console.error(err);
            setError(`Failed to generate captions. Please try again. Details: ${err instanceof Error ? err.message : 'Unknown error'}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.description.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Engagement Caption Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Write captions that invite comments, spark conversations, and boost shares.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div>
                        <label htmlFor="description" className={labelClasses}>Post Description {requiredSpan}</label>
                        <textarea id="description" name="description" value={formData.description} onChange={e => setFormData(p => ({...p, description: e.target.value}))} className={`${formFieldClasses} min-h-[100px]`} required placeholder="e.g., A photo of our team volunteering at a local animal shelter."></textarea>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label htmlFor="platform" className={labelClasses}>Target Platform</label>
                            <select id="platform" name="platform" value={formData.platform} onChange={e => setFormData(p => ({...p, platform: e.target.value}))} className={formFieldClasses}>
                                {platforms.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                         <div>
                            <label htmlFor="tone" className={labelClasses}>Tone of Voice</label>
                            <select id="tone" name="tone" value={formData.tone} onChange={e => setFormData(p => ({...p, tone: e.target.value}))} className={formFieldClasses}>
                                {tones.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                    </div>
                    <div>
                        <label htmlFor="cta" className={labelClasses}>Main Call-to-Action or Question (Optional)</label>
                        <input type="text" id="cta" name="cta" value={formData.cta} onChange={e => setFormData(p => ({...p, cta: e.target.value}))} className={formFieldClasses} placeholder="e.g., What's your favorite way to give back?" />
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all">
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
                        <h3 className="text-xl font-medium text-slate-700">Ready to boost your engagement?</h3>
                        <p className="text-slate-500 mt-2">Describe your post above to generate perfectly crafted captions.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default EngagementCaptionGenerator;
