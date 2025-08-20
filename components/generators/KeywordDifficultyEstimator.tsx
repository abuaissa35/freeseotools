import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { KeywordDifficultyResult } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const KEYWORD_DIFFICULTY_PROMPT = `
**ROLE AND GOAL:**
You are "SEOScore AI," an expert Keyword Difficulty analysis tool. Your goal is to provide a content-focused estimation of how difficult it would be to rank on the first page of Google for a given keyword. You do not have access to live backlink data, so your analysis must be based on logical inference about search intent, content requirements, and the likely authority of top-ranking pages.

**CONTEXT:**
Keyword difficulty is a measure of how much effort it will take to rank for a keyword. It depends on the competition's quality, the user's intent, and the authority required to be credible on the topic.

**TASK INSTRUCTIONS:**
1.  **Analyze the Keyword:** Deeply analyze the user's keyword to understand its underlying meaning and the different potential user intents.
2.  **Estimate Difficulty:** Based on your analysis, provide a 'difficultyScore' from 0 to 100.
3.  **Assign Difficulty Level:** Categorize the score into a 'difficultyLevel':
    *   0-20: Easy
    *   21-50: Medium
    *   51-80: Hard
    *   81-100: Very Hard
4.  **Provide a Detailed Analysis:** Break down your reasoning into three key areas:
    *   **intentComplexity:** How complex is the searcher's intent? Is it a simple question with a factual answer, or a complex research topic with multiple facets (e.g., "what is the capital of France" vs. "best retirement investment strategies"). Explain your reasoning.
    *   **contentDepth:** What level of content is likely required to satisfy the user? A short paragraph? A 5,000-word ultimate guide with videos and charts? Explain your reasoning.
    *   **authorityRequired:** How much authority and expertise does a site need to rank for this? Is it a topic where anyone can write a good article, or does it require E-A-T (Expertise, Authoritativeness, Trustworthiness), such as in medical or financial topics (YMYL - Your Money or Your Life)? Explain your reasoning.
5.  **Give Actionable Tips:** Provide 3 distinct, high-impact 'actionableTips' for a content creator trying to rank for this keyword. For each tip, provide the 'tip' itself and a brief 'reasoning'.

**INPUTS FROM USER:**
*   **Keyword:** [User's Keyword]

**OUTPUT FORMAT:**
You MUST provide your response as a single JSON object conforming to the specified schema.
`;

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Estimating Difficulty...</p>
    </div>
);

const ScoreGauge: React.FC<{ score: number, level: string }> = ({ score, level }) => {
    const getScoreStyle = (s: number) => {
        if (s <= 20) return { text: 'text-green-600', stroke: 'stroke-green-500', bg: 'bg-green-500' };
        if (s <= 50) return { text: 'text-yellow-600', stroke: 'stroke-yellow-500', bg: 'bg-yellow-500' };
        if (s <= 80) return { text: 'text-orange-600', stroke: 'stroke-orange-500', bg: 'bg-orange-500' };
        return { text: 'text-red-600', stroke: 'stroke-red-500', bg: 'bg-red-500' };
    };
    const style = getScoreStyle(score);
    const circumference = 2 * Math.PI * 80; // 2 * pi * radius
    const strokeDashoffset = circumference - (score / 100) * (circumference * 0.75); // 0.75 for 3/4 circle

    return (
        <div className="relative w-64 h-48 mx-auto">
            <svg className="w-full h-full" viewBox="0 0 200 150">
                <path
                    d="M 20 130 A 80 80 0 1 1 180 130"
                    className="text-slate-200"
                    strokeWidth="20"
                    stroke="currentColor"
                    fill="none"
                    strokeLinecap="round"
                />
                <path
                    d="M 20 130 A 80 80 0 1 1 180 130"
                    className={style.stroke}
                    strokeWidth="20"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    fill="none"
                    style={{ transition: 'stroke-dashoffset 1s ease-out' }}
                />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-end pb-2">
                <span className={`text-6xl font-extrabold ${style.text}`}>{score}</span>
                <span className={`text-lg font-bold px-3 py-1 rounded-full text-white ${style.bg}`}>{level}</span>
            </div>
        </div>
    );
};

const AnalysisCard: React.FC<{ title: string; content: string, icon: React.ReactNode }> = ({ title, content, icon }) => (
    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-lg h-full">
        <div className="flex items-center gap-3 mb-3">
            <div className="flex-shrink-0 bg-blue-100 text-blue-600 rounded-full p-2">
                {icon}
            </div>
            <h3 className="text-lg font-bold text-slate-900">{title}</h3>
        </div>
        <p className="text-slate-600 text-sm">{content}</p>
    </div>
);

// --- MAIN COMPONENT ---

interface KeywordDifficultyEstimatorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const KeywordDifficultyEstimator: React.FC<KeywordDifficultyEstimatorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [keyword, setKeyword] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<KeywordDifficultyResult | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!keyword.trim()) {
            setError('Keyword is a required field.');
            return;
        }

        if (!apiKey) {
            setError('API Key not found. Please set your Gemini API Key in the settings.');
            return;
        }

        setIsLoading(true);
        setError(null);
        setResults(null);

        const userInput = `**Keyword:** \`${keyword}\``;
        const fullPrompt = `${KEYWORD_DIFFICULTY_PROMPT}\n\n${userInput}`;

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
                            difficultyScore: { type: Type.INTEGER },
                            difficultyLevel: { type: Type.STRING, enum: ['Easy', 'Medium', 'Hard', 'Very Hard'] },
                            analysis: {
                                type: Type.OBJECT,
                                properties: {
                                    intentComplexity: { type: Type.STRING },
                                    contentDepth: { type: Type.STRING },
                                    authorityRequired: { type: Type.STRING },
                                },
                                required: ["intentComplexity", "contentDepth", "authorityRequired"]
                            },
                            actionableTips: {
                                type: Type.ARRAY,
                                items: {
                                    type: Type.OBJECT,
                                    properties: {
                                        tip: { type: Type.STRING },
                                        reasoning: { type: Type.STRING },
                                    },
                                    required: ["tip", "reasoning"]
                                }
                            }
                        },
                        required: ["difficultyScore", "difficultyLevel", "analysis", "actionableTips"]
                    },
                },
            });

            const difficultyResult = JSON.parse(response.text);
            setResults(difficultyResult);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to estimate difficulty. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !keyword.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Keyword Difficulty Estimator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Get a content-focused analysis of how hard it will be to rank for your target keyword.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div>
                        <label htmlFor="keyword" className={labelClasses}>Keyword {requiredSpan}</label>
                        <input type="text" id="keyword" name="keyword" value={keyword} onChange={(e) => setKeyword(e.target.value)} className={formFieldClasses} required placeholder="e.g., how to start a blog" />
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                        {isLoading ? (
                            <>
                                <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>
                                Estimating...
                            </>
                        ) : (
                            'Estimate Difficulty'
                        )}
                    </button>
                </form>
            </div>

            <div className="mt-12 max-w-4xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {results && (
                     <div className="space-y-8">
                        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                            <h2 className="text-2xl font-bold text-slate-900 text-center mb-4">Difficulty Score</h2>
                             <ScoreGauge score={results.difficultyScore} level={results.difficultyLevel} />
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <AnalysisCard 
                                title="Intent Complexity"
                                content={results.analysis.intentComplexity}
                                icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 9V9m0 4.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z" /></svg>}
                            />
                             <AnalysisCard 
                                title="Content Depth"
                                content={results.analysis.contentDepth}
                                icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16m-7 6h7" /></svg>}
                            />
                             <AnalysisCard 
                                title="Authority Required"
                                content={results.analysis.authorityRequired}
                                icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>}
                            />
                        </div>

                         <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                            <h2 className="text-xl font-bold text-slate-900 mb-4">Actionable Tips</h2>
                            <div className="space-y-4">
                            {results.actionableTips.map((item, index) => (
                                <div key={index} className="border-l-4 border-green-500 pl-3 bg-slate-50 p-3 rounded-r-md">
                                    <h4 className="font-semibold text-green-800">{item.tip}</h4>
                                    <p className="text-xs text-slate-500 mt-1">{item.reasoning}</p>
                                </div>
                            ))}
                            </div>
                        </div>

                    </div>
                )}

                {!isLoading && !results && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200 sticky top-24">
                        <h3 className="text-xl font-medium text-slate-700">Ready to size up the competition?</h3>
                        <p className="text-slate-500 mt-2">Enter a keyword above to get your content-based difficulty score.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default KeywordDifficultyEstimator;