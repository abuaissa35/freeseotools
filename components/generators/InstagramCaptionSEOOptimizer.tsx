
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { InstagramCaption } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const INSTAGRAM_CAPTION_PROMPT = `
**ROLE AND GOAL:**
You are "InstaGenius AI," an expert Instagram copywriter and social media strategist. Your primary goal is to generate engaging, SEO-optimized Instagram captions that stop the scroll, encourage interaction, and align with Instagram's algorithm best practices.

**CONTEXT:**
A great Instagram caption has a strong hook, provides value, uses relevant keywords for search, includes strategic hashtags, and has a clear call-to-action (CTA).

**TASK INSTRUCTIONS:**
1.  **Analyze Inputs:** Deeply understand the user's **Topic**, **Industry**, desired **Tone**, **Caption Length**, and **Call to Action**.
2.  **Generate Variations:** Create 5-7 distinct caption variations.
3.  **Craft Engaging Captions:** For each caption, provide:
    -   'captionText': Compelling copy with a hook, body, and CTA. Use line breaks for readability.
    -   'hashtags': An array of 10-15 relevant hashtags (a mix of broad, niche, and community-specific).
    -   'suggestedEmoji': An array of 2-4 contextually appropriate emojis.
    -   'readabilityScore' (0-100): A score where 100 is very easy to read (like Grade 5 level), indicating its accessibility.
    -   'callToAction': The CTA used in the caption, or "None".

**INPUTS FROM USER:**
*   **Topic/Image Description:** [User's Topic]
*   **Industry/Niche:** [User's Industry]
*   **Tone of Voice:** [User's Tone]
*   **Caption Length:** [User's Length Preference]
*   **Call to Action (Optional):** [User's CTA]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects, conforming to the specified schema.
`;

const industries = ['Fashion', 'Food', 'Travel', 'Business', 'Fitness', 'Beauty', 'Tech', 'Art', 'Lifestyle'];
const tones = ['Casual', 'Professional', 'Funny', 'Inspirational', 'Educational', 'Promotional'];
const lengths = ['Short (under 125 chars)', 'Medium (125-300 chars)', 'Long (300+ chars)'];

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Generating Captions...</p>
    </div>
);

interface ResultCardProps {
    result: InstagramCaption;
    onCopy: () => void;
    isCopied: boolean;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, onCopy, isCopied }) => (
    <div className="bg-white border border-slate-200 rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200">
        <div className="p-4">
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-purple-400 via-pink-500 to-red-500 text-white rounded-full flex items-center justify-center font-bold">
                    <i className="fa-brands fa-instagram"></i>
                </div>
                <div>
                    <p className="font-bold text-slate-800">YourUsername</p>
                </div>
            </div>
            <p className="my-4 text-slate-700 whitespace-pre-line text-sm leading-relaxed">{result.captionText}</p>
            <div className="flex flex-wrap gap-2 text-sm text-blue-600 font-medium">
                {result.hashtags.map(tag => <span key={tag}>{tag}</span>)}
            </div>
        </div>
        <div className="bg-slate-50 p-3 border-t border-slate-200 flex justify-between items-center">
             <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold text-slate-600">Readability:</span>
                <span className="font-medium bg-green-100 text-green-800 px-2 py-0.5 rounded-full">{result.readabilityScore}/100</span>
                <span className="font-semibold text-slate-600 ml-2">Emojis:</span>
                <span className="text-lg">{result.suggestedEmoji.join(' ')}</span>
            </div>
            <button onClick={onCopy} title="Copy Caption" className="p-2 text-slate-500 hover:text-blue-600 rounded-full hover:bg-slate-200 transition-colors">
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

interface InstagramCaptionSEOOptimizerProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const InstagramCaptionSEOOptimizer: React.FC<InstagramCaptionSEOOptimizerProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        topic: '',
        industry: industries[0],
        tone: tones[0],
        length: lengths[1],
        callToAction: '',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<InstagramCaption[]>([]);
    const [copiedCaption, setCopiedCaption] = useState<string | null>(null);

    const handleCopy = (caption: InstagramCaption) => {
        const textToCopy = `${caption.captionText}\n\n.\n.\n.\n\n${caption.hashtags.join(' ')}`;
        navigator.clipboard.writeText(textToCopy);
        setCopiedCaption(caption.captionText);
        setTimeout(() => setCopiedCaption(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.topic.trim()) {
            setError('Topic/Image Description is a required field.');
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
          *   **Topic/Image Description:** \`${formData.topic}\`
          *   **Industry/Niche:** \`${formData.industry}\`
          *   **Tone of Voice:** \`${formData.tone}\`
          *   **Caption Length:** \`${formData.length}\`
          *   **Call to Action (Optional):** \`${formData.callToAction}\`
        `;
        const fullPrompt = `${INSTAGRAM_CAPTION_PROMPT}\n\n${userInput}`;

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
                                readabilityScore: { type: Type.INTEGER },
                                callToAction: { type: Type.STRING },
                            },
                            required: ["captionText", "hashtags", "suggestedEmoji", "readabilityScore", "callToAction"]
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
    
    const isFormIncomplete = !formData.topic.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Instagram Caption SEO Optimizer</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Generate keyword-rich, engaging captions to boost your visibility and reach on Instagram.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div>
                        <label htmlFor="topic" className={labelClasses}>Topic / Image Description <span className="text-red-500">*</span></label>
                        <textarea id="topic" name="topic" value={formData.topic} onChange={(e) => setFormData(p => ({...p, topic: e.target.value}))} className={formFieldClasses} required rows={3} placeholder="e.g., A photo of a person hiking at sunrise in the mountains."></textarea>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="industry" className={labelClasses}>Industry / Niche</label>
                            <select id="industry" name="industry" value={formData.industry} onChange={(e) => setFormData(p => ({...p, industry: e.target.value}))} className={formFieldClasses}>
                                {industries.map(type => <option key={type} value={type}>{type}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="tone" className={labelClasses}>Tone of Voice</label>
                             <select id="tone" name="tone" value={formData.tone} onChange={(e) => setFormData(p => ({...p, tone: e.target.value}))} className={formFieldClasses}>
                                {tones.map(tone => <option key={tone} value={tone}>{tone}</option>)}
                            </select>
                        </div>
                    </div>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="length" className={labelClasses}>Caption Length</label>
                             <select id="length" name="length" value={formData.length} onChange={(e) => setFormData(p => ({...p, length: e.target.value}))} className={formFieldClasses}>
                                {lengths.map(l => <option key={l} value={l}>{l}</option>)}
                            </select>
                        </div>
                        <div>
                           <label htmlFor="callToAction" className={labelClasses}>Call to Action (Optional)</label>
                           <input type="text" id="callToAction" name="callToAction" value={formData.callToAction} onChange={(e) => setFormData(p => ({...p, callToAction: e.target.value}))} className={formFieldClasses} placeholder="e.g., Link in bio, Comment below" />
                        </div>
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold py-3 px-4 rounded-md hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-pink-500 disabled:bg-slate-400 disabled:opacity-70 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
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
                        <h3 className="text-xl font-medium text-slate-700">Ready to level up your Instagram game?</h3>
                        <p className="text-slate-500 mt-2">Fill out the form above to generate optimized captions.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default InstagramCaptionSEOOptimizer;
