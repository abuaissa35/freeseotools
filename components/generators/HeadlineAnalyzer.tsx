
import React, { useState, useEffect, useMemo } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { HeadlineAnalysisResult, ScoreMetric } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';

const HEADLINE_ANALYZER_PROMPT = `
You are an expert Headline Analyzer, combining the skills of a seasoned SEO professional and a master copywriter. Your task is to analyze a given headline and provide a comprehensive evaluation of its effectiveness for both search engines and human engagement.

**ANALYSIS FRAMEWORK:**
Your entire analysis MUST be structured according to the JSON schema provided.

**SCORING LOGIC:**
Calculate an 'overallScore' (0-100) based on a weighted average of two main components:
1.  **SEO Score (40% of total):** How well is the headline optimized for search engines?
2.  **Engagement Score (60% of total):** How compelling and clickable is the headline for a human audience?

**DETAILED BREAKDOWN:**

---
### 1. SEO SCORE (40%)
---
-   **Keyword Analysis (Max 15 points):**
    -   Analyze if likely keywords are present and where they are placed.
    -   **Feedback:** Comment on the keyword strategy.
-   **Length Optimization (Max 10 points):**
    -   Optimal for SERP: 50-60 characters. Score highest here.
    -   Score lower for lengths between 40-70.
    -   Penalize for lengths <30 or >70.
    -   **Feedback:** Comment on the headline length and its suitability for Google.
-   **Search Intent Matching (Max 15 points):**
    -   Identify the likely search intent (Informational, Commercial, Navigational, Transactional).
    -   Analyze if the headline's language matches this intent.
    -   **Feedback:** State the detected intent and how well the headline serves it.

---
### 2. ENGAGEMENT SCORE (60%)
---
-   **Emotional Impact (Max 20 points):**
    -   Detect emotional words (positive, negative, fear, joy) and power words (e.g., "Secret", "Proven", "Instantly").
    -   Analyze the overall sentiment.
    -   **Feedback:** Comment on the emotional tone and use of persuasive language.
-   **Readability & Clarity (Max 15 points):**
    -   Assess how clear and easy to understand the headline is.
    -   Check for jargon or overly complex phrasing.
    -   **Feedback:** Give a verdict on clarity.
-   **Click-Worthiness Factors (Max 25 points):**
    -   **Numbers:** Score highly for specific numbers (e.g., "7 Ways").
    -   **Questions:** Score for using a question format.
    -   **Benefit:** Analyze if it promises a clear benefit to the reader.
    -   **Curiosity:** Does it create a curiosity gap?
    -   **Feedback:** Summarize which click-worthy elements are present or missing.

---
### 3. ACTIONABLE RECOMMENDATIONS
---
-   Provide a list of 2-4 specific, high-impact recommendations to improve the headline. Each should be a clear instruction.
-   Provide a short 'reasoning' for each suggestion.

---
### 4. ALTERNATIVE SUGGESTIONS
---
-   Generate 3-5 alternative headline variations based on your analysis.
-   Provide a short 'reasoning' for why each alternative might be more effective.

**FINAL INSTRUCTION:**
Analyze the following headline based *exclusively* on the rules above and return your full analysis in the specified JSON format.
`;

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 dark:border-blue-400"></div>
        <p className="ml-4 text-slate-600 dark:text-slate-400">Analyzing Headline...</p>
    </div>
);

const ScoreCircle: React.FC<{ score: number, size?: 'large' | 'small' }> = ({ score, size = 'large' }) => {
    const getScoreColor = (s: number) => {
        if (s < 60) return { text: 'text-red-500', stroke: 'stroke-red-500' };
        if (s < 80) return { text: 'text-yellow-500', stroke: 'stroke-yellow-500' };
        return { text: 'text-green-500', stroke: 'stroke-green-500' };
    };

    const colors = getScoreColor(score);
    const radius = size === 'large' ? 56 : 28;
    const strokeWidth = size === 'large' ? 10 : 5;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (score / 100) * circumference;

    return (
        <div className={`relative ${size === 'large' ? 'h-40 w-40' : 'h-20 w-20'} flex-shrink-0 flex items-center justify-center`}>
            <svg className="absolute w-full h-full" viewBox="0 0 120 120">
                <circle className="text-slate-200 dark:text-slate-600" strokeWidth={strokeWidth} stroke="currentColor" fill="transparent" r={radius} cx="60" cy="60" />
                <circle
                    className={`${colors.stroke} transition-all duration-1000 ease-out`}
                    strokeWidth={strokeWidth}
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="transparent"
                    r={radius}
                    cx="60"
                    cy="60"
                    transform="rotate(-90 60 60)"
                />
            </svg>
            <span className={`font-bold ${colors.text} ${size === 'large' ? 'text-5xl' : 'text-2xl'}`}>{score}</span>
        </div>
    );
};

const ProgressBar: React.FC<{ score: number, maxScore: number, label: string }> = ({ score, maxScore, label }) => {
    const percentage = maxScore > 0 ? (score / maxScore) * 100 : 0;
    const getBarColor = (p: number) => {
        if (p < 50) return 'bg-red-400';
        if (p < 80) return 'bg-yellow-400';
        return 'bg-green-400';
    };

    return (
        <div>
            <div className="flex justify-between items-end mb-1">
                <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{label}</span>
                <span className="text-sm font-bold text-slate-800 dark:text-slate-100">{score} / {maxScore}</span>
            </div>
            <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2.5">
                <div className={`${getBarColor(percentage)} h-2.5 rounded-full transition-all duration-500`} style={{ width: `${percentage}%` }}></div>
            </div>
        </div>
    );
};

const AnalysisSection: React.FC<{ title: string; metric: ScoreMetric; }> = ({ title, metric }) => (
    <div className="bg-white dark:bg-slate-800 p-4 rounded-lg border border-slate-200 dark:border-slate-700 shadow-sm">
        <ProgressBar label={title} score={metric.score} maxScore={metric.maxScore} />
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{metric.feedback}</p>
    </div>
);

const FaqAccordion: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => {
    const [isOpen, setIsOpen] = useState(false);
    return (
        <div className="border-b border-slate-200 dark:border-slate-700 last:border-b-0">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full text-left py-4 flex justify-between items-center text-slate-800 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 focus:outline-none"
            >
                <span className="font-medium">{title}</span>
                <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
            </button>
            {isOpen && <div className="pb-4 text-slate-600 dark:text-slate-400 space-y-2">{children}</div>}
        </div>
    );
};

// --- MAIN COMPONENT ---

interface HeadlineAnalyzerProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const HeadlineAnalyzer: React.FC<HeadlineAnalyzerProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const [headline, setHeadline] = useState('');
    const [debouncedHeadline, setDebouncedHeadline] = useState('');
    const [analysis, setAnalysis] = useState<HeadlineAnalysisResult | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Debounce user input
    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedHeadline(headline);
        }, 800);

        return () => {
            clearTimeout(handler);
        };
    }, [headline]);

    // Trigger analysis on debounced headline change
    useEffect(() => {
        if (debouncedHeadline.trim().length < 5) {
            setAnalysis(null);
            setError(null);
            return;
        }
        performAnalysis(debouncedHeadline);
    }, [debouncedHeadline]);

    const performAnalysis = async (text: string) => {
        setIsLoading(true);
        setError(null);
        setAnalysis(null);

        const fullPrompt = `${HEADLINE_ANALYZER_PROMPT}\n\n**Headline to Analyze:** "${text}"`;

        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
            const response = await ai.models.generateContent({
                model: "gemini-2.5-flash",
                contents: fullPrompt,
                config: {
                    responseMimeType: "application/json",
                    responseSchema: {
                        type: Type.OBJECT,
                        properties: {
                            overallScore: { type: Type.INTEGER },
                            seoScore: {
                                type: Type.OBJECT,
                                properties: {
                                    total: { type: Type.INTEGER },
                                    breakdown: {
                                        type: Type.OBJECT,
                                        properties: {
                                            keywordAnalysis: { type: Type.OBJECT, properties: { score: { type: Type.INTEGER }, maxScore: { type: Type.INTEGER }, feedback: { type: Type.STRING } } },
                                            lengthOptimization: { type: Type.OBJECT, properties: { score: { type: Type.INTEGER }, maxScore: { type: Type.INTEGER }, feedback: { type: Type.STRING } } },
                                            searchIntent: { type: Type.OBJECT, properties: { score: { type: Type.INTEGER }, maxScore: { type: Type.INTEGER }, feedback: { type: Type.STRING } } },
                                        }
                                    }
                                }
                            },
                            engagementScore: {
                                type: Type.OBJECT,
                                properties: {
                                    total: { type: Type.INTEGER },
                                    breakdown: {
                                        type: Type.OBJECT,
                                        properties: {
                                            emotionalImpact: { type: Type.OBJECT, properties: { score: { type: Type.INTEGER }, maxScore: { type: Type.INTEGER }, feedback: { type: Type.STRING } } },
                                            readabilityClarity: { type: Type.OBJECT, properties: { score: { type: Type.INTEGER }, maxScore: { type: Type.INTEGER }, feedback: { type: Type.STRING } } },
                                            clickWorthiness: { type: Type.OBJECT, properties: { score: { type: Type.INTEGER }, maxScore: { type: Type.INTEGER }, feedback: { type: Type.STRING } } },
                                        }
                                    }
                                }
                            },
                            recommendations: {
                                type: Type.ARRAY,
                                items: { type: Type.OBJECT, properties: { suggestion: { type: Type.STRING }, reasoning: { type: Type.STRING } } }
                            },
                            alternativeHeadlines: {
                                type: Type.ARRAY,
                                items: { type: Type.OBJECT, properties: { headline: { type: Type.STRING }, reasoning: { type: Type.STRING } } }
                            },
                        },
                    },
                },
            });

            const result = JSON.parse(response.text);
            setAnalysis(result);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to analyze headline. An API error occurred. Please try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };

    const characterCount = headline.length;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">Headline Analyzer</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600 dark:text-slate-400">Get an instant analysis of your headline's SEO and engagement potential.</p>
            </header>

            <div className="max-w-3xl mx-auto">
                <div className="relative">
                    <textarea
                        value={headline}
                        onChange={(e) => setHeadline(e.target.value)}
                        placeholder="Enter your headline here to see the magic happen..."
                        className="w-full p-4 pr-24 text-lg bg-white dark:bg-slate-800 border-2 border-slate-300 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-4 focus:ring-blue-500/50 focus:border-blue-500 transition shadow-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                        rows={3}
                        maxLength={200}
                    />
                    <div className={`absolute right-4 top-4 text-sm font-medium ${characterCount > 70 ? 'text-red-500' : 'text-slate-500 dark:text-slate-400'}`}>
                        {characterCount} / 200
                    </div>
                </div>
            </div>

            <div className="mt-8 max-w-6xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {!isLoading && !analysis && !error && (
                    <div className="text-center py-20 px-6 bg-slate-100 dark:bg-slate-800/50 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700">
                        <h3 className="text-xl font-medium text-slate-700 dark:text-slate-200">Your analysis will appear here</h3>
                        <p className="text-slate-500 dark:text-slate-400 mt-2">Start typing a headline (at least 5 characters) to begin the analysis.</p>
                    </div>
                )}
                
                {analysis && (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-fade-in">
                        <div className="lg:col-span-1 bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg flex flex-col items-center gap-4">
                            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">Overall Score</h2>
                            <ScoreCircle score={analysis.overallScore} size="large" />
                            <p className="text-center text-slate-600 dark:text-slate-400">A measure of your headline's combined SEO and engagement potential.</p>
                        </div>

                        <div className="lg:col-span-2 space-y-6">
                            <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
                                <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-4">SEO Breakdown (40%) - Score: {analysis.seoScore.total}</h3>
                                <div className="space-y-4">
                                    <AnalysisSection title="Keyword Analysis" metric={analysis.seoScore.breakdown.keywordAnalysis} />
                                    <AnalysisSection title="Length Optimization" metric={analysis.seoScore.breakdown.lengthOptimization} />
                                    <AnalysisSection title="Search Intent" metric={analysis.seoScore.breakdown.searchIntent} />
                                </div>
                            </div>
                             <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
                                <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-4">Engagement Breakdown (60%) - Score: {analysis.engagementScore.total}</h3>
                                <div className="space-y-4">
                                    <AnalysisSection title="Emotional Impact" metric={analysis.engagementScore.breakdown.emotionalImpact} />
                                    <AnalysisSection title="Readability & Clarity" metric={analysis.engagementScore.breakdown.readabilityClarity} />
                                    <AnalysisSection title="Click-Worthiness" metric={analysis.engagementScore.breakdown.clickWorthiness} />
                                </div>
                            </div>
                        </div>

                        <div className="lg:col-span-3 bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
                             <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-4 flex items-center gap-2">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-green-500" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
                                Actionable Recommendations
                             </h3>
                             <ul className="list-disc list-inside space-y-2 text-slate-700 dark:text-slate-300">
                                {analysis.recommendations.map((rec, i) => <li key={i}><strong>{rec.suggestion}:</strong> {rec.reasoning}</li>)}
                             </ul>
                        </div>
                        
                        <div className="lg:col-span-3 bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
                             <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-4 flex items-center gap-2">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-blue-500" viewBox="0 0 20 20" fill="currentColor"><path d="M11 3a1 1 0 100 2h2.586l-6.293 6.293a1 1 0 101.414 1.414L15 6.414V9a1 1 0 102 0V4a1 1 0 00-1-1h-5z" /><path d="M5 5a2 2 0 00-2 2v8a2 2 0 002 2h8a2 2 0 002-2v-3a1 1 0 10-2 0v3H5V7h3a1 1 0 000-2H5z" /></svg>
                                Alternative Suggestions
                             </h3>
                             <div className="space-y-3">
                                {analysis.alternativeHeadlines.map((alt, i) => (
                                    <div key={i} className="p-3 bg-slate-50 dark:bg-slate-700 rounded-md border border-slate-200 dark:border-slate-600">
                                        <p className="font-semibold text-slate-800 dark:text-slate-100">"{alt.headline}"</p>
                                        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{alt.reasoning}</p>
                                    </div>
                                ))}
                             </div>
                        </div>

                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />

            <div className="mt-20 max-w-4xl mx-auto">
                 <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-4 text-center">Frequently Asked Questions</h2>
                 <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
                    <FaqAccordion title="How is the Overall Score calculated?">
                        <p>The Overall Score is a weighted average of two key areas. The <strong>Engagement Score</strong> makes up 60% of the total, as click-worthiness is critical. The <strong>SEO Score</strong> makes up the remaining 40%, focusing on technical optimization for search engines. This balance ensures your headline is attractive to both people and algorithms.</p>
                    </FaqAccordion>
                    <FaqAccordion title="What's the difference between SEO and Engagement?">
                         <p>They are two sides of the same coin:</p>
                        <ul className="list-disc list-inside mt-2 space-y-1">
                            <li><strong>SEO Score</strong> measures technical factors like headline length and keyword placement. It's about making your headline easy for Google to understand and rank.</li>
                            <li><strong>Engagement Score</strong> measures human factors like emotional impact, clarity, and the use of "power words". It's about making your headline compelling enough for a person to click.</li>
                        </ul>
                    </FaqAccordion>
                    <FaqAccordion title="My score is low. What should I focus on first?">
                        <p>Start with the <strong>Actionable Recommendations</strong>. This section provides the highest-impact suggestions for your specific headline. Often, small tweaks to include a number, a stronger emotional word, or improving clarity can significantly boost your score.</p>
                    </FaqAccordion>
                     <FaqAccordion title="Why does the analysis happen automatically?">
                        <p>The tool is designed for a fast, iterative workflow. It automatically analyzes your headline a moment after you stop typing. This allows you to see the impact of your changes in real-time without having to constantly click a button, helping you craft the perfect headline faster.</p>
                    </FaqAccordion>
                     <FaqAccordion title="Are the 'Alternative Suggestions' always better?">
                        <p>The alternatives are generated by the AI to give you different creative angles based on its analysis. They are great for inspiration and often highlight different strengths (e.g., one might be more emotional, another more direct). Use them as a starting point to refine your own headline, but always choose the one that best fits your specific content and audience.</p>
                    </FaqAccordion>
                 </div>
            </div>
        </ToolPageLayout>
    );
};

export default HeadlineAnalyzer;