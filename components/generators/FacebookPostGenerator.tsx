
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { FacebookPost } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const FACEBOOK_POST_PROMPT = `
**ROLE AND GOAL:**
You are "SocialSpark AI," an expert social media manager and copywriter specializing in Facebook content. Your task is to generate a variety of engaging Facebook posts based on user inputs. The goal is to create content that stops the scroll, encourages interaction (likes, comments, shares), and drives action.

**CONTEXT:**
A successful Facebook post is tailored to a specific audience and goal. It uses an appropriate tone, relevant emojis, strategic hashtags, and a clear call-to-action (if applicable).

**TASK INSTRUCTIONS:**
1.  **Analyze Inputs:** Deeply understand the user's **Topic**, desired **Post Type**, **Tone**, and **Call to Action**.
2.  **Generate Post Variations:** Generate 5-7 distinct post variations.
3.  **Craft Engaging Copy:** For each post, write compelling 'postText'. It should be well-structured, using short paragraphs and line breaks for readability.
4.  **Provide Strategic Elements:** For each post, you MUST also provide:
    -   An array of 3-5 relevant 'hashtags'.
    -   An array of 1-3 contextually appropriate 'suggestedEmoji'.
    -   The specific 'callToAction' used in the post (or "None" if not applicable).
    -   The 'tone' of the post, matching the user's request.

**INPUTS FROM USER:**
*   **Topic/Subject:** [User's Topic]
*   **Post Type:** [User's Post Type]
*   **Tone of Voice:** [User's Tone]
*   **Call to Action (Optional):** [User's CTA]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects. Each object represents a post variation and must conform to the specified schema.
`;

const postTypes = ['Promotional', 'Event', 'Question', 'Personal Update', 'Behind-the-Scenes', 'Educational'];
const toneOptions = ['Professional', 'Casual', 'Funny', 'Inspirational', 'Urgent', 'Friendly'];

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Generating Posts...</p>
    </div>
);

interface ResultCardProps {
    result: FacebookPost;
    onCopy: () => void;
    isCopied: boolean;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, onCopy, isCopied }) => (
    <div className="bg-white border border-slate-200 rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200">
        <div className="p-4">
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold">
                    <i className="fa-brands fa-facebook-f"></i>
                </div>
                <div>
                    <p className="font-bold text-slate-800">Your Page Name</p>
                    <p className="text-xs text-slate-500">Just now</p>
                </div>
            </div>
            <p className="my-4 text-slate-700 whitespace-pre-line">{result.postText}</p>
            <div className="flex flex-wrap gap-2 text-sm text-blue-600 font-medium">
                {result.hashtags.map(tag => <span key={tag}>{tag}</span>)}
            </div>
        </div>
        <div className="bg-slate-50 p-3 border-t border-slate-200 flex justify-between items-center">
             <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold text-slate-600">Tone:</span>
                <span className="font-medium bg-slate-200 text-slate-700 px-2 py-0.5 rounded-full">{result.tone}</span>
                <span className="font-semibold text-slate-600 ml-2">Emojis:</span>
                <span className="text-lg">{result.suggestedEmoji.join(' ')}</span>
            </div>
            <button onClick={onCopy} title="Copy Post Text" className="p-2 text-slate-500 hover:text-blue-600 rounded-full hover:bg-slate-200 transition-colors">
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

interface FacebookPostGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const FacebookPostGenerator: React.FC<FacebookPostGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        topic: '',
        postType: 'Promotional',
        tone: 'Friendly',
        callToAction: '',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<FacebookPost[]>([]);
    const [copiedPost, setCopiedPost] = useState<string | null>(null);

    const handleCopy = (post: FacebookPost) => {
        const textToCopy = `${post.postText}\n\n${post.hashtags.join(' ')}`;
        navigator.clipboard.writeText(textToCopy);
        setCopiedPost(post.postText);
        setTimeout(() => setCopiedPost(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.topic.trim()) {
            setError('Topic/Subject is a required field.');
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
          *   **Topic/Subject:** \`${formData.topic}\`
          *   **Post Type:** \`${formData.postType}\`
          *   **Tone of Voice:** \`${formData.tone}\`
          *   **Call to Action (Optional):** \`${formData.callToAction}\`
        `;
        const fullPrompt = `${FACEBOOK_POST_PROMPT}\n\n${userInput}`;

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
                                postText: { type: Type.STRING },
                                hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
                                suggestedEmoji: { type: Type.ARRAY, items: { type: Type.STRING } },
                                callToAction: { type: Type.STRING },
                                tone: { type: Type.STRING },
                            },
                            required: ["postText", "hashtags", "suggestedEmoji", "callToAction", "tone"]
                        },
                    },
                },
            });

            const postResults = JSON.parse(response.text);
            setResults(postResults);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate posts. Please check your API key and try again. Details: ${errorMessage}`);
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
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Facebook Post Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Create engaging Facebook posts with AI-powered suggestions for text, hashtags, and emojis.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div>
                        <label htmlFor="topic" className={labelClasses}>Topic / Subject <span className="text-red-500">*</span></label>
                        <textarea id="topic" name="topic" value={formData.topic} onChange={(e) => setFormData(p => ({...p, topic: e.target.value}))} className={formFieldClasses} required rows={3} placeholder="e.g., Launching a new line of eco-friendly coffee cups"></textarea>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="postType" className={labelClasses}>Post Type</label>
                            <select id="postType" name="postType" value={formData.postType} onChange={(e) => setFormData(p => ({...p, postType: e.target.value}))} className={formFieldClasses}>
                                {postTypes.map(type => <option key={type} value={type}>{type}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="tone" className={labelClasses}>Tone of Voice</label>
                             <select id="tone" name="tone" value={formData.tone} onChange={(e) => setFormData(p => ({...p, tone: e.target.value}))} className={formFieldClasses}>
                                {toneOptions.map(tone => <option key={tone} value={tone}>{tone}</option>)}
                            </select>
                        </div>
                    </div>
                    <div>
                        <label htmlFor="callToAction" className={labelClasses}>Call to Action (Optional)</label>
                        <input type="text" id="callToAction" name="callToAction" value={formData.callToAction} onChange={(e) => setFormData(p => ({...p, callToAction: e.target.value}))} className={formFieldClasses} placeholder="e.g., Shop Now, Learn More" />
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                         {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Generating...' : 'Generate Facebook Posts'}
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
                            isCopied={copiedPost === result.postText}
                          />
                        ))}
                    </div>
                )}

                {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Ready to engage your audience?</h3>
                        <p className="text-slate-500 mt-2">Fill out the form above to generate creative Facebook post ideas.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default FacebookPostGenerator;
