import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { ContentComparisonResult, CompetitorAnalysis } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const CONTENT_COMPETITOR_PROMPT = `
**ROLE AND GOAL:**
You are "CompetitorClash AI," an expert SEO and Content Analyst. Your goal is to perform a detailed, side-by-side comparison of two pieces of content competing for the same primary keyword. You will provide scores, identify content gaps, and offer actionable recommendations to help the user's content outperform the competitor's.

**CONTEXT & ANALYSIS METRICS:**
You will analyze both texts based on:
- **SEO Score (0-100):** How well is the content optimized for search engines? (Keyword usage, heading structure, topical depth).
- **Readability Score (0-100):** How clear and easy is the content to read?
- **Keyword Density (%):** The percentage of the primary keyword in the text.
- **Positive Points:** What the content does well (list 2-3 points).
- **Negative Points:** Areas for improvement (list 2-3 points).

**TASK INSTRUCTIONS:**
1.  **Analyze Both Texts:** Read the user's content and the competitor's content, keeping the primary keyword in mind.
2.  **Score and Analyze User's Content:** Provide a 'userAnalysis' object with all the metrics listed above.
3.  **Score and Analyze Competitor's Content:** Provide a 'competitorAnalysis' object with all the metrics listed above.
4.  **Identify Content Gaps:** Create a 'contentGapAnalysis' array of strings. List the key topics, subheadings, or arguments that the competitor's content covers but the user's content is missing.
5.  **Provide Actionable Recommendations:** Generate an 'actionableRecommendations' array of strings. These should be specific, actionable steps the user can take to improve their content and beat the competitor, based on the full analysis.

**INPUTS FROM USER:**
*   **Your Content:** [User's text]
*   **Competitor's Content:** [Competitor's text]
*   **Primary Keyword:** [User's keyword]

**OUTPUT FORMAT:**
You MUST provide your response as a single JSON object that strictly conforms to the specified schema.
`;

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Comparing Content...</p>
    </div>
);

const ScoreDisplay: React.FC<{ label: string; score: number; suffix?: string }> = ({ label, score, suffix = '' }) => {
    const getScoreColor = (s: number) => {
        if (s < 50) return 'text-red-600';
        if (s < 80) return 'text-yellow-600';
        return 'text-green-600';
    };
    return (
        <div className="text-center bg-slate-50 p-3 rounded-lg">
            <p className="text-sm font-semibold text-slate-600">{label}</p>
            <p className={`text-3xl font-bold ${getScoreColor(score)}`}>{score}{suffix}</p>
        </div>
    );
};

const AnalysisColumn: React.FC<{ title: string; analysis: CompetitorAnalysis }> = ({ title, analysis }) => (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg space-y-4">
        <h3 className="text-xl font-bold text-center text-slate-800">{title}</h3>
        <div className="grid grid-cols-3 gap-2">
            <ScoreDisplay label="SEO Score" score={analysis.seoScore} />
            <ScoreDisplay label="Readability" score={analysis.readabilityScore} />
            <ScoreDisplay label="Keyword Density" score={analysis.keywordDensity} suffix="%" />
        </div>
        <div>
            <h4 className="font-semibold text-green-700 mb-2">Positive Points:</h4>
            <ul className="list-disc list-inside text-sm text-slate-600 space-y-1">
                {analysis.positivePoints.map((point, i) => <li key={i}>{point}</li>)}
            </ul>
        </div>
         <div>
            <h4 className="font-semibold text-red-700 mb-2">Negative Points:</h4>
            <ul className="list-disc list-inside text-sm text-slate-600 space-y-1">
                {analysis.negativePoints.map((point, i) => <li key={i}>{point}</li>)}
            </ul>
        </div>
    </div>
);


// --- MAIN COMPONENT ---

interface ContentCompetitorComparisonProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const ContentCompetitorComparison: React.FC<ContentCompetitorComparisonProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        userContent: '',
        competitorContent: '',
        keyword: '',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<ContentComparisonResult | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.userContent.trim() || !formData.competitorContent.trim() || !formData.keyword.trim()) {
            setError('All fields are required.');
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
          **Your Content:** \`${formData.userContent}\`
          **Competitor's Content:** \`${formData.competitorContent}\`
          **Primary Keyword:** \`${formData.keyword}\`
        `;
        const fullPrompt = `${CONTENT_COMPETITOR_PROMPT}\n\n${userInput}`;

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
                           userAnalysis: {
                             type: Type.OBJECT,
                             properties: {
                                seoScore: { type: Type.INTEGER },
                                readabilityScore: { type: Type.INTEGER },
                                keywordDensity: { type: Type.NUMBER },
                                positivePoints: { type: Type.ARRAY, items: { type: Type.STRING } },
                                negativePoints: { type: Type.ARRAY, items: { type: Type.STRING } },
                             }
                           },
                           competitorAnalysis: {
                             type: Type.OBJECT,
                             properties: {
                                seoScore: { type: Type.INTEGER },
                                readabilityScore: { type: Type.INTEGER },
                                keywordDensity: { type: Type.NUMBER },
                                positivePoints: { type: Type.ARRAY, items: { type: Type.STRING } },
                                negativePoints: { type: Type.ARRAY, items: { type: Type.STRING } },
                             }
                           },
                           contentGapAnalysis: { type: Type.ARRAY, items: { type: Type.STRING } },
                           actionableRecommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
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
    
    const isFormIncomplete = !formData.userContent.trim() || !formData.competitorContent.trim() || !formData.keyword.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400 font-mono text-sm";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Content Competitor Comparison</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Analyze your content side-by-side with a competitor to find actionable insights and outrank them.</p>
            </header>
            
            <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <label htmlFor="userContent" className={labelClasses}>Your Content {requiredSpan}</label>
                        <textarea id="userContent" name="userContent" value={formData.userContent} onChange={e => setFormData(p => ({...p, userContent: e.target.value}))} className={formFieldClasses} required rows={15} placeholder="Paste your full article text here..."></textarea>
                    </div>
                     <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <label htmlFor="competitorContent" className={labelClasses}>Competitor's Content {requiredSpan}</label>
                        <textarea id="competitorContent" name="competitorContent" value={formData.competitorContent} onChange={e => setFormData(p => ({...p, competitorContent: e.target.value}))} className={formFieldClasses} required rows={15} placeholder="Paste your competitor's full article text here..."></textarea>
                    </div>
                </div>
                 <div className="max-w-xl mx-auto bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                    <label htmlFor="keyword" className={labelClasses}>Primary Keyword {requiredSpan}</label>
                    <input type="text" id="keyword" name="keyword" value={formData.keyword} onChange={e => setFormData(p => ({...p, keyword: e.target.value}))} className={formFieldClasses} required placeholder="e.g., how to make sourdough bread" />
                </div>
                <div className="max-w-3xl mx-auto">
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                        {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Analyzing...' : 'Compare Content'}
                    </button>
                </div>
            </form>

            <div className="mt-12 max-w-7xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {apiKey && !isLoading && !results && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Ready to size up the competition?</h3>
                        <p className="text-slate-500 mt-2">Enter your content, a competitor's, and your target keyword to get started.</p>
                    </div>
                )}

                {results && (
                    <div className="space-y-8">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                            <AnalysisColumn title="Your Content Analysis" analysis={results.userAnalysis} />
                            <AnalysisColumn title="Competitor's Analysis" analysis={results.competitorAnalysis} />
                        </div>

                         <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                            <h2 className="text-xl font-bold text-slate-900 mb-4">Content Gap Analysis</h2>
                            <p className="text-sm text-slate-500 mb-3">Topics your competitor covers that you should consider adding:</p>
                            <div className="flex flex-wrap gap-2">
                                {results.contentGapAnalysis.map((gap, i) => (
                                    <span key={i} className="bg-red-100 text-red-800 font-medium px-2.5 py-1 text-sm rounded-md">{gap}</span>
                                ))}
                            </div>
                        </div>

                        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                            <h2 className="text-xl font-bold text-slate-900 mb-4">Actionable Recommendations</h2>
                            <ul className="list-disc list-inside space-y-2 text-slate-700 text-sm">
                                {results.actionableRecommendations.map((sugg, i) => (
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

export default ContentCompetitorComparison;