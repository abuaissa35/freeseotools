
import React, { useState, useMemo } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { YouTubeVideoTitle } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const YOUTUBE_TITLE_OPTIMIZER_PROMPT = `
**ROLE AND GOAL:**
You are "TitleMax AI," an expert YouTube strategist specializing in viral video titles. Your mission is to generate highly optimized, click-worthy YouTube titles that maximize CTR and views.

**CONTEXT & BEST PRACTICES:**
- **Optimal Length:** Aim for 40-70 characters. Titles get truncated on mobile/desktop displays.
- **Keywords First:** Place the most important keywords near the beginning.
- **Emotional Triggers:** Use power words that evoke curiosity, urgency, excitement, or solve a problem.
- **Clarity & Benefit:** The title must clearly communicate what the video is about and what value the viewer will get.
- **Common Formats:** Utilize popular formats like "How-To," "Top X Lists," "Reviews," "VS," "Beginner Guides," and question-based titles.

**TASK INSTRUCTIONS:**
1.  **Analyze User Inputs:** Deeply understand the **Video Topic**, **Target Audience**, and desired **Tone**.
2.  **Generate Variations:** Generate 10-15 distinct title variations using a mix of proven strategies.
3.  **Provide Strategic Details for Each Title:** For each suggestion, you MUST provide:
    -   'title': The compelling YouTube title.
    -   'score' (0-100): A rating of its overall potential, combining click-worthiness, SEO, and emotional impact.
    -   'characterCount': The exact character count.
    -   'emotionalTrigger': The primary psychological trigger used (e.g., "Curiosity", "Benefit-Driven", "Urgency", "Scarcity", "Social Proof").
    -   'reasoning': A brief explanation of the strategy behind the title and why it's effective.

**INPUTS FROM USER:**
*   **Video Topic/Keywords:** [User's Topic]
*   **Target Audience:** [User's Audience]
*   **Tone of Voice:** [User's Tone]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects. Each object represents a title idea and must strictly conform to the specified schema.
`;

const toneOptions = ['Professional', 'Casual', 'Energetic', 'Educational', 'Entertaining', 'Witty', 'Bold'];

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
        <p className="ml-4 text-slate-600">Optimizing Titles...</p>
    </div>
);

const ScoreCircle: React.FC<{ score: number }> = ({ score }) => {
    const getScoreColor = (s: number) => {
        if (s < 60) return 'text-orange-500';
        if (s < 85) return 'text-yellow-500';
        return 'text-green-500';
    };

    const circumference = 2 * Math.PI * 28;
    const strokeDashoffset = circumference - (score / 100) * circumference;

    return (
        <div className="relative h-20 w-20 flex-shrink-0 flex items-center justify-center">
            <svg className="absolute w-full h-full" viewBox="0 0 60 60">
                <circle className="text-slate-200" strokeWidth="5" stroke="currentColor" fill="transparent" r="28" cx="30" cy="30" />
                <circle
                    className={`${getScoreColor(score)} transition-all duration-1000 ease-out`}
                    strokeWidth="5"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="transparent"
                    r="28"
                    cx="30"
                    cy="30"
                    transform="rotate(-90 30 30)"
                />
            </svg>
            <span className={`text-2xl font-bold ${getScoreColor(score)}`}>{score}</span>
        </div>
    );
};

interface ResultCardProps {
    result: YouTubeVideoTitle;
    isFavorited: boolean;
    onToggleFavorite: () => void;
    onCopy: () => void;
    isCopied: boolean;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, isFavorited, onToggleFavorite, onCopy, isCopied }) => (
    <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow duration-200 flex items-center gap-5">
        <ScoreCircle score={result.score} />
        <div className="flex-grow">
            <h3 className="text-lg font-semibold text-slate-800">{result.title}</h3>
            <div className="mt-2 flex flex-wrap gap-2 items-center text-xs">
                 <span className={`font-medium px-2 py-1 rounded-full ${result.characterCount > 70 ? 'bg-red-100 text-red-800' : 'bg-slate-100 text-slate-700'}`}>
                    Chars: {result.characterCount}
                 </span>
                <span className="font-medium px-2 py-1 rounded-full bg-sky-100 text-sky-800">
                    Trigger: {result.emotionalTrigger}
                </span>
            </div>
             <p className="text-sm text-slate-500 mt-2 bg-slate-50 p-2 rounded-md border border-slate-200">
                <strong>Strategy:</strong> {result.reasoning}
            </p>
        </div>
        <div className="flex flex-col justify-start items-center gap-2 self-stretch">
            <button onClick={onToggleFavorite} title={isFavorited ? "Remove from favorites" : "Add to favorites"} className="p-2 text-slate-400 hover:text-yellow-500 rounded-full hover:bg-slate-100 transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 ${isFavorited ? 'text-yellow-400 fill-current' : 'text-slate-400'}`} viewBox="0 0 20 20" fill="none" stroke="currentColor">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" strokeWidth="1.25" />
                </svg>
            </button>
            <button onClick={onCopy} title="Copy title" className="p-2 text-slate-400 hover:text-blue-600 rounded-full hover:bg-slate-100 transition-colors">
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

interface YouTubeVideoTitleOptimizerProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const YouTubeVideoTitleOptimizer: React.FC<YouTubeVideoTitleOptimizerProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        topic: '',
        audience: '',
        tone: 'Casual',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<YouTubeVideoTitle[]>([]);
    const [favorites, setFavorites] = useState<YouTubeVideoTitle[]>([]);
    const [copiedTitle, setCopiedTitle] = useState<string | null>(null);

    const handleToggleFavorite = (titleToToggle: YouTubeVideoTitle) => {
        setFavorites(prev => {
            const isFavorited = prev.some(fav => fav.title === titleToToggle.title);
            return isFavorited
                ? prev.filter(fav => fav.title !== titleToToggle.title)
                : [...prev, titleToToggle];
        });
    };

    const handleCopy = (title: string) => {
        navigator.clipboard.writeText(title);
        setCopiedTitle(title);
        setTimeout(() => setCopiedTitle(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.topic.trim()) {
            setError('Video Topic/Keywords is a required field.');
            return;
        }

        if (!apiKey) {
            setError('API Key not found. Please set your Gemini API Key in the settings.');
            return;
        }

        setIsLoading(true);
        setError(null);
        setResults([]);
        setFavorites([]);

        const userInput = `
          **INPUTS FROM USER:**
          *   **Video Topic/Keywords:** \`${formData.topic}\`
          *   **Target Audience:** \`${formData.audience || 'General Audience'}\`
          *   **Tone of Voice:** \`${formData.tone}\`
        `;
        const fullPrompt = `${YOUTUBE_TITLE_OPTIMIZER_PROMPT}\n\n${userInput}`;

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
                                score: { type: Type.INTEGER },
                                characterCount: { type: Type.INTEGER },
                                emotionalTrigger: { type: Type.STRING },
                                reasoning: { type: Type.STRING },
                            },
                            required: ["title", "score", "characterCount", "emotionalTrigger", "reasoning"]
                        },
                    },
                },
            });

            const titleResults = JSON.parse(response.text);
            setResults(titleResults);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate titles. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };

    const favoritedTitlesSet = useMemo(() => new Set(favorites.map(f => f.title)), [favorites]);
    const isFormIncomplete = !formData.topic.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">YouTube Video Title Optimizer</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Generate click-worthy titles to maximize your video's CTR and views.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div>
                        <label htmlFor="topic" className={labelClasses}>Video Topic / Keywords {requiredSpan}</label>
                        <input type="text" id="topic" name="topic" value={formData.topic} onChange={e => setFormData(p => ({...p, topic: e.target.value}))} className={formFieldClasses} required placeholder="e.g., How to make cold brew coffee at home" />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="audience" className={labelClasses}>Target Audience (Optional)</label>
                            <input type="text" id="audience" name="audience" value={formData.audience} onChange={e => setFormData(p => ({...p, audience: e.target.value}))} className={formFieldClasses} placeholder="e.g., Coffee beginners, baristas" />
                        </div>
                        <div>
                            <label htmlFor="tone" className={labelClasses}>Tone of Voice</label>
                            <select id="tone" name="tone" value={formData.tone} onChange={e => setFormData(p => ({...p, tone: e.target.value}))} className={formFieldClasses}>
                                {toneOptions.map(style => <option key={style} value={style}>{style}</option>)}
                            </select>
                        </div>
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-red-600 text-white font-bold py-3 px-4 rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                        {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Generating...' : 'Generate Titles'}
                    </button>
                </form>
            </div>

            <div className="mt-12 max-w-4xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                 {favorites.length > 0 && (
                    <div className="mb-8">
                        <h2 className="text-2xl font-bold text-slate-800 mb-4 flex items-center gap-2">
                             <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-yellow-500" viewBox="0 0 20 20" fill="currentColor"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg>
                            Favorited Titles
                        </h2>
                        <div className="space-y-4">
                            {favorites.map((result) => (
                                <ResultCard 
                                    key={result.title}
                                    result={result}
                                    isFavorited={true}
                                    onToggleFavorite={() => handleToggleFavorite(result)}
                                    onCopy={() => handleCopy(result.title)}
                                    isCopied={copiedTitle === result.title}
                                />
                            ))}
                        </div>
                        <hr className="my-8 border-slate-200" />
                    </div>
                )}

                {!isLoading && results.length > 0 && (
                    <div className="space-y-4">
                        {results.map((result) => (
                            <ResultCard 
                                key={result.title}
                                result={result}
                                isFavorited={favoritedTitlesSet.has(result.title)}
                                onToggleFavorite={() => handleToggleFavorite(result)}
                                onCopy={() => handleCopy(result.title)}
                                isCopied={copiedTitle === result.title}
                            />
                        ))}
                    </div>
                )}

                {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Ready to get more views?</h3>
                        <p className="text-slate-500 mt-2">Enter your video topic to generate optimized titles.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default YouTubeVideoTitleOptimizer;
