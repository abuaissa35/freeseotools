import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { TrendingTopic } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const TRENDING_TOPICS_PROMPT = `
**ROLE AND GOAL:**
You are "TrendSpotter AI," a real-time trend analysis engine. Your mission is to identify and present the most current and viral trending topics based on a user's specified category and region. Your goal is to provide actionable insights for content creators, marketers, and researchers.

**CONTEXT:**
You are simulating a real-time analysis of social media, news outlets, and search data to find what is currently popular and capturing public attention.

**TASK INSTRUCTIONS:**
1.  **Analyze Inputs:** Consider the user's chosen **Category** and **Region**.
2.  **Generate Trending Topics:** Generate a list of 8-12 current or very recent trending topics that are relevant to the inputs.
3.  **Provide Actionable Insights:** For each topic, you MUST provide:
    -   A clear 'topic' name.
    -   A 'trendingScore' from 0-100, where 100 is "going viral right now." This score should reflect current popularity and velocity.
    -   The public 'sentiment' ('Positive', 'Neutral', 'Negative').
    -   An array of 'relatedKeywords' and hashtags (as strings).
    -   A creative 'contentAngle' suggesting a specific way a creator could make content about this trend (e.g., "A 'how-to' guide explaining the trend for beginners," "An opinion piece on its cultural impact," "A listicle of the top 5 examples.").

**INPUTS FROM USER:**
*   **Category:** [User's selected category]
*   **Region:** [User's selected region]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects. Each object represents a trending topic and must conform to the specified schema.
`;

const topicCategories = [
    'Technology', 'Entertainment', 'News', 'Sports', 'Social Media',
    'Business', 'Health', 'Science', 'Politics', 'Gaming', 'Fashion'
];

const topicRegions = ['Global', 'North America', 'Europe', 'Asia', 'South America', 'Africa', 'Australia'];

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Discovering Trends...</p>
    </div>
);

const getSentimentStyle = (sentiment: string) => {
    if (sentiment === 'Positive') return 'bg-green-100 text-green-800';
    if (sentiment === 'Neutral') return 'bg-slate-100 text-slate-800';
    if (sentiment === 'Negative') return 'bg-red-100 text-red-800';
    return 'bg-gray-100 text-gray-800';
};

interface ResultCardProps {
    result: TrendingTopic;
    onCopy: () => void;
    isCopied: boolean;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, onCopy, isCopied }) => (
    <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow duration-200 flex flex-col gap-4">
        <div className="flex justify-between items-start gap-4">
            <h3 className="text-lg font-semibold text-slate-800 flex-grow">{result.topic}</h3>
            <div className="text-right flex-shrink-0">
                <div className="text-3xl font-bold text-blue-600">{result.trendingScore}</div>
                <div className="text-xs font-semibold text-slate-500">TRENDING SCORE</div>
            </div>
        </div>
        <div className="flex flex-wrap gap-2 items-center text-xs">
            <span className={`font-medium px-2 py-1 rounded-full ${getSentimentStyle(result.sentiment)}`}>
                {result.sentiment}
            </span>
        </div>
        <div>
            <h4 className="text-sm font-semibold text-slate-700 mb-2">Related Keywords & Hashtags:</h4>
            <div className="flex flex-wrap gap-1.5">
                {result.relatedKeywords.map((kw, i) => (
                    <span key={i} className="text-xs bg-slate-100 text-slate-700 font-medium px-2 py-1 rounded-md">{kw}</span>
                ))}
            </div>
        </div>
        <div className="text-sm text-slate-600 bg-slate-50 p-3 rounded-md border border-slate-200 relative">
             <button onClick={onCopy} title="Copy Content Angle" className="absolute top-2 right-2 p-1.5 text-slate-400 hover:text-blue-600 rounded-full hover:bg-slate-200 transition-colors">
                {isCopied ? (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                ) : (
                   <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                )}
            </button>
            <p><strong className="text-slate-800">💡 Content Angle:</strong> {result.contentAngle}</p>
        </div>
    </div>
);

// --- MAIN COMPONENT ---

interface TrendingTopicsGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const TrendingTopicsGenerator: React.FC<TrendingTopicsGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        category: topicCategories[0],
        region: topicRegions[0],
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<TrendingTopic[]>([]);
    const [copiedTopic, setCopiedTopic] = useState<string | null>(null);

    const handleCopy = (topic: string, angle: string) => {
        navigator.clipboard.writeText(angle);
        setCopiedTopic(topic);
        setTimeout(() => setCopiedTopic(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!apiKey) {
            setError('API Key not found. Please set your Gemini API Key in the settings.');
            return;
        }

        setIsLoading(true);
        setError(null);
        setResults([]);

        const userInput = `
          **INPUTS FROM USER:**
          *   **Category:** \`${formData.category}\`
          *   **Region:** \`${formData.region}\`
        `;
        const fullPrompt = `${TRENDING_TOPICS_PROMPT}\n\n${userInput}`;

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
                                topic: { type: Type.STRING },
                                trendingScore: { type: Type.INTEGER },
                                sentiment: { type: Type.STRING, enum: ['Positive', 'Neutral', 'Negative'] },
                                relatedKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
                                contentAngle: { type: Type.STRING },
                            },
                            required: ["topic", "trendingScore", "sentiment", "relatedKeywords", "contentAngle"]
                        },
                    },
                },
            });

            const trendingResults = JSON.parse(response.text);
            setResults(trendingResults);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate topics. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Trending Topics Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Discover what's popular right now to create timely and relevant content.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="category" className={labelClasses}>Category</label>
                            <select id="category" name="category" value={formData.category} onChange={(e) => setFormData(p => ({...p, category: e.target.value}))} className={formFieldClasses}>
                                {topicCategories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="region" className={labelClasses}>Region</label>
                            <select id="region" name="region" value={formData.region} onChange={(e) => setFormData(p => ({...p, region: e.target.value}))} className={formFieldClasses}>
                                {topicRegions.map(reg => <option key={reg} value={reg}>{reg}</option>)}
                            </select>
                        </div>
                    </div>
                    <button type="submit" disabled={isLoading} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                         {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Finding Trends...' : 'Generate Trends'}
                    </button>
                </form>
            </div>

            <div className="mt-12 max-w-4xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {!isLoading && results.length > 0 && (
                     <div className="space-y-4">
                      {results.map((result, index) => (
                          <ResultCard 
                            key={index} 
                            result={result} 
                            onCopy={() => handleCopy(result.topic, result.contentAngle)}
                            isCopied={copiedTopic === result.topic}
                          />
                        ))}
                    </div>
                )}

                {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Find out what's buzzing.</h3>
                        <p className="text-slate-500 mt-2">Select your category and region to discover current trending topics.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />

        </ToolPageLayout>
    );
};

export default TrendingTopicsGenerator;