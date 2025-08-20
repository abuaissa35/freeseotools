
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { InstagramReelContent } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const INSTAGRAM_REELS_PROMPT = `
**ROLE AND GOAL:**
You are "ReelBoost AI," an expert Instagram Reels strategist and copywriter. Your goal is to generate viral, SEO-optimized titles and strategic hashtag sets for Instagram Reels.

**CONTEXT:**
A successful Reel depends on a catchy title (the first line of the caption) to act as a hook, and a well-balanced set of hashtags for maximum discoverability. The ideal hashtag strategy uses a mix of high-competition, medium-competition, and niche-specific tags.

**TASK INSTRUCTIONS:**
1.  **Analyze Inputs:** Deeply understand the user's **Reel Description**, **Category**, and desired **Tone**.
2.  **Generate Variations:** Generate 5-7 unique variations. Each variation must include a title and a corresponding hashtag set.
3.  **Craft Engaging Titles:** For each variation, write a short, punchy 'title' that hooks the viewer in the first few seconds.
4.  **Create a Strategic Hashtag Mix:** For each variation, generate a 'hashtags' object containing exactly 30 hashtags, distributed across three categories:
    -   **'high' (5-7 hashtags):** Very popular, high-competition hashtags (e.g., #instagramreels, #trending).
    -   **'medium' (10-12 hashtags):** Popular but more specific hashtags (e.g., #digitalmarketingtips, #travelgram).
    -   **'niche' (10-12 hashtags):** Highly specific, low-competition hashtags for the target audience (e.g., #sustainablefashionhacks, #brooklyncoffee).
5.  **Ensure Relevance:** Both the title and the hashtags must be highly relevant to the provided Reel description and category.

**INPUTS FROM USER:**
*   **Reel Description:** [User's Description]
*   **Category:** [User's Category]
*   **Tone of Voice:** [User's Tone]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects. Each object represents a complete Reel content idea and must conform to the specified schema, containing a 'title' and a 'hashtags' object with 'high', 'medium', and 'niche' arrays of strings.
`;

const reelCategories = ['Dance', 'Comedy', 'Tutorial', 'Lifestyle', 'Fashion', 'Food', 'Travel', 'Fitness', 'Art', 'Business'];
const toneOptions = ['Funny', 'Inspirational', 'Educational', 'Trendy', 'Casual', 'Professional', 'Bold'];

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Generating Ideas...</p>
    </div>
);

interface ResultCardProps {
    result: InstagramReelContent;
    onCopy: (type: 'title' | 'hashtags', content: InstagramReelContent) => void;
    copiedType: 'title' | 'hashtags' | null;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, onCopy, copiedType }) => {
    const isTitleCopied = copiedType === 'title';
    const areHashtagsCopied = copiedType === 'hashtags';
    
    return (
        <div className="bg-white border border-slate-200 rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200 p-4">
            <div className="flex justify-between items-start gap-3">
                <h3 className="text-lg font-bold text-slate-800">{result.title}</h3>
                <button onClick={() => onCopy('title', result)} title="Copy Title" className="p-2 text-slate-500 hover:text-blue-600 rounded-full hover:bg-slate-100 transition-colors">
                     {isTitleCopied ? (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                     ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                     )}
                </button>
            </div>
            
            <div className="mt-4 border-t border-slate-200 pt-4">
                 <div className="flex justify-between items-center mb-2">
                    <h4 className="text-sm font-semibold text-slate-600">Hashtag Strategy</h4>
                    <button onClick={() => onCopy('hashtags', result)} title="Copy All Hashtags" className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1.5 transition-colors">
                        {areHashtagsCopied ? 'Copied!' : 'Copy All'}
                    </button>
                </div>

                <div className="space-y-3 text-xs">
                    <div>
                        <p className="font-bold text-green-700 mb-1">High Competition</p>
                        <div className="flex flex-wrap gap-1.5">
                            {result.hashtags.high.map(tag => <span key={tag} className="bg-green-100 text-green-800 font-medium px-2 py-0.5 rounded">{tag}</span>)}
                        </div>
                    </div>
                     <div>
                        <p className="font-bold text-yellow-700 mb-1">Medium Competition</p>
                        <div className="flex flex-wrap gap-1.5">
                            {result.hashtags.medium.map(tag => <span key={tag} className="bg-yellow-100 text-yellow-800 font-medium px-2 py-0.5 rounded">{tag}</span>)}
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

interface InstagramReelsTitleHashtagGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const InstagramReelsTitleHashtagGenerator: React.FC<InstagramReelsTitleHashtagGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        description: '',
        category: 'Lifestyle',
        tone: 'Trendy',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<InstagramReelContent[]>([]);
    const [copiedContent, setCopiedContent] = useState<{title: string, type: 'title' | 'hashtags'} | null>(null);

    const handleCopy = (type: 'title' | 'hashtags', content: InstagramReelContent) => {
        let textToCopy = '';
        if (type === 'title') {
            textToCopy = content.title;
        } else {
            textToCopy = [...content.hashtags.high, ...content.hashtags.medium, ...content.hashtags.niche].join(' ');
        }
        navigator.clipboard.writeText(textToCopy);
        setCopiedContent({ title: content.title, type });
        setTimeout(() => setCopiedContent(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.description.trim()) {
            setError('Reel Description is a required field.');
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
          *   **Reel Description:** \`${formData.description}\`
          *   **Category:** \`${formData.category}\`
          *   **Tone of Voice:** \`${formData.tone}\`
        `;
        const fullPrompt = `${INSTAGRAM_REELS_PROMPT}\n\n${userInput}`;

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
                                title: { type: Type.STRING },
                                hashtags: {
                                    type: Type.OBJECT,
                                    properties: {
                                        high: { type: Type.ARRAY, items: { type: Type.STRING } },
                                        medium: { type: Type.ARRAY, items: { type: Type.STRING } },
                                        niche: { type: Type.ARRAY, items: { type: Type.STRING } },
                                    },
                                    required: ["high", "medium", "niche"]
                                },
                            },
                            required: ["title", "hashtags"]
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
    
    const isFormIncomplete = !formData.description.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Instagram Reels Title & Hashtag Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Generate viral titles and strategic hashtag sets to maximize your Reels' discovery.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div>
                        <label htmlFor="description" className={labelClasses}>Reel Description <span className="text-red-500">*</span></label>
                        <textarea id="description" name="description" value={formData.description} onChange={(e) => setFormData(p => ({...p, description: e.target.value}))} className={formFieldClasses} required rows={3} placeholder="e.g., A quick tutorial on how to make the perfect pour-over coffee at home."></textarea>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="category" className={labelClasses}>Category</label>
                            <select id="category" name="category" value={formData.category} onChange={(e) => setFormData(p => ({...p, category: e.target.value}))} className={formFieldClasses}>
                                {reelCategories.map(type => <option key={type} value={type}>{type}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="tone" className={labelClasses}>Tone of Voice</label>
                             <select id="tone" name="tone" value={formData.tone} onChange={(e) => setFormData(p => ({...p, tone: e.target.value}))} className={formFieldClasses}>
                                {toneOptions.map(tone => <option key={tone} value={tone}>{tone}</option>)}
                            </select>
                        </div>
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold py-3 px-4 rounded-md hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-pink-500 disabled:bg-slate-400 disabled:opacity-70 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                         {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Generating...' : 'Generate Reel Ideas'}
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
                            copiedType={copiedContent?.title === result.title ? copiedContent.type : null}
                          />
                        ))}
                    </div>
                )}

                {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Ready to go viral?</h3>
                        <p className="text-slate-500 mt-2">Describe your Reel above to get optimized titles and hashtags.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default InstagramReelsTitleHashtagGenerator;
