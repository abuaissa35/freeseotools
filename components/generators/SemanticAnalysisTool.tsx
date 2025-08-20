import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { SemanticAnalysisResult } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const SEMANTIC_ANALYSIS_PROMPT = `
**ROLE AND GOAL:**
You are "Semantica AI," an expert SEO and Natural Language Processing (NLP) analyst. Your goal is to conduct a deep semantic analysis of a given text to evaluate its topical relevance, entity composition, and overall sentiment, providing actionable insights for content optimization.

**CONTEXT & ANALYSIS METRICS:**
-   **Relevance Score (0-100):** A holistic score of how focused and topically relevant the content is.
-   **Topic Modeling:** Identification of the main sub-topics and their related keywords within the text.
-   **Entity Recognition:** Extraction of named entities (people, places, organizations) to understand the key subjects.
-   **Sentiment Analysis:** Determination of the overall emotional tone of the content.

**TASK INSTRUCTIONS:**
1.  **Analyze the Content:** Thoroughly read and understand the user's provided text.
2.  **Calculate Relevance Score:** Provide an overall 'relevanceScore' from 0 to 100.
3.  **Summarize Findings:** Write a brief, high-level 'summary' of the content's semantic profile.
4.  **Perform Topic Modeling:**
    -   Identify 3-5 main 'topic' clusters within the text.
    -   For each topic, provide a list of 5-7 associated 'keywords'.
    -   Assign a 'relevance' score (0.0 to 1.0) for each topic's importance to the overall text.
5.  **Perform Entity Recognition:**
    -   Identify key named entities.
    -   For each, provide the 'entity' name, its 'type' (e.g., "Person", "Organization", "Location", "Concept"), and its 'count'.
6.  **Perform Sentiment Analysis:**
    -   Provide a sentiment 'score' from -1.0 (very negative) to 1.0 (very positive).
    -   Provide the 'magnitude' of the emotion (0 to infinity).
    -   Provide a final 'classification' ('Positive', 'Neutral', 'Negative', 'Mixed').
7.  **Provide Actionable Suggestions:** Generate an array of 3-5 specific 'optimizationSuggestions' to improve the content's semantic relevance and SEO.

**INPUTS FROM USER:**
*   **Content to Analyze:** [User's text]

**OUTPUT FORMAT:**
You MUST provide your response as a single JSON object that strictly conforms to the specified schema.
`;

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Analyzing Semantics...</p>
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

const getSentimentStyle = (classification: string) => {
    switch (classification) {
        case 'Positive': return 'text-green-600 bg-green-100';
        case 'Negative': return 'text-red-600 bg-red-100';
        case 'Mixed': return 'text-yellow-600 bg-yellow-100';
        default: return 'text-slate-600 bg-slate-100';
    }
};

// --- MAIN COMPONENT ---

interface SemanticAnalysisToolProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const SemanticAnalysisTool: React.FC<SemanticAnalysisToolProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [content, setContent] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<SemanticAnalysisResult | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!content.trim()) {
            setError('Content to analyze is a required field.');
            return;
        }

        if (!apiKey) {
            setError('API Key not found. Please set your Gemini API Key in the settings.');
            return;
        }

        setIsLoading(true);
        setError(null);
        setResults(null);

        const userInput = `**Content to Analyze:** \`${content}\``;
        const fullPrompt = `${SEMANTIC_ANALYSIS_PROMPT}\n\n${userInput}`;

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
                            relevanceScore: { type: Type.INTEGER },
                            summary: { type: Type.STRING },
                            topicModeling: {
                                type: Type.ARRAY,
                                items: {
                                    type: Type.OBJECT,
                                    properties: {
                                        topic: { type: Type.STRING },
                                        keywords: { type: Type.ARRAY, items: { type: Type.STRING } },
                                        relevance: { type: Type.NUMBER },
                                    }
                                }
                            },
                            entityRecognition: {
                                type: Type.ARRAY,
                                items: {
                                    type: Type.OBJECT,
                                    properties: {
                                        entity: { type: Type.STRING },
                                        type: { type: Type.STRING },
                                        count: { type: Type.INTEGER },
                                    }
                                }
                            },
                            sentimentAnalysis: {
                                type: Type.OBJECT,
                                properties: {
                                    score: { type: Type.NUMBER },
                                    magnitude: { type: Type.NUMBER },
                                    classification: { type: Type.STRING },
                                }
                            },
                            optimizationSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
                        }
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
    
    const isFormIncomplete = !content.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400 font-mono text-sm";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Semantic Analysis Tool</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Analyze your content for topical relevance, key entities, and sentiment to improve its SEO performance.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-1">
                    <form onSubmit={handleSubmit} className="sticky top-24 space-y-6 bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <div>
                            <label htmlFor="content" className={labelClasses}>Content to Analyze {requiredSpan}</label>
                            <textarea id="content" name="content" value={content} onChange={e => setContent(e.target.value)} className={formFieldClasses} required rows={15} placeholder="Paste your full article text here..."></textarea>
                        </div>
                        <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                            {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                            {isLoading ? 'Analyzing...' : 'Analyze Semantics'}
                        </button>
                    </form>
                </div>

                <div className="lg:col-span-2">
                    {isLoading && <Loader />}
                    {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                    
                    {!isLoading && !results && !error && (
                        <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200 sticky top-24">
                            <h3 className="text-xl font-medium text-slate-700">Ready for a deep-dive analysis?</h3>
                            <p className="text-slate-500 mt-2">Enter your content on the left to get started.</p>
                        </div>
                    )}

                    {results && (
                        <div className="space-y-6">
                            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg flex flex-col md:flex-row items-center gap-8">
                                <ScoreCircle score={results.relevanceScore} />
                                <div className="flex-grow text-center md:text-left">
                                    <h2 className="text-2xl font-bold text-slate-900 mb-2">Topical Relevance Score</h2>
                                    <p className="text-slate-600">{results.summary}</p>
                                </div>
                            </div>

                            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                                <h2 className="text-xl font-bold text-slate-900 mb-4">Topic Modeling</h2>
                                <div className="space-y-4">
                                    {results.topicModeling.map((item, index) => (
                                        <div key={index} className="bg-slate-50 p-3 rounded-md">
                                            <h4 className="font-semibold text-slate-800">{item.topic} <span className="text-xs font-normal text-slate-500">(Relevance: {(item.relevance * 100).toFixed(0)}%)</span></h4>
                                            <div className="flex flex-wrap gap-1.5 mt-2">
                                                {item.keywords.map(kw => <span key={kw} className="text-xs bg-slate-200 text-slate-700 px-2 py-0.5 rounded-full">{kw}</span>)}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                                    <h2 className="text-xl font-bold text-slate-900 mb-4">Entity Recognition</h2>
                                    <div className="space-y-2">
                                    {results.entityRecognition.map(item => (
                                        <div key={item.entity} className="flex justify-between items-center text-sm">
                                            <span className="font-semibold text-slate-800">{item.entity}</span>
                                            <span className="font-medium bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded-full">{item.type} (x{item.count})</span>
                                        </div>
                                    ))}
                                    </div>
                                </div>
                                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                                    <h2 className="text-xl font-bold text-slate-900 mb-4">Sentiment Analysis</h2>
                                     <div className="text-center p-4 rounded-lg bg-slate-50">
                                         <p className={`text-3xl font-bold px-4 py-2 rounded-full inline-block ${getSentimentStyle(results.sentimentAnalysis.classification)}`}>{results.sentimentAnalysis.classification}</p>
                                         <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
                                             <p><strong>Score:</strong> {results.sentimentAnalysis.score.toFixed(2)}</p>
                                             <p><strong>Magnitude:</strong> {results.sentimentAnalysis.magnitude.toFixed(2)}</p>
                                         </div>
                                     </div>
                                </div>
                            </div>
                            
                            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                                <h2 className="text-xl font-bold text-slate-900 mb-4">Optimization Suggestions</h2>
                                <ul className="list-disc list-inside space-y-2 text-slate-700 text-sm">
                                    {results.optimizationSuggestions.map((sugg, i) => <li key={i}>{sugg}</li>)}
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

export default SemanticAnalysisTool;