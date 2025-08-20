import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { ContentVsKeywordMatcherResult, KeywordMatchAnalysis } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const CONTENT_VS_KEYWORD_PROMPT = `
**ROLE AND GOAL:**
You are "ContentAlign AI," an expert SEO Content Analyst. Your primary goal is to analyze a piece of text against a list of target keywords and provide a comprehensive alignment score and actionable feedback.

**CONTEXT & ANALYSIS METRICS:**
- **Keyword Density:** Calculate the percentage of times a keyword appears relative to the total word count. Ideal is ~1-2%.
- **Keyword Placement:** Identify where keywords are located (e.g., in headings, introduction, body text).
- **Semantic Relevance:** The overall content should be topically relevant to the keywords.
- **Overall Score:** A holistic score from 0-100 indicating how well the content is optimized for the given keywords.

**TASK INSTRUCTIONS:**
1.  **Analyze the Inputs:** Read the user's **Content to Analyze** and their list of **Target Keywords**.
2.  **Provide Overall Score & Summary:**
    -   Calculate an 'overallScore' from 0-100.
    -   Write a brief 'analysisSummary' explaining the score.
3.  **Analyze Each Keyword:**
    -   For each keyword in the user's list, create an object for the 'keywordAnalysis' array.
    -   Calculate its 'count' and 'density' (as a percentage number).
    -   Identify where the keyword appears in an array of strings called 'locations' (e.g., "In a heading (H2)", "In the first paragraph", "Throughout the body"). Be specific if possible.
4.  **Identify Gaps:**
    -   List any 'missingKeywords' from the target list that are not found in the content.
5.  **Provide Actionable Suggestions:**
    -   Generate a list of 3-5 specific 'improvementSuggestions' to better align the content with the keywords.

**INPUTS FROM USER:**
*   **Content to Analyze:** [User's text]
*   **Target Keywords (one per line):** [User's keywords]

**OUTPUT FORMAT:**
You MUST provide your response as a single JSON object that strictly conforms to the specified schema.
`;

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Analyzing Content...</p>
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

interface ContentVsKeywordMatcherProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const ContentVsKeywordMatcher: React.FC<ContentVsKeywordMatcherProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        content: '',
        keywords: '',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<ContentVsKeywordMatcherResult | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.content.trim() || !formData.keywords.trim()) {
            setError('Both Content and Keywords are required fields.');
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
          **Target Keywords (one per line):** \n${formData.keywords}
        `;
        const fullPrompt = `${CONTENT_VS_KEYWORD_PROMPT}\n\n${userInput}`;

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
                            analysisSummary: { type: Type.STRING },
                            keywordAnalysis: {
                                type: Type.ARRAY,
                                items: {
                                    type: Type.OBJECT,
                                    properties: {
                                        keyword: { type: Type.STRING },
                                        count: { type: Type.INTEGER },
                                        density: { type: Type.NUMBER },
                                        locations: { type: Type.ARRAY, items: { type: Type.STRING } },
                                    },
                                    required: ["keyword", "count", "density", "locations"]
                                }
                            },
                            missingKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
                            improvementSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
                        },
                        required: ["overallScore", "analysisSummary", "keywordAnalysis", "missingKeywords", "improvementSuggestions"]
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
    
    const isFormIncomplete = !formData.content.trim() || !formData.keywords.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400 font-mono text-sm";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    const getDensityColor = (density: number) => {
        if (density > 3 || density < 0.5) return 'text-red-600 bg-red-100';
        if (density > 2) return 'text-yellow-600 bg-yellow-100';
        return 'text-green-600 bg-green-100';
    };


    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Content vs Keyword Matcher</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Analyze your content's alignment with target keywords and get actionable SEO feedback.</p>
            </header>
            
            <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <label htmlFor="content" className={labelClasses}>Content to Analyze {requiredSpan}</label>
                        <textarea id="content" name="content" value={formData.content} onChange={e => setFormData(p => ({...p, content: e.target.value}))} className={formFieldClasses} required rows={15} placeholder="Paste your full article text here..."></textarea>
                    </div>
                     <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <label htmlFor="keywords" className={labelClasses}>Target Keywords (one per line) {requiredSpan}</label>
                        <textarea id="keywords" name="keywords" value={formData.keywords} onChange={e => setFormData(p => ({...p, keywords: e.target.value}))} className={formFieldClasses} required rows={15} placeholder="Your target keywords..."></textarea>
                    </div>
                </div>
                <div className="max-w-3xl mx-auto">
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                        {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Analyzing...' : 'Analyze Content'}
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
                        <p className="text-slate-500 mt-2">Enter your content and keywords above to get started.</p>
                    </div>
                )}

                {results && (
                    <div className="space-y-8">
                        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg flex flex-col md:flex-row items-center gap-8">
                            <ScoreCircle score={results.overallScore} />
                            <div className="flex-grow">
                                <h2 className="text-2xl font-bold text-slate-900 mb-2">Overall Alignment Score</h2>
                                <p className="text-slate-600">{results.analysisSummary}</p>
                            </div>
                        </div>

                        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                            <h2 className="text-xl font-bold text-slate-900 mb-4">Keyword Analysis</h2>
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm text-left">
                                    <thead className="text-xs text-slate-700 uppercase bg-slate-100">
                                        <tr>
                                            <th scope="col" className="px-4 py-3">Keyword</th>
                                            <th scope="col" className="px-4 py-3 text-center">Count</th>
                                            <th scope="col" className="px-4 py-3 text-center">Density</th>
                                            <th scope="col" className="px-4 py-3">Locations</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {results.keywordAnalysis.map(item => (
                                            <tr key={item.keyword} className="border-b">
                                                <th scope="row" className="px-4 py-3 font-semibold text-slate-900">{item.keyword}</th>
                                                <td className="px-4 py-3 text-center">{item.count}</td>
                                                <td className="px-4 py-3 text-center">
                                                    <span className={`font-bold px-2 py-0.5 rounded-full ${getDensityColor(item.density)}`}>
                                                        {item.density.toFixed(2)}%
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3 text-slate-600">{item.locations.join(', ')}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                             <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                                <h2 className="text-xl font-bold text-slate-900 mb-4">Missing Keywords</h2>
                                {results.missingKeywords.length > 0 ? (
                                    <div className="flex flex-wrap gap-2">
                                        {results.missingKeywords.map(kw => (
                                            <span key={kw} className="bg-red-100 text-red-800 font-medium px-2.5 py-1 text-sm rounded-md">{kw}</span>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-slate-500 text-sm">Great job! All target keywords were found in the content.</p>
                                )}
                            </div>
                             <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                                <h2 className="text-xl font-bold text-slate-900 mb-4">Improvement Suggestions</h2>
                                <ul className="list-disc list-inside space-y-2 text-slate-700 text-sm">
                                    {results.improvementSuggestions.map((sugg, i) => (
                                        <li key={i}>{sugg}</li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default ContentVsKeywordMatcher;