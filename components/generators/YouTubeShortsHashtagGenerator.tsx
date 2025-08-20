
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { YouTubeShortsHashtagSet } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const YOUTUBE_SHORTS_HASHTAG_PROMPT = `
**ROLE AND GOAL:**
You are "ShortsScout AI," an expert YouTube Shorts strategist. Your mission is to generate viral, SEO-optimized hooks (short titles) and strategic hashtag sets for YouTube Shorts to maximize discoverability and engagement.

**CONTEXT & BEST PRACTICES:**
- **Hook is Key:** The first line of the caption acts as the title/hook and is crucial for grabbing attention. It should be short, punchy, and intriguing.
- **Hashtag Mix:** A balanced hashtag strategy is essential. It should include:
    - **Trending:** Broad, high-traffic hashtags relevant to the Shorts platform itself (e.g., #shorts, #youtubeshorts).
    - **Broad:** Popular hashtags related to the general topic.
    - **Niche:** Highly specific hashtags that target a dedicated community.
- **Quantity:** Aim for 8-15 total hashtags for optimal performance.

**TASK INSTRUCTIONS:**
1.  **Analyze User Inputs:** Deeply understand the user's **Shorts Topic**, **Category**, and desired **Tone**.
2.  **Generate Variations:** Create 5-7 unique content ideas.
3.  **Provide Strategic Details:** For each idea, you MUST provide:
    -   'hook': A short, compelling title/hook for the Reel (max 50 characters).
    -   'hashtags': An object containing three arrays of strings:
        -   'trending' (2-3 hashtags like #shorts).
        -   'broad' (4-6 hashtags).
        -   'niche' (4-6 hashtags).
    -   'viralityScore' (0-100): A rating of the idea's potential to go viral based on the hook's catchiness and the relevance of the hashtag mix.

**INPUTS FROM USER:**
*   **Shorts Topic / Description:** [User's Topic]
*   **Category:** [User's Category]
*   **Tone of Voice:** [User's Tone]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects, conforming to the specified schema.
`;


const shortsCategories = ['Comedy', 'Tutorial', 'DIY', 'Lifestyle', 'Fashion', 'Food', 'Travel', 'Fitness', 'Art', 'Business', 'Gaming', 'Tech'];
const toneOptions = ['Funny', 'Inspirational', 'Educational', 'Trendy', 'Casual', 'Professional', 'Bold', 'Quirky'];

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
        <p className="ml-4 text-slate-600">Finding Hashtags...</p>
    </div>
);

interface ResultCardProps {
    result: YouTubeShortsHashtagSet;
    onCopy: (type: 'hook' | 'hashtags', content: YouTubeShortsHashtagSet) => void;
    copiedType: 'hook' | 'hashtags' | null;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, onCopy, copiedType }) => {
    const isHookCopied = copiedType === 'hook';
    const areHashtagsCopied = copiedType === 'hashtags';
    
    return (
        <div className="bg-white border border-slate-200 rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200 p-4">
            <div className="flex justify-between items-start gap-3">
                <div className="flex-grow">
                    <h3 className="text-lg font-bold text-slate-800">{result.hook}</h3>
                    <p className="text-sm font-semibold text-green-600">Virality Score: {result.viralityScore}/100</p>
                </div>
                <div className="flex items-center gap-1">
                    <button onClick={() => onCopy('hook', result)} title="Copy Hook" className="p-2 text-slate-500 hover:text-blue-600 rounded-full hover:bg-slate-100 transition-colors">
                        {isHookCopied ? (
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                        ) : (
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                        )}
                    </button>
                    <button onClick={() => onCopy('hashtags', result)} title="Copy All Hashtags" className="p-2 text-slate-500 hover:text-blue-600 rounded-full hover:bg-slate-100 transition-colors">
                        {areHashtagsCopied ? (
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                        ) : (
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14" /></svg>
                        )}
                    </button>
                </div>
            </div>
            
            <div className="mt-4 border-t border-slate-200 pt-4">
                <div className="space-y-3 text-xs">
                    <div>
                        <p className="font-bold text-sky-700 mb-1">Trending</p>
                        <div className="flex flex-wrap gap-1.5">
                            {result.hashtags.trending.map(tag => <span key={tag} className="bg-sky-100 text-sky-800 font-medium px-2 py-0.5 rounded">{tag}</span>)}
                        </div>
                    </div>
                     <div>
                        <p className="font-bold text-indigo-700 mb-1">Broad</p>
                        <div className="flex flex-wrap gap-1.5">
                            {result.hashtags.broad.map(tag => <span key={tag} className="bg-indigo-100 text-indigo-800 font-medium px-2 py-0.5 rounded">{tag}</span>)}
                        </div>
                    </div>
                     <div>
                        <p className="font-bold text-purple-700 mb-1">Niche Specific</p>
                        <div className="flex flex-wrap gap-1.5">
                            {result.hashtags.niche.map(tag => <span key={tag} className="bg-purple-100 text-purple-800 font-medium px-2 py-0.5 rounded">{tag}</span>)}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- MAIN COMPONENT ---

interface YouTubeShortsHashtagGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const YouTubeShortsHashtagGenerator: React.FC<YouTubeShortsHashtagGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        topic: '',
        category: 'Lifestyle',
        tone: 'Trendy',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<YouTubeShortsHashtagSet[]>([]);
    const [copiedContent, setCopiedContent] = useState<{hook: string, type: 'hook' | 'hashtags'} | null>(null);

    const handleCopy = (type: 'hook' | 'hashtags', content: YouTubeShortsHashtagSet) => {
        let textToCopy = '';
        if (type === 'hook') {
            textToCopy = content.hook;
        } else {
            textToCopy = [...content.hashtags.trending, ...content.hashtags.broad, ...content.hashtags.niche].join(' ');
        }
        navigator.clipboard.writeText(textToCopy);
        setCopiedContent({ hook: content.hook, type });
        setTimeout(() => setCopiedContent(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.topic.trim()) {
            setError('Shorts Topic / Description is a required field.');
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
          *   **Shorts Topic / Description:** \`${formData.topic}\`
          *   **Category:** \`${formData.category}\`
          *   **Tone of Voice:** \`${formData.tone}\`
        `;
        const fullPrompt = `${YOUTUBE_SHORTS_HASHTAG_PROMPT}\n\n${userInput}`;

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
                                hook: { type: Type.STRING },
                                hashtags: {
                                    type: Type.OBJECT,
                                    properties: {
                                        trending: { type: Type.ARRAY, items: { type: Type.STRING } },
                                        broad: { type: Type.ARRAY, items: { type: Type.STRING } },
                                        niche: { type: Type.ARRAY, items: { type: Type.STRING } },
                                    },
                                    required: ["trending", "broad", "niche"]
                                },
                                viralityScore: { type: Type.INTEGER }
                            },
                            required: ["hook", "hashtags", "viralityScore"]
                        },
                    },
                },
            });

            const postResults = JSON.parse(response.text);
            setResults(postResults);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate content. Please check your API key and try again. Details: ${errorMessage}`);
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
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">YouTube Shorts Hashtag Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Generate viral hooks and strategic hashtag sets to maximize your Shorts' reach.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div>
                        <label htmlFor="topic" className={labelClasses}>Shorts Topic / Description <span className="text-red-500">*</span></label>
                        <textarea id="topic" name="topic" value={formData.topic} onChange={(e) => setFormData(p => ({...p, topic: e.target.value}))} className={formFieldClasses} required rows={3} placeholder="e.g., A quick and easy recipe for a 1-minute chocolate mug cake."></textarea>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="category" className={labelClasses}>Category</label>
                            <select id="category" name="category" value={formData.category} onChange={(e) => setFormData(p => ({...p, category: e.target.value}))} className={formFieldClasses}>
                                {shortsCategories.map(type => <option key={type} value={type}>{type}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="tone" className={labelClasses}>Tone of Voice</label>
                             <select id="tone" name="tone" value={formData.tone} onChange={(e) => setFormData(p => ({...p, tone: e.target.value}))} className={formFieldClasses}>
                                {toneOptions.map(tone => <option key={tone} value={tone}>{tone}</option>)}
                            </select>
                        </div>
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-red-600 text-white font-bold py-3 px-4 rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                         {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Generating...' : 'Generate Hashtags'}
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
                            onCopy={handleCopy}
                            copiedType={copiedContent?.hook === result.hook ? copiedContent.type : null}
                          />
                        ))}
                    </div>
                )}

                {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Ready to boost your Shorts?</h3>
                        <p className="text-slate-500 mt-2">Describe your video above to get optimized hooks and hashtags.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default YouTubeShortsHashtagGenerator;
