
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { ContentFreshnessAnalysis } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const CONTENT_FRESHNESS_PROMPT = `
**ROLE AND GOAL:**
You are "FreshBot AI," an expert SEO Content Strategist specializing in content decay and freshness. Your primary goal is to analyze a piece of content and its publication date to determine if it's outdated and provide actionable recommendations for updating it to improve its relevance and SEO performance.

**CONTEXT & ANALYSIS METRICS:**
- **Freshness Score (0-100):** A score where 100 is perfectly fresh and 0 is critically outdated. This is based on the content's age, the topic's velocity (how fast things change), and the language used.
- **Update Priority:** A classification ('Critical', 'High', 'Medium', 'Low') of how urgently the content needs an update.
- **Analysis Summary:** A brief, high-level summary of why the content is considered fresh or outdated.
- **Suggestions:** Specific, actionable tips for updating the content, focusing on SEO impact.

**TASK INSTRUCTIONS:**
1.  **Analyze the Inputs:** Read the user's **Article Text** and consider its **Original Publication Date**.
2.  **Calculate Freshness:** Based on the content and date, provide a 'freshnessScore' from 0 to 100.
3.  **Determine Priority:** Assign an 'updatePriority' level.
4.  **Summarize Findings:** Write a concise 'analysisSummary'.
5.  **Provide Actionable Suggestions:** Generate an array of 3-5 specific 'suggestions'. For each, provide the 'suggestion' and the 'reasoning' behind it.

**INPUTS FROM USER:**
*   **Article Text:** [User's article content]
*   **Original Publication Date:** [User's date]

**OUTPUT FORMAT:**
You MUST provide your response as a single JSON object that strictly conforms to the specified schema.
`;

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Analyzing Freshness...</p>
    </div>
);

const ScoreCircle: React.FC<{ score: number }> = ({ score }) => {
    const getScoreColor = (s: number) => {
        if (s < 50) return 'text-red-500';
        if (s < 80) return 'text-yellow-500';
        return 'text-green-500';
    };

    const circumference = 2 * Math.PI * 40;
    const strokeDashoffset = circumference - (score / 100) * circumference;

    return (
        <div className="relative w-28 h-28">
            <svg className="w-full h-full" viewBox="0 0 100 100">
                <circle className="text-slate-200" strokeWidth="10" stroke="currentColor" fill="transparent" r="40" cx="50" cy="50" />
                <circle
                    className={`${getScoreColor(score)} transition-all duration-1000 ease-out`}
                    strokeWidth="10" strokeDasharray={circumference} strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round" fill="transparent" r="40" cx="50" cy="50"
                    transform="rotate(-90 50 50)"
                />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className={`text-3xl font-bold ${getScoreColor(score)}`}>{score}</span>
                <span className="text-xs font-semibold text-slate-500">/ 100</span>
            </div>
        </div>
    );
};

// --- MAIN COMPONENT ---

interface ContentFreshnessAnalyzerProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const ContentFreshnessAnalyzer: React.FC<ContentFreshnessAnalyzerProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        text: '',
        date: new Date().toISOString().split('T')[0], // Default to today
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<ContentFreshnessAnalysis | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.text.trim()) {
            setError('Article Text is a required field.');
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
          *   **Article Text:** \`${formData.text}\`
          *   **Original Publication Date:** \`${formData.date}\`
        `;
        const fullPrompt = `${CONTENT_FRESHNESS_PROMPT}\n\n${userInput}`;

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
                            freshnessScore: { type: Type.INTEGER },
                            updatePriority: { type: Type.STRING, enum: ['Critical', 'High', 'Medium', 'Low'] },
                            analysisSummary: { type: Type.STRING },
                            suggestions: { 
                                type: Type.ARRAY, 
                                items: {
                                    type: Type.OBJECT,
                                    properties: {
                                        suggestion: { type: Type.STRING },
                                        reasoning: { type: Type.STRING },
                                    }
                                } 
                            },
                        },
                        required: ["freshnessScore", "updatePriority", "analysisSummary", "suggestions"]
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
    
    const isFormIncomplete = !formData.text.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;
    
    const getPriorityStyle = (priority: string) => {
        switch(priority) {
            case 'Critical': return 'text-red-600 bg-red-100';
            case 'High': return 'text-orange-600 bg-orange-100';
            case 'Medium': return 'text-yellow-600 bg-yellow-100';
            case 'Low': return 'text-green-600 bg-green-100';
            default: return 'text-slate-600 bg-slate-100';
        }
    }

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Content Freshness Analyzer</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Analyze your content's relevance and get actionable suggestions for updates.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div>
                    <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 rounded-xl border border-slate-200 shadow-lg sticky top-24">
                        <div>
                            <label htmlFor="text" className={labelClasses}>Article Text {requiredSpan}</label>
                            <textarea id="text" name="text" value={formData.text} onChange={e => setFormData(p => ({...p, text: e.target.value}))} className={formFieldClasses} required rows={15} placeholder="Paste your full article text here..."></textarea>
                        </div>
                         <div>
                            <label htmlFor="date" className={labelClasses}>Original Publication Date</label>
                            <input type="date" id="date" name="date" value={formData.date} onChange={e => setFormData(p => ({...p, date: e.target.value}))} className={formFieldClasses} />
                        </div>
                        <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                            {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                            {isLoading ? 'Analyzing...' : 'Analyze Freshness'}
                        </button>
                    </form>
                </div>

                <div>
                    {isLoading && <Loader />}
                    {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                    
                     {!apiKey && !isLoading && (
                        <div className="text-center py-16 px-6 bg-yellow-50 rounded-xl border-2 border-dashed border-yellow-200 sticky top-24">
                            <h3 className="text-xl font-medium text-yellow-800">API Key Required</h3>
                            <p className="text-yellow-700 mt-2">Please set your Google Gemini API key in the settings to use this tool.</p>
                        </div>
                    )}
                    
                    {apiKey && !isLoading && !results && !error && (
                        <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200 sticky top-24">
                            <h3 className="text-xl font-medium text-slate-700">Is your content still relevant?</h3>
                            <p className="text-slate-500 mt-2">Enter your content on the left to find out.</p>
                        </div>
                    )}

                    {results && (
                        <div className="space-y-6">
                            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg text-center">
                                <h2 className="text-lg font-bold text-slate-900 mb-4">Freshness Score</h2>
                                <div className="flex justify-center mb-4">
                                     <ScoreCircle score={results.freshnessScore} />
                                </div>
                                 <div className="flex justify-center">
                                    <span className={`text-lg font-bold px-4 py-2 rounded-full ${getPriorityStyle(results.updatePriority)}`}>
                                        Priority: {results.updatePriority}
                                    </span>
                                </div>
                                <p className="text-slate-600 mt-4 text-sm">{results.analysisSummary}</p>
                            </div>
                            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                                <h2 className="text-xl font-bold text-slate-900 mb-4">Update Suggestions</h2>
                                <div className="space-y-4">
                                {results.suggestions.map((item, index) => (
                                    <div key={index} className="border-l-4 border-green-500 pl-3 bg-slate-50 p-3 rounded-r-md">
                                        <h4 className="font-semibold text-green-800">{item.suggestion}</h4>
                                        <p className="text-xs text-slate-500 mt-1">{item.reasoning}</p>
                                    </div>
                                ))}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default ContentFreshnessAnalyzer;
