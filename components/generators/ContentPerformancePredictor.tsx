
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { ContentPerformancePrediction, PerformanceMetric } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const CONTENT_PERFORMANCE_PREDICTOR_PROMPT = `
**ROLE AND GOAL:**
You are "PredictivePulse AI," an expert content performance analyst. Your task is to analyze a piece of content and predict its potential performance on a specific platform, based on the user's primary goal.

**CONTEXT & ANALYSIS METRICS:**
- **Overall Score (0-100):** A holistic score predicting the content's likelihood of success.
- **Performance Breakdown:**
    -   **Engagement:** Predicts potential for likes, comments, shares.
    -   **Reach:** Predicts potential for visibility and impressions.
    -   **Conversions:** Predicts potential for driving the user's primary goal (e.g., clicks, sign-ups).
- **Suggestions:** Actionable tips to improve the content's performance.

**TASK INSTRUCTIONS:**
1.  **Analyze Inputs:** Read the user's **Content**, **Target Platform**, and **Primary Goal**.
2.  **Generate Prediction:**
    -   Provide an 'overallScore' from 0-100.
    -   Write a brief 'predictionSummary' explaining the score.
    -   Create a 'performanceBreakdown' array with exactly three objects, one for each metric ('Engagement', 'Reach', 'Conversions'). For each metric, provide a 'name', 'score' (0-100), 'potential' ('Low', 'Medium', 'High'), and a brief 'analysis'.
    -   Generate an array of 3-5 specific 'suggestions' to improve the content.

**INPUTS FROM USER:**
*   **Content to Analyze:** [User's text]
*   **Target Platform:** [User's chosen platform]
*   **Primary Goal:** [User's chosen goal]

**OUTPUT FORMAT:**
You MUST provide your response as a single JSON object that strictly conforms to the specified schema.
`;

const platforms = ['Blog Post / SEO', 'YouTube', 'Instagram', 'TikTok', 'LinkedIn', 'Twitter/X'];
const goals = ['Maximize Engagement', 'Maximize Reach / Virality', 'Drive Conversions / Clicks', 'Build Brand Authority'];

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Predicting Performance...</p>
    </div>
);

const ScoreCircle: React.FC<{ score: number }> = ({ score }) => {
    const getScoreColor = (s: number) => {
        if (s < 50) return { text: 'text-red-500', stroke: 'stroke-red-500' };
        if (s < 80) return { text: 'text-yellow-500', stroke: 'stroke-yellow-500' };
        return { text: 'text-green-500', stroke: 'stroke-green-500' };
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
                <span className="text-sm font-semibold text-slate-500">/ 100</span>
            </div>
        </div>
    );
};


const MetricCard: React.FC<{ metric: PerformanceMetric }> = ({ metric }) => {
    const getPotentialColor = (potential: string) => {
        if (potential === 'High') return 'bg-green-100 text-green-800';
        if (potential === 'Medium') return 'bg-yellow-100 text-yellow-800';
        return 'bg-red-100 text-red-800';
    };
    return (
        <div className="bg-slate-50 p-4 rounded-lg">
            <div className="flex justify-between items-center">
                <h4 className="font-bold text-slate-800">{metric.name}</h4>
                <span className={`text-xs font-bold px-2 py-1 rounded-full ${getPotentialColor(metric.potential)}`}>{metric.potential}</span>
            </div>
            <p className="text-sm text-slate-600 mt-2">{metric.analysis}</p>
        </div>
    );
};

// --- MAIN COMPONENT ---

interface ContentPerformancePredictorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const ContentPerformancePredictor: React.FC<ContentPerformancePredictorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        content: '',
        platform: platforms[0],
        goal: goals[0],
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<ContentPerformancePrediction | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.content.trim()) {
            setError('Content to Analyze is a required field.');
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
          **Content to Analyze:** \`${formData.content}\`
          **Target Platform:** \`${formData.platform}\`
          **Primary Goal:** \`${formData.goal}\`
        `;
        const fullPrompt = `${CONTENT_PERFORMANCE_PREDICTOR_PROMPT}\n\n${userInput}`;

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
                            overallScore: { type: Type.INTEGER },
                            predictionSummary: { type: Type.STRING },
                            performanceBreakdown: {
                                type: Type.ARRAY,
                                items: {
                                    type: Type.OBJECT,
                                    properties: {
                                        name: { type: Type.STRING },
                                        score: { type: Type.INTEGER },
                                        potential: { type: Type.STRING },
                                        analysis: { type: Type.STRING },
                                    }
                                }
                            },
                            suggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
                        },
                    },
                },
            });

            const analysisResult = JSON.parse(response.text);
            setResults(analysisResult);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to analyze content. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.content.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400 font-mono text-sm";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Content Performance Predictor</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Get an AI-powered forecast of your content's potential for success before you publish.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-1">
                    <form onSubmit={handleSubmit} className="sticky top-24 space-y-6 bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <div>
                            <label htmlFor="content" className={labelClasses}>Content to Analyze {requiredSpan}</label>
                            <textarea id="content" name="content" value={formData.content} onChange={e => setFormData(p => ({...p, content: e.target.value}))} className={formFieldClasses} required rows={15} placeholder="Paste your full article text, script, or post copy here..."></textarea>
                        </div>
                         <div>
                            <label htmlFor="platform" className={labelClasses}>Target Platform</label>
                            <select id="platform" name="platform" value={formData.platform} onChange={e => setFormData(p => ({...p, platform: e.target.value}))} className={formFieldClasses}>
                                {platforms.map(p => <option key={p} value={p}>{p}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="goal" className={labelClasses}>Primary Goal</label>
                            <select id="goal" name="goal" value={formData.goal} onChange={e => setFormData(p => ({...p, goal: e.target.value}))} className={formFieldClasses}>
                                {goals.map(g => <option key={g} value={g}>{g}</option>)}
                            </select>
                        </div>
                        <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                            {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                            {isLoading ? 'Predicting...' : 'Predict Performance'}
                        </button>
                    </form>
                </div>

                <div className="lg:col-span-2">
                    {isLoading && <Loader />}
                    {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                    
                    {apiKey && !isLoading && !results && !error && (
                        <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200 sticky top-24">
                            <h3 className="text-xl font-medium text-slate-700">Ready to forecast your content's success?</h3>
                            <p className="text-slate-500 mt-2">Enter your content on the left to get a detailed prediction.</p>
                        </div>
                    )}

                    {results && (
                        <div className="space-y-6">
                            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg flex flex-col md:flex-row items-center gap-8">
                                <ScoreCircle score={results.overallScore} />
                                <div className="flex-grow text-center md:text-left">
                                    <h2 className="text-2xl font-bold text-slate-900 mb-2">Overall Performance Score</h2>
                                    <p className="text-slate-600">{results.predictionSummary}</p>
                                </div>
                            </div>

                            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                                <h2 className="text-xl font-bold text-slate-900 mb-4">Performance Breakdown</h2>
                                <div className="space-y-3">
                                    {results.performanceBreakdown.map((metric, i) => (
                                        <MetricCard key={i} metric={metric} />
                                    ))}
                                </div>
                            </div>
                            
                            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                                <h2 className="text-xl font-bold text-slate-900 mb-4">Improvement Suggestions</h2>
                                <ul className="list-disc list-inside space-y-2 text-slate-700 text-sm">
                                    {results.suggestions.map((sugg, i) => <li key={i}>{sugg}</li>)}
                                </ul>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default ContentPerformancePredictor;
