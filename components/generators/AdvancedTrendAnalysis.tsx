
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { AdvancedTrendAnalysisResult, ContentIdea } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const ADVANCED_TREND_ANALYSIS_PROMPT = `
**ROLE AND GOAL:**
You are "TrendForecaster AI," an expert data scientist and content strategist. Your goal is to analyze a given topic and provide a comprehensive trend analysis, including predictive insights and actionable content ideas. You will simulate an analysis of social media, search data, and news outlets.

**CONTEXT & ANALYSIS METRICS:**
- **Trend Score (0-100):** A score representing current popularity and velocity. 100 is "going viral."
- **Trajectory:** The current lifecycle phase of the trend ('Rising', 'Peaking', 'Falling', 'Stable').
- **Sentiment:** The overall public feeling ('Positive', 'Neutral', 'Negative', 'Mixed').
- **Key Demographics:** The primary audience engaging with this trend.
- **Analysis Summary:** A brief, insightful summary of the trend's context and importance.
- **Content Ideas:** Specific, creative ideas for content that capitalizes on the trend.

**TASK INSTRUCTIONS:**
1.  **Analyze Inputs:** Deeply understand the user's **Topic**, **Region**, and desired **Timeframe**.
2.  **Generate Trend Analysis:** Based on your knowledge, simulate a trend analysis for the inputs.
3.  **Provide a Complete Report:** You MUST provide:
    -   The original 'topic'.
    -   A 'trendScore' (0-100).
    -   The 'trajectory' of the trend.
    -   The public 'sentiment'.
    -   A description of the 'keyDemographics'.
    -   A concise 'analysisSummary'.
    -   An array of 3-5 'contentIdeas'. Each idea must include a 'title', a suggested 'format', and a creative 'angle'.

**INPUTS FROM USER:**
*   **Topic:** [User's Topic]
*   **Region:** [User's Region]
*   **Timeframe:** [User's Timeframe]

**OUTPUT FORMAT:**
You MUST provide your response as a single JSON object that strictly conforms to the specified schema.
`;

const regions = ['Global', 'North America', 'Europe', 'Asia', 'South America', 'Africa', 'Australia'];
const timeframes = ['Past 7 Days', 'Past 30 Days', 'Past 90 Days', 'Past 12 Months'];

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Analyzing Trends...</p>
    </div>
);

const ScoreCircle: React.FC<{ score: number }> = ({ score }) => {
    const getScoreColor = (s: number) => {
        if (s < 50) return { text: 'text-yellow-500', stroke: 'stroke-yellow-500' };
        if (s < 80) return { text: 'text-orange-500', stroke: 'stroke-orange-500' };
        return { text: 'text-red-500', stroke: 'stroke-red-500' };
    };

    const style = getScoreColor(score);
    const circumference = 2 * Math.PI * 56;
    const strokeDashoffset = circumference - (score / 100) * circumference;

    return (
        <div className="relative h-40 w-40 flex-shrink-0">
            <svg className="absolute w-full h-full" viewBox="0 0 120 120">
                <circle className="text-slate-200" strokeWidth="10" stroke="currentColor" fill="transparent" r="56" cx="60" cy="60" />
                <circle
                    className={`${style.stroke} transition-all duration-1000 ease-out`}
                    strokeWidth="10" strokeDasharray={circumference} strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round" stroke="currentColor" fill="transparent"
                    r="56" cx="60" cy="60" transform="rotate(-90 60 60)"
                />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className={`text-5xl font-extrabold ${style.text}`}>{score}</span>
                <span className="text-sm font-semibold text-slate-500">Trend Score</span>
            </div>
        </div>
    );
};

const getSentimentStyle = (sentiment: string) => {
    switch (sentiment) {
        case 'Positive': return 'bg-green-100 text-green-800';
        case 'Negative': return 'bg-red-100 text-red-800';
        case 'Mixed': return 'bg-yellow-100 text-yellow-800';
        default: return 'bg-slate-100 text-slate-800';
    }
}

// --- MAIN COMPONENT ---

interface AdvancedTrendAnalysisProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const AdvancedTrendAnalysis: React.FC<AdvancedTrendAnalysisProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        topic: '',
        region: regions[0],
        timeframe: timeframes[1],
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<AdvancedTrendAnalysisResult | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.topic.trim()) {
            setError('Topic is a required field.');
            return;
        }

        if (!apiKey) {
            setError('API Key not found. Please set your Gemini API Key in the settings.');
            return;
        }

        setIsLoading(true);
        setError(null);
        setResults(null);

        const userInput = `
          **INPUTS FROM USER:**
          *   **Topic:** \`${formData.topic}\`
          *   **Region:** \`${formData.region}\`
          *   **Timeframe:** \`${formData.timeframe}\`
        `;
        const fullPrompt = `${ADVANCED_TREND_ANALYSIS_PROMPT}\n\n${userInput}`;

        try {
            const ai = new GoogleGenAI({ apiKey });
            const response = await ai.models.generateContent({
                model: "gemini-2.5-flash",
                contents: fullPrompt,
                config: {
                    responseMimeType: "application/json",
                    responseSchema: {
                        type: Type.OBJECT,
                        properties: {
                            topic: { type: Type.STRING },
                            trendScore: { type: Type.INTEGER },
                            trajectory: { type: Type.STRING },
                            sentiment: { type: Type.STRING },
                            keyDemographics: { type: Type.STRING },
                            analysisSummary: { type: Type.STRING },
                            contentIdeas: {
                                type: Type.ARRAY,
                                items: {
                                    type: Type.OBJECT,
                                    properties: {
                                        title: { type: Type.STRING },
                                        format: { type: Type.STRING },
                                        angle: { type: Type.STRING },
                                    }
                                }
                            }
                        }
                    },
                },
            });

            const analysisResult = JSON.parse(response.text);
            setResults(analysisResult);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to analyze trends. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.topic.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Advanced Trend Analysis</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Identify, analyze, and predict content trends with real-time insights and actionable ideas.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div>
                        <label htmlFor="topic" className={labelClasses}>Topic / Keyword {requiredSpan}</label>
                        <input type="text" id="topic" name="topic" value={formData.topic} onChange={e => setFormData(p => ({...p, topic: e.target.value}))} className={formFieldClasses} required placeholder="e.g., AI in marketing, sustainable travel" />
                    </div>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="region" className={labelClasses}>Region</label>
                            <select id="region" name="region" value={formData.region} onChange={e => setFormData(p => ({...p, region: e.target.value}))} className={formFieldClasses}>
                                {regions.map(r => <option key={r} value={r}>{r}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="timeframe" className={labelClasses}>Timeframe</label>
                            <select id="timeframe" name="timeframe" value={formData.timeframe} onChange={e => setFormData(p => ({...p, timeframe: e.target.value}))} className={formFieldClasses}>
                                {timeframes.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                        {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Analyzing...' : 'Analyze Trends'}
                    </button>
                </form>
            </div>

            <div className="mt-12 max-w-5xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {apiKey && !isLoading && !results && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Ready to find the next big thing?</h3>
                        <p className="text-slate-500 mt-2">Enter a topic above to get a detailed trend analysis.</p>
                    </div>
                )}

                {results && (
                    <div className="space-y-8">
                        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg flex flex-col md:flex-row items-center gap-8">
                            <ScoreCircle score={results.trendScore} />
                            <div className="flex-grow text-center md:text-left">
                                <h2 className="text-2xl font-bold text-slate-900 mb-2">Trend Analysis for "{results.topic}"</h2>
                                <p className="text-slate-600 mb-4">{results.analysisSummary}</p>
                                <div className="flex flex-wrap justify-center md:justify-start gap-4 text-sm">
                                    <span className="font-semibold text-slate-600">Trajectory: <span className="font-bold text-blue-600">{results.trajectory}</span></span>
                                     <span className={`font-semibold px-2 py-1 rounded-full ${getSentimentStyle(results.sentiment)}`}>{results.sentiment}</span>
                                    <span className="font-semibold text-slate-600">Key Demo: <span className="font-bold text-blue-600">{results.keyDemographics}</span></span>
                                </div>
                            </div>
                        </div>

                        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                            <h2 className="text-xl font-bold text-slate-900 mb-4">Actionable Content Ideas</h2>
                            <div className="space-y-4">
                            {results.contentIdeas.map((idea, index) => (
                                <div key={index} className="bg-slate-50 p-4 rounded-lg border-l-4 border-blue-500">
                                    <h4 className="font-bold text-slate-800">{idea.title}</h4>
                                    <p className="text-sm text-slate-600 mt-1">{idea.angle}</p>
                                    <span className="text-xs font-semibold bg-blue-100 text-blue-800 px-2 py-1 rounded-full mt-2 inline-block">
                                        Format: {idea.format}
                                    </span>
                                </div>
                            ))}
                            </div>
                        </div>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default AdvancedTrendAnalysis;
