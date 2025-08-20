
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { ContentQualityResult } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const CONTENT_QUALITY_PROMPT = `
**ROLE AND GOAL:**
You are "QualityScore AI," an expert SEO Content Auditor. Your primary goal is to analyze a piece of text and provide a comprehensive quality score based on key metrics like E-A-T (Expertise, Authoritativeness, Trustworthiness), Readability, and Engagement potential. Your feedback must be actionable and help the user improve their content.

**CONTEXT & SCORING METRICS:**
- **E-A-T (40%):** How well does the content demonstrate expertise, authority, and trust? Look for specific examples, data, clear explanations, and a confident tone. Penalize vague claims.
- **Readability (30%):** How easy is the content to read and understand? Look for short sentences, clear paragraphs, and simple language.
- **Engagement (30%):** How likely is the content to hold a reader's attention? Look for a strong hook, storytelling, questions, and a compelling voice.

**TASK INSTRUCTIONS:**
1.  **Analyze the Content:** Read the user's **Article Text** with their **Primary Keyword** in mind.
2.  **Calculate Scores:**
    -   Provide an 'overallScore' (0-100).
    -   Provide a score (0-100) for each component: 'eatScore', 'readabilityScore', and 'engagementScore'.
3.  **Identify Strengths:** List 2-3 specific 'strengths' of the content.
4.  **Provide Actionable Suggestions:** List 3-5 specific, actionable 'suggestions' for improvement.

**INPUTS FROM USER:**
*   **Article Text:** [User's article content]
*   **Primary Keyword:** [User's primary keyword]

**OUTPUT FORMAT:**
You MUST provide your response as a single JSON object conforming to the specified schema.
`;

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Scoring Content...</p>
    </div>
);

const ScoreGauge: React.FC<{ score: number, label: string }> = ({ score, label }) => {
    const getScoreStyle = (s: number) => {
        if (s < 50) return { text: 'text-red-600', stroke: 'stroke-red-500', bg: 'bg-red-500' };
        if (s < 80) return { text: 'text-yellow-600', stroke: 'stroke-yellow-500', bg: 'bg-yellow-500' };
        return { text: 'text-green-600', stroke: 'stroke-green-500', bg: 'bg-green-500' };
    };
    const style = getScoreStyle(score);
    const circumference = 2 * Math.PI * 40;
    const strokeDashoffset = circumference - (score / 100) * circumference;

    return (
        <div className="flex flex-col items-center gap-2">
            <div className="relative w-24 h-24">
                <svg className="w-full h-full" viewBox="0 0 100 100">
                    <circle className="text-slate-200" strokeWidth="10" stroke="currentColor" fill="transparent" r="40" cx="50" cy="50" />
                    <circle
                        className={style.stroke}
                        strokeWidth="10"
                        strokeDasharray={circumference}
                        strokeDashoffset={strokeDashoffset}
                        strokeLinecap="round"
                        fill="transparent"
                        r="40"
                        cx="50"
                        cy="50"
                        transform="rotate(-90 50 50)"
                        style={{ transition: 'stroke-dashoffset 1s ease-out' }}
                    />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                    <span className={`text-3xl font-bold ${style.text}`}>{score}</span>
                </div>
            </div>
            <p className="font-semibold text-slate-700 text-center">{label}</p>
        </div>
    );
};


// --- MAIN COMPONENT ---

interface ContentQualityScorerProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const ContentQualityScorer: React.FC<ContentQualityScorerProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        text: '',
        keyword: '',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<ContentQualityResult | null>(null);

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
          *   **Primary Keyword:** \`${formData.keyword || 'Not provided'}\`
        `;
        const fullPrompt = `${CONTENT_QUALITY_PROMPT}\n\n${userInput}`;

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
                            scoreBreakdown: {
                                type: Type.OBJECT,
                                properties: {
                                    eatScore: { type: Type.INTEGER },
                                    readabilityScore: { type: Type.INTEGER },
                                    engagementScore: { type: Type.INTEGER },
                                }
                            },
                            strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
                            suggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
                        },
                        required: ["overallScore", "scoreBreakdown", "strengths", "suggestions"]
                    },
                },
            });

            const qualityResult = JSON.parse(response.text);
            setResults(qualityResult);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to score content. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.text.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Content Quality Scorer</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Get an objective score for your content based on E-A-T, readability, and engagement.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div>
                    <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 rounded-xl border border-slate-200 shadow-lg sticky top-24">
                        <div>
                            <label htmlFor="text" className={labelClasses}>Article Text {requiredSpan}</label>
                            <textarea id="text" name="text" value={formData.text} onChange={e => setFormData(p => ({...p, text: e.target.value}))} className={formFieldClasses} required rows={15} placeholder="Paste your full article text here..."></textarea>
                        </div>
                         <div>
                            <label htmlFor="keyword" className={labelClasses}>Primary Keyword (Optional)</label>
                            <input type="text" id="keyword" name="keyword" value={formData.keyword} onChange={e => setFormData(p => ({...p, keyword: e.target.value}))} className={formFieldClasses} placeholder="e.g., content marketing" />
                        </div>
                        <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                             {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                            {isLoading ? 'Scoring...' : 'Score My Content'}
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
                            <h3 className="text-xl font-medium text-slate-700">Ready for your quality score?</h3>
                            <p className="text-slate-500 mt-2">Enter your content on the left to get a detailed analysis.</p>
                        </div>
                    )}

                    {results && (
                        <div className="space-y-6">
                            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                                <h2 className="text-xl font-bold text-slate-900 mb-4 text-center">Overall Quality Score</h2>
                                 <div className="flex justify-center">
                                     <ScoreGauge score={results.overallScore} label="Overall" />
                                 </div>
                                <div className="mt-6 grid grid-cols-3 gap-4">
                                    <ScoreGauge score={results.scoreBreakdown.eatScore} label="E-A-T" />
                                    <ScoreGauge score={results.scoreBreakdown.readabilityScore} label="Readability" />
                                    <ScoreGauge score={results.scoreBreakdown.engagementScore} label="Engagement" />
                                </div>
                            </div>

                             <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                                <h2 className="text-xl font-bold text-slate-900 mb-4">Analysis & Suggestions</h2>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="bg-green-50 p-4 rounded-lg">
                                        <h3 className="font-bold text-green-800 mb-2">Strengths</h3>
                                        <ul className="list-disc list-inside text-green-700 text-sm space-y-1">
                                            {results.strengths.map((s, i) => <li key={i}>{s}</li>)}
                                        </ul>
                                    </div>
                                    <div className="bg-yellow-50 p-4 rounded-lg">
                                        <h3 className="font-bold text-yellow-800 mb-2">Suggestions for Improvement</h3>
                                        <ul className="list-disc list-inside text-yellow-700 text-sm space-y-1">
                                             {results.suggestions.map((imp, i) => <li key={i}>{imp}</li>)}
                                        </ul>
                                    </div>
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

export default ContentQualityScorer;