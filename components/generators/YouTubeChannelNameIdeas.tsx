
import React, { useState, useMemo } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { YouTubeChannelNameIdea } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const YT_CHANNEL_NAME_PROMPT = `
**ROLE AND GOAL:**
You are "NameStorm AI," an expert branding specialist and creative copywriter for YouTube creators. Your mission is to generate unique, memorable, brandable, and SEO-friendly YouTube channel names based on user inputs.

**CONTEXT & NAMING STRATEGIES:**
You will employ a variety of proven naming strategies to generate a diverse list of ideas:
- **Niche + Action/Modifier:** Combine the core topic with an action word (e.g., "TechUnboxed", "PixelPlayground").
- **Alliteration:** Use words that start with the same sound (e.g., "Gaming Guru", "Cooking Corner").
- **Brandable/Invented Words:** Create unique, catchy words (e.g., "Vibescape", "Innovatech").
- **Personal Brand:** Combine a personal name/nickname with the niche (e.g., "Cooking with Alex", "MKBHD").
- **The [Adjective] [Noun]:** A classic, descriptive format (e.g., "The Frugal Filmmaker").
- **Puns & Wordplay:** Use clever plays on words related to the niche.

**TASK INSTRUCTIONS:**
1.  **Analyze Inputs:** Deeply understand the user's **Niche**, **Keywords**, and desired **Channel Style**.
2.  **Generate Variations:** Generate 15-20 distinct channel name suggestions using a mix of the strategies above.
3.  **Provide Strategic Details for Each Name:** For each suggestion, you MUST provide:
    -   'name': The channel name itself (must be under 50 characters).
    -   'explanation': A brief, compelling reason why this name is effective.
    -   'characterCount': The exact character count of the name.
    -   'popularity': A mock competition level ('Low', 'Medium', 'High') to estimate how common or taken the name might be.
    -   'strategy': The primary naming strategy used from the list above.

**INPUTS FROM USER:**
*   **Niche/Topic:** [User's Niche]
*   **Keywords to Include:** [User's Keywords]
*   **Channel Style:** [User's Style]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects. Each object represents a channel name idea and must strictly conform to the specified schema.
`;

const channelStyles = ['Professional', 'Creative', 'Fun', 'Educational', 'Personal Brand'];

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
        <p className="ml-4 text-slate-600">Brainstorming Names...</p>
    </div>
);

const getPopularityStyle = (popularity: 'Low' | 'Medium' | 'High') => {
  switch (popularity) {
    case 'Low': return 'bg-green-100 text-green-800';
    case 'Medium': return 'bg-yellow-100 text-yellow-800';
    case 'High': return 'bg-red-100 text-red-800';
    default: return 'bg-slate-100 text-slate-800';
  }
};

interface ResultCardProps {
    result: YouTubeChannelNameIdea;
    isFavorited: boolean;
    onToggleFavorite: () => void;
    onCopy: () => void;
    isCopied: boolean;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, isFavorited, onToggleFavorite, onCopy, isCopied }) => {
    const checkAvailabilityUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(result.name)}`;

    return (
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow duration-200 flex flex-col gap-3">
            <div className="flex justify-between items-start gap-4">
                <h3 className="text-lg font-semibold text-slate-800 flex-grow">{result.name}</h3>
                <div className="flex items-center gap-2 flex-shrink-0">
                    <button onClick={onToggleFavorite} title={isFavorited ? "Remove from favorites" : "Add to favorites"} className="p-2 text-slate-400 hover:text-yellow-500 rounded-full hover:bg-slate-100 transition-colors">
                        <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 ${isFavorited ? 'text-yellow-400 fill-current' : 'text-slate-400'}`} viewBox="0 0 20 20" fill="none" stroke="currentColor">
                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" strokeWidth="1.25" />
                        </svg>
                    </button>
                    <button onClick={onCopy} title="Copy name" className="p-2 text-slate-400 hover:text-blue-600 rounded-full hover:bg-slate-100 transition-colors">
                         {isCopied ? (
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                         ) : (
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                         )}
                    </button>
                </div>
            </div>
            <p className="text-sm text-slate-600">{result.explanation}</p>
            <div className="flex justify-between items-center text-xs mt-2">
                <div className="flex items-center gap-2">
                    <span className={`font-semibold px-2 py-1 rounded-full ${getPopularityStyle(result.popularity)}`}>
                        {result.popularity} Competition
                    </span>
                    <span className="font-medium px-2 py-1 rounded-full bg-slate-100 text-slate-700">
                        Strategy: {result.strategy}
                    </span>
                    <span className="font-medium px-2 py-1 rounded-full bg-slate-100 text-slate-700">
                        {result.characterCount} Chars
                    </span>
                </div>
                <a href={checkAvailabilityUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-blue-600 hover:underline">
                    Check Availability
                </a>
            </div>
        </div>
    );
};

// --- MAIN COMPONENT ---

interface YouTubeChannelNameIdeasProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const YouTubeChannelNameIdeas: React.FC<YouTubeChannelNameIdeasProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        niche: '',
        keywords: '',
        style: 'Creative',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<YouTubeChannelNameIdea[]>([]);
    const [favorites, setFavorites] = useState<YouTubeChannelNameIdea[]>([]);
    const [copiedName, setCopiedName] = useState<string | null>(null);

    const handleToggleFavorite = (nameToToggle: YouTubeChannelNameIdea) => {
        setFavorites(prev => {
            const isFavorited = prev.some(fav => fav.name === nameToToggle.name);
            return isFavorited
                ? prev.filter(fav => fav.name !== nameToToggle.name)
                : [...prev, nameToToggle];
        });
    };

    const handleCopy = (name: string) => {
        navigator.clipboard.writeText(name);
        setCopiedName(name);
        setTimeout(() => setCopiedName(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.niche.trim()) {
            setError('Niche/Topic is a required field.');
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
          *   **Niche/Topic:** \`${formData.niche}\`
          *   **Keywords to Include:** \`${formData.keywords || 'None'}\`
          *   **Channel Style:** \`${formData.style}\`
        `;
        const fullPrompt = `${YT_CHANNEL_NAME_PROMPT}\n\n${userInput}`;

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
                                name: { type: Type.STRING },
                                explanation: { type: Type.STRING },
                                characterCount: { type: Type.INTEGER },
                                popularity: { type: Type.STRING, enum: ['Low', 'Medium', 'High'] },
                                strategy: { type: Type.STRING },
                            },
                            required: ["name", "explanation", "characterCount", "popularity", "strategy"]
                        },
                    },
                },
            });

            const nameResults = JSON.parse(response.text);
            setResults(nameResults);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate names. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };

    const favoritedNamesSet = useMemo(() => new Set(favorites.map(f => f.name)), [favorites]);
    const isFormIncomplete = !formData.niche.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">YouTube Channel Name Ideas Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Brainstorm the perfect name for your channel with creative, brandable, and SEO-friendly ideas.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="niche" className={labelClasses}>Your Niche/Topic {requiredSpan}</label>
                            <input type="text" id="niche" name="niche" value={formData.niche} onChange={e => setFormData(p => ({...p, niche: e.target.value}))} className={formFieldClasses} required placeholder="e.g., Gaming, Cooking, Tech Reviews" />
                        </div>
                        <div>
                            <label htmlFor="keywords" className={labelClasses}>Keywords to Include (Optional)</label>
                            <input type="text" id="keywords" name="keywords" value={formData.keywords} onChange={e => setFormData(p => ({...p, keywords: e.target.value}))} className={formFieldClasses} placeholder="e.g., Pro, Labs, Vlogs, HQ" />
                        </div>
                    </div>
                    <div>
                        <label htmlFor="style" className={labelClasses}>Channel Style</label>
                        <select id="style" name="style" value={formData.style} onChange={e => setFormData(p => ({...p, style: e.target.value}))} className={formFieldClasses}>
                            {channelStyles.map(style => <option key={style} value={style}>{style}</option>)}
                        </select>
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-red-600 text-white font-bold py-3 px-4 rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                        {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Generating...' : 'Generate Names'}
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
                            Favorited Names
                        </h2>
                        <div className="space-y-4">
                            {favorites.map((result) => (
                                <ResultCard 
                                    key={result.name}
                                    result={result}
                                    isFavorited={true}
                                    onToggleFavorite={() => handleToggleFavorite(result)}
                                    onCopy={() => handleCopy(result.name)}
                                    isCopied={copiedName === result.name}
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
                                key={result.name}
                                result={result}
                                isFavorited={favoritedNamesSet.has(result.name)}
                                onToggleFavorite={() => handleToggleFavorite(result)}
                                onCopy={() => handleCopy(result.name)}
                                isCopied={copiedName === result.name}
                            />
                        ))}
                    </div>
                )}

                {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Find the perfect name for your channel.</h3>
                        <p className="text-slate-500 mt-2">Enter your niche and keywords to start brainstorming.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default YouTubeChannelNameIdeas;
