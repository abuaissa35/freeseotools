import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { SerpContentAnalysisResult } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const SERP_ANALYZER_PROMPT = `
**ROLE AND GOAL:**
You are "SERP-Strategist AI," an expert SEO analyst. Your task is to simulate an analysis of the top 10 search results for a given keyword and generate a comprehensive content blueprint. You do not have live internet access; your analysis is based on your vast training data of what typically ranks for different types of queries.

**CONTEXT & ANALYSIS METRICS:**
- **Analysis Summary:** A high-level overview of the competitive landscape. What kind of content is ranking (e.g., listicles, guides, product pages)? What is the general user intent?
- **Metrics:**
    -   'averageWordCount': The typical word count needed to be comprehensive.
    -   'averageReadabilityScore': The general reading level (0-100, higher is easier).
    -   'commonKeywords': A list of LSI and related keywords frequently found in top-ranking content.
    -   'commonQuestions': A list of "People Also Ask" style questions that top content answers.
    -   'contentStructureAnalysis': A description of the typical structure (e.g., "Starts with a definition, followed by a numbered list...").
- **Strategic Recommendations:** Actionable advice for creating a piece of content that can compete and rank.

**TASK INSTRUCTIONS:**
1.  **Analyze the Keyword:** Infer the primary search intent (informational, commercial, etc.) and the typical user persona for the provided keyword.
2.  **Simulate SERP Analysis:** Based on your knowledge, imagine what the top 10 results look like for this keyword.
3.  **Generate a Content Blueprint:** Fill out all the fields in the specified JSON schema based on your simulated analysis.
4.  **Provide Actionable Recommendations:** The 'strategicRecommendations' should be the most valuable part, offering specific advice on how to create a superior piece of content.

**INPUTS FROM USER:**
*   **Target Keyword:** [User's Keyword]

**OUTPUT FORMAT:**
You MUST provide your response as a single JSON object that strictly conforms to the specified schema.
`;

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Analyzing SERP...</p>
    </div>
);

// --- MAIN COMPONENT ---

interface SerpContentAnalyzerProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const SerpContentAnalyzer: React.FC<SerpContentAnalyzerProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [keyword, setKeyword] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<SerpContentAnalysisResult | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!keyword.trim()) {
            setError('Target Keyword is a required field.');
            return;
        }

        if (!apiKey) {
            setError('API Key not found. Please set your Gemini API Key in the settings.');
            return;
        }

        setIsLoading(true);
        setError(null);
        setResults(null);

        const userInput = `**Target Keyword:** \`${keyword}\``;
        const fullPrompt = `${SERP_ANALYZER_PROMPT}\n\n${userInput}`;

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
                            analysisSummary: { type: Type.STRING },
                            metrics: {
                                type: Type.OBJECT,
                                properties: {
                                    averageWordCount: { type: Type.INTEGER },
                                    averageReadabilityScore: { type: Type.INTEGER },
                                    commonKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
                                    commonQuestions: { type: Type.ARRAY, items: { type: Type.STRING } },
                                    contentStructureAnalysis: { type: Type.STRING },
                                }
                            },
                            strategicRecommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
                        },
                        required: ["analysisSummary", "metrics", "strategicRecommendations"]
                    },
                },
            });

            const analysisResult = JSON.parse(response.text);
            setResults(analysisResult);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to analyze SERP. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !keyword.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">SERP Content Analyzer</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Analyze the top 10 search results to create a data-driven content blueprint that can rank.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div>
                        <label htmlFor="keyword" className={labelClasses}>Target Keyword {requiredSpan}</label>
                        <input type="text" id="keyword" name="keyword" value={keyword} onChange={e => setKeyword(e.target.value)} className={formFieldClasses} required placeholder="e.g., how to start a podcast" />
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                        {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Analyzing...' : 'Analyze SERP'}
                    </button>
                </form>
            </div>

            <div className="mt-12 max-w-5xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {apiKey && !isLoading && !results && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Ready to create content that ranks?</h3>
                        <p className="text-slate-500 mt-2">Enter your target keyword above to get a competitive analysis.</p>
                    </div>
                )}

                {results && (
                    <div className="space-y-8">
                        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                            <h2 className="text-2xl font-bold text-slate-900 mb-2">Analysis Summary</h2>
                            <p className="text-slate-600">{results.analysisSummary}</p>
                        </div>
                        
                        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                             <h2 className="text-2xl font-bold text-slate-900 mb-4 text-center">Content Metrics Blueprint</h2>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                                <div className="bg-slate-50 p-3 rounded-lg">
                                    <p className="text-sm font-semibold text-slate-600">Avg. Word Count</p>
                                    <p className="text-3xl font-bold text-blue-600">{results.metrics.averageWordCount}</p>
                                </div>
                                <div className="bg-slate-50 p-3 rounded-lg">
                                    <p className="text-sm font-semibold text-slate-600">Readability Score</p>
                                    <p className="text-3xl font-bold text-green-600">{results.metrics.averageReadabilityScore}/100</p>
                                </div>
                                <div className="bg-slate-50 p-3 rounded-lg col-span-2">
                                    <p className="text-sm font-semibold text-slate-600">Typical Structure</p>
                                    <p className="text-md font-bold text-slate-800 mt-2">{results.metrics.contentStructureAnalysis}</p>
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                                <h3 className="text-xl font-bold text-slate-900 mb-4">Common Keywords</h3>
                                <div className="flex flex-wrap gap-2">
                                {results.metrics.commonKeywords.map(kw => (
                                    <span key={kw} className="text-sm bg-indigo-100 text-indigo-800 font-medium px-2.5 py-1 rounded-md">{kw}</span>
                                ))}
                                </div>
                            </div>
                            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                                <h3 className="text-xl font-bold text-slate-900 mb-4">Common Questions</h3>
                                <ul className="list-disc list-inside space-y-2 text-slate-700 text-sm">
                                {results.metrics.commonQuestions.map((q, i) => <li key={i}>{q}</li>)}
                                </ul>
                            </div>
                        </div>

                        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                            <h2 className="text-xl font-bold text-slate-900 mb-4">Strategic Recommendations</h2>
                            <ul className="list-decimal list-inside space-y-3 text-slate-700">
                                {results.strategicRecommendations.map((sugg, i) => (
                                    <li key={i} className="pl-2">{sugg}</li>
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

export default SerpContentAnalyzer;
