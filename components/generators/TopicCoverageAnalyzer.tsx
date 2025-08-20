import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { TopicCoverageAnalysis, CoveredSubtopic, MissingSubtopic } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const TOPIC_COVERAGE_ANALYZER_PROMPT = `
**ROLE AND GOAL:**
You are an expert SEO Content Strategist. Your task is to analyze a piece of content against a provided list of essential subtopics. Your goal is to determine how comprehensively the content covers these subtopics and provide a "coverage score" and actionable feedback.

**CONTEXT & ANALYSIS METRICS:**
- **Coverage Score (0-100):** A holistic score representing how well the content covers the provided list of subtopics. 100 means all topics are covered in-depth.
- **Coverage Detail:** For each covered subtopic, explain how well it's covered (e.g., "Mentioned briefly," "Has a dedicated section").
- **Missing Topics:** Clearly identify which subtopics from the list are not present in the content.

**TASK INSTRUCTIONS:**
1.  **Analyze the Inputs:** Read the user's **Content to Analyze** and their list of **Subtopics to Cover**.
2.  **Calculate Overall Score:** Provide an overall 'coverageScore' from 0-100.
3.  **Write a Summary:** Provide a brief 'summary' of the content's topical coverage.
4.  **Identify Covered Subtopics:** Create an array of 'coveredSubtopics'. For each subtopic found in the text, include the 'subtopic' name and a 'coverageDetail' string.
5.  **Identify Missing Subtopics:** Create an array of 'missingSubtopics'. For each subtopic from the list that is NOT found, include the 'subtopic' name and a 'reasoning' string explaining its importance.
6.  **Provide Suggestions:** Generate an array of 3-5 actionable 'suggestions' for improving topic coverage.

**INPUTS FROM USER:**
*   **Content to Analyze:** [User's text]
*   **Subtopics to Cover (one per line):** [User's list of subtopics]

**OUTPUT FORMAT:**
You MUST provide your response as a single JSON object that strictly conforms to the specified schema.
`;

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Analyzing Coverage...</p>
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


// --- MAIN COMPONENT ---

interface TopicCoverageAnalyzerProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const TopicCoverageAnalyzer: React.FC<TopicCoverageAnalyzerProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        content: '',
        subtopics: '',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<TopicCoverageAnalysis | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.content.trim() || !formData.subtopics.trim()) {
            setError('Both Content and Subtopics are required fields.');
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
          **Subtopics to Cover (one per line):** \n${formData.subtopics}
        `;
        const fullPrompt = `${TOPIC_COVERAGE_ANALYZER_PROMPT}\n\n${userInput}`;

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
                            coverageScore: { type: Type.INTEGER },
                            summary: { type: Type.STRING },
                            coveredSubtopics: {
                                type: Type.ARRAY,
                                items: {
                                    type: Type.OBJECT,
                                    properties: {
                                        subtopic: { type: Type.STRING },
                                        coverageDetail: { type: Type.STRING },
                                    },
                                    required: ["subtopic", "coverageDetail"]
                                }
                            },
                            missingSubtopics: { 
                                type: Type.ARRAY,
                                items: {
                                    type: Type.OBJECT,
                                    properties: {
                                        subtopic: { type: Type.STRING },
                                        reasoning: { type: Type.STRING },
                                    },
                                     required: ["subtopic", "reasoning"]
                                }
                            },
                            suggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
                        },
                        required: ["coverageScore", "summary", "coveredSubtopics", "missingSubtopics", "suggestions"]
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
    
    const isFormIncomplete = !formData.content.trim() || !formData.subtopics.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400 font-mono text-sm";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Topic Coverage Analyzer</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Ensure your content is comprehensive by analyzing it against key subtopics.</p>
            </header>
            
            <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <label htmlFor="content" className={labelClasses}>Your Content {requiredSpan}</label>
                        <textarea id="content" name="content" value={formData.content} onChange={e => setFormData(p => ({...p, content: e.target.value}))} className={formFieldClasses} required rows={15} placeholder="Paste your full article text here..."></textarea>
                    </div>
                     <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <label htmlFor="subtopics" className={labelClasses}>Subtopics to Cover (one per line) {requiredSpan}</label>
                        <textarea id="subtopics" name="subtopics" value={formData.subtopics} onChange={e => setFormData(p => ({...p, subtopics: e.target.value}))} className={formFieldClasses} required rows={15} placeholder="List all the subtopics you want to cover..."></textarea>
                    </div>
                </div>
                <div className="max-w-3xl mx-auto">
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                        {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Analyzing...' : 'Analyze Coverage'}
                    </button>
                </div>
            </form>

            <div className="mt-12 max-w-5xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {!apiKey && !isLoading && (
                    <div className="text-center py-16 px-6 bg-yellow-50 rounded-xl border-2 border-dashed border-yellow-200">
                        <h3 className="text-xl font-medium text-yellow-800">API Key Required</h3>
                        <p className="text-yellow-700 mt-2">Please set your Google Gemini API key in the settings to use this tool.</p>
                    </div>
                )}
                
                {apiKey && !isLoading && !results && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Ready for your content analysis?</h3>
                        <p className="text-slate-500 mt-2">Enter your content and subtopics above to get started.</p>
                    </div>
                )}

                {results && (
                    <div className="space-y-8">
                        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg flex flex-col md:flex-row items-center gap-8">
                            <ScoreCircle score={results.coverageScore} />
                            <div className="flex-grow">
                                <h2 className="text-2xl font-bold text-slate-900 mb-2">Overall Coverage Score</h2>
                                <p className="text-slate-600">{results.summary}</p>
                            </div>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                                <h2 className="text-xl font-bold text-slate-900 mb-4">Covered Subtopics</h2>
                                <div className="space-y-3">
                                {results.coveredSubtopics.map(item => (
                                    <div key={item.subtopic} className="bg-green-50 p-3 rounded-md">
                                        <h4 className="font-semibold text-green-800">{item.subtopic}</h4>
                                        <p className="text-xs text-green-700 mt-1">{item.coverageDetail}</p>
                                    </div>
                                ))}
                                </div>
                            </div>

                             <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                                <h2 className="text-xl font-bold text-slate-900 mb-4">Missing Subtopics</h2>
                                <div className="space-y-3">
                                {results.missingSubtopics.length > 0 ? (
                                    results.missingSubtopics.map(item => (
                                        <div key={item.subtopic} className="bg-red-50 p-3 rounded-md">
                                            <h4 className="font-semibold text-red-800">{item.subtopic}</h4>
                                            <p className="text-xs text-red-700 mt-1">{item.reasoning}</p>
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-slate-500 text-sm">Excellent! No missing subtopics were found.</p>
                                )}
                                </div>
                            </div>
                        </div>

                        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                            <h2 className="text-xl font-bold text-slate-900 mb-4">Improvement Suggestions</h2>
                            <ul className="list-disc list-inside space-y-2 text-slate-700 text-sm">
                                {results.suggestions.map((sugg, i) => (
                                    <li key={i}>{sugg}</li>
                                ))}
                            </ul>
                        </div>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default TopicCoverageAnalyzer;
