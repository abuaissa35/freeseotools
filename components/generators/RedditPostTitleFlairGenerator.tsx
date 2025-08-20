
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { RedditPostSuggestion } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const REDDIT_POST_PROMPT = `
**ROLE AND GOAL:**
You are "RedditorAI," an expert Reddit marketer and community strategist. Your mission is to generate optimized Reddit post titles and suggest appropriate flairs for specific subreddits to maximize engagement (upvotes, comments) and visibility.

**CONTEXT & BEST PRACTICES FOR REDDIT TITLES:**
- **Character Limit:** Titles must be under 300 characters.
- **Subreddit Specific:** Titles must match the tone and rules of the target subreddit. A title for r/funny is very different from r/science.
- **Hook-Oriented:** The title must be compelling and spark curiosity or emotion.
- **Clarity:** Clearly state what the content is about. Avoid clickbait that doesn't deliver.
- **Flair:** Suggesting a common and relevant flair is crucial for categorization and visibility.

**TASK INSTRUCTIONS:**
1.  **Analyze User Inputs:** Deeply understand the user's **Content Description**, target **Subreddit**, and desired **Tone**.
2.  **Generate Variations:** Create 5-7 distinct post title variations.
3.  **Provide Strategic Details:** For each variation, you MUST provide:
    -   'title': A compelling, subreddit-appropriate title.
    -   'flair': A likely and appropriate flair for the post (e.g., "Discussion", "News", "OC", "Question", "Meme").
    -   'engagementScore' (0-100): A rating of the title's potential to get upvotes and comments.
    -   'characterCount': The exact character count of the title.
    -   'strategy': A brief explanation of the title's approach (e.g., "Uses a question to spark discussion," "Controversial take for engagement," "Relatable statement for upvotes").

**INPUTS FROM USER:**
*   **Target Subreddit:** [User's Subreddit, e.g., r/technology]
*   **Content Description:** [User's Description]
*   **Tone of Voice:** [User's Tone]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects, conforming to the specified schema.
`;

const toneOptions = ['Informative', 'Humorous', 'Controversial', 'Question', 'Inspirational', 'Serious'];

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600"></div>
        <p className="ml-4 text-slate-600">Generating Titles...</p>
    </div>
);

interface ResultCardProps {
    result: RedditPostSuggestion;
    onCopy: () => void;
    isCopied: boolean;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, onCopy, isCopied }) => (
    <div className="bg-white border border-slate-200 rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200">
        <div className="p-4">
            <div className="flex justify-between items-start gap-3">
                <h3 className="text-lg font-semibold text-slate-800 flex-grow">{result.title}</h3>
                <button onClick={onCopy} title="Copy Title" className="p-2 text-slate-500 hover:text-blue-600 rounded-full hover:bg-slate-100 transition-colors">
                     {isCopied ? (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                     ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                     )}
                </button>
            </div>
             <p className="text-sm text-slate-500 mt-2 bg-slate-50 p-2 rounded-md border border-slate-200">
                <strong>Strategy:</strong> {result.strategy}
            </p>
        </div>
        <div className="bg-slate-50 p-3 border-t border-slate-200 flex justify-between items-center">
             <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                 <span className="font-semibold text-slate-600">Suggested Flair: <span className="font-bold bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full">{result.flair}</span></span>
                <span className="font-semibold text-slate-600">Engagement Score: <span className="text-green-600 font-bold">{result.engagementScore}/100</span></span>
                <span className="font-semibold text-slate-600">Chars: <span className="font-bold">{result.characterCount}</span></span>
            </div>
        </div>
    </div>
);

// --- MAIN COMPONENT ---

interface RedditPostTitleFlairGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const RedditPostTitleFlairGenerator: React.FC<RedditPostTitleFlairGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        subreddit: '',
        description: '',
        tone: 'Informative',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<RedditPostSuggestion[]>([]);
    const [copiedTitle, setCopiedTitle] = useState<string | null>(null);

    const handleCopy = (title: string) => {
        navigator.clipboard.writeText(title);
        setCopiedTitle(title);
        setTimeout(() => setCopiedTitle(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.subreddit.trim() || !formData.description.trim()) {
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
          *   **Target Subreddit:** \`${formData.subreddit}\`
          *   **Content Description:** \`${formData.description}\`
          *   **Tone of Voice:** \`${formData.tone}\`
        `;
        const fullPrompt = `${REDDIT_POST_PROMPT}\n\n${userInput}`;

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
                                flair: { type: Type.STRING },
                                engagementScore: { type: Type.INTEGER },
                                characterCount: { type: Type.INTEGER },
                                strategy: { type: Type.STRING },
                            },
                            required: ["title", "flair", "engagementScore", "characterCount", "strategy"]
                        },
                    },
                },
            });

            const postResults = JSON.parse(response.text);
            setResults(postResults);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate titles. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.subreddit.trim() || !formData.description.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Reddit Post Title & Flair Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Craft titles for specific subreddits to get more upvotes and spark discussion.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="subreddit" className={labelClasses}>Target Subreddit {requiredSpan}</label>
                            <input type="text" id="subreddit" name="subreddit" value={formData.subreddit} onChange={e => setFormData(p => ({...p, subreddit: e.target.value}))} className={formFieldClasses} required placeholder="e.g., r/futurology" />
                        </div>
                        <div>
                            <label htmlFor="tone" className={labelClasses}>Tone of Voice</label>
                            <select id="tone" name="tone" value={formData.tone} onChange={e => setFormData(p => ({...p, tone: e.target.value}))} className={formFieldClasses}>
                                {toneOptions.map(style => <option key={style} value={style}>{style}</option>)}
                            </select>
                        </div>
                    </div>
                    <div>
                        <label htmlFor="description" className={labelClasses}>Content Description {requiredSpan}</label>
                        <textarea id="description" name="description" value={formData.description} onChange={e => setFormData(p => ({...p, description: e.target.value}))} className={formFieldClasses} required rows={4} placeholder="e.g., An article about a new AI that can predict weather patterns with 99% accuracy."></textarea>
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-[#FF4500] text-white font-bold py-3 px-4 rounded-md hover:bg-[#E03D00] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#FF4500] disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                        {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Generating...' : 'Generate Titles'}
                    </button>
                </form>
            </div>

            <div className="mt-12 max-w-4xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {!isLoading && results.length > 0 && (
                    <div className="space-y-4">
                        {results.map((result) => (
                            <ResultCard 
                                key={result.title}
                                result={result}
                                onCopy={() => handleCopy(result.title)}
                                isCopied={copiedTitle === result.title}
                            />
                        ))}
                    </div>
                )}

                {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Ready to post on Reddit?</h3>
                        <p className="text-slate-500 mt-2">Enter your content details to generate the perfect title and flair.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default RedditPostTitleFlairGenerator;
