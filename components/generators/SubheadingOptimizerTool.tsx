
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { SubheadingOptimizationResult } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const SUBHEADING_OPTIMIZER_PROMPT = `
**ROLE AND GOAL:**
You are "HeaderHelper AI," an expert SEO Editor specializing in content structure and readability. Your goal is to analyze an existing article's text, identify its heading structure, and provide actionable optimizations for each subheading (H2s, H3s, etc.) to improve SEO performance and user experience.

**CONTEXT & BEST PRACTICES FOR SUBHEADINGS:**
- **Clarity & Specificity:** Subheadings should clearly state what the following section is about.
- **Keyword Integration:** They should naturally include relevant primary and secondary keywords.
- **Hierarchical Logic:** The structure (H2, H3, etc.) must be logical and easy to follow.
- **Engaging Language:** Use questions, numbers, or benefit-driven language to keep the reader engaged.
- **Featured Snippet Potential:** Format headings as questions to increase the chance of capturing "People Also Ask" features.

**TASK INSTRUCTIONS:**
1.  **Analyze the Content:** Scan the provided **Full Article Text** to identify all the existing subheadings and their implied hierarchy (H2, H3, etc.).
2.  **Provide Overall Feedback:** Start with a brief 'overallFeedback' paragraph on the current heading structure's strengths and weaknesses.
3.  **Analyze Each Heading:** Create an 'analysis' array. For each subheading you identify:
    -   Note the 'originalHeading' text.
    -   Identify its 'level' (e.g., 2 for H2, 3 for H3).
    -   Provide brief, constructive 'feedback' on the original heading.
    -   Generate 3-5 'suggestions', which are optimized alternatives.
4.  **Provide Strategic Details for Each Suggestion:** For each optimized 'optimizedHeading', you MUST provide:
    -   'seoScore' (0-100): A rating based on clarity, keyword usage, and engagement potential.
    -   'reasoning': A brief explanation of why this version is an improvement.

**INPUTS FROM USER:**
*   **Full Article Text:** [User's Article Content]
*   **Primary Keyword:** [User's Primary Keyword]

**OUTPUT FORMAT:**
You MUST provide your response as a single JSON object that strictly conforms to the specified schema.
`;

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Optimizing Subheadings...</p>
    </div>
);

// --- MAIN COMPONENT ---

interface SubheadingOptimizerToolProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const SubheadingOptimizerTool: React.FC<SubheadingOptimizerToolProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        articleText: '',
        primaryKeyword: '',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<SubheadingOptimizationResult | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.articleText.trim() || !formData.primaryKeyword.trim()) {
            setError('Full Article Text and Primary Keyword are required fields.');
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
          *   **Full Article Text:** \`${formData.articleText}\`
          *   **Primary Keyword:** \`${formData.primaryKeyword}\`
        `;
        const fullPrompt = `${SUBHEADING_OPTIMIZER_PROMPT}\n\n${userInput}`;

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
                            overallFeedback: { type: Type.STRING },
                            analysis: {
                                type: Type.ARRAY,
                                items: {
                                    type: Type.OBJECT,
                                    properties: {
                                        originalHeading: { type: Type.STRING },
                                        level: { type: Type.INTEGER },
                                        feedback: { type: Type.STRING },
                                        suggestions: {
                                            type: Type.ARRAY,
                                            items: {
                                                type: Type.OBJECT,
                                                properties: {
                                                    optimizedHeading: { type: Type.STRING },
                                                    seoScore: { type: Type.INTEGER },
                                                    reasoning: { type: Type.STRING },
                                                },
                                                required: ["optimizedHeading", "seoScore", "reasoning"]
                                            }
                                        }
                                    },
                                    required: ["originalHeading", "level", "feedback", "suggestions"]
                                }
                            }
                        },
                        required: ["overallFeedback", "analysis"]
                    },
                },
            });

            const optimizationResult = JSON.parse(response.text);
            setResults(optimizationResult);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to optimize subheadings. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.articleText.trim() || !formData.primaryKeyword.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Subheading Optimizer</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Analyze and improve your existing subheadings for better SEO and readability.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-1">
                    <form onSubmit={handleSubmit} className="sticky top-24 space-y-6 bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <div>
                            <label htmlFor="articleText" className={labelClasses}>Full Article Text {requiredSpan}</label>
                            <textarea id="articleText" name="articleText" value={formData.articleText} onChange={(e) => setFormData(p => ({...p, articleText: e.target.value}))} className={formFieldClasses} required rows={12} placeholder="Paste your full article content here..."></textarea>
                        </div>
                        <div>
                            <label htmlFor="primaryKeyword" className={labelClasses}>Primary Keyword {requiredSpan}</label>
                            <input type="text" id="primaryKeyword" name="primaryKeyword" value={formData.primaryKeyword} onChange={(e) => setFormData(p => ({...p, primaryKeyword: e.target.value}))} className={formFieldClasses} required placeholder="e.g., container gardening" />
                        </div>
                        <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                             {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                            {isLoading ? 'Optimizing...' : 'Optimize Subheadings'}
                        </button>
                    </form>
                </div>

                <div className="lg:col-span-2">
                    {isLoading && <Loader />}
                    {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                    
                    {results && (
                         <div className="space-y-6">
                            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                                <h2 className="text-xl font-bold text-slate-900 mb-2">Overall Feedback</h2>
                                <p className="text-slate-600">{results.overallFeedback}</p>
                            </div>
                            {results.analysis.map((item, index) => (
                                <div key={index} className="bg-white p-5 rounded-xl border border-slate-200 shadow-lg">
                                    <h3 className="text-lg font-semibold text-slate-800">
                                        <span className={`font-mono text-md bg-slate-200 text-slate-700 px-2 py-0.5 rounded-md mr-2`}>H{item.level}</span>
                                        Original: <span className="italic">"{item.originalHeading}"</span>
                                    </h3>
                                    <p className="text-sm text-slate-500 mt-2 bg-yellow-50 p-2 rounded-md border border-yellow-200">
                                        <strong>Feedback:</strong> {item.feedback}
                                    </p>
                                    <div className="mt-4 space-y-3">
                                        <h4 className="font-semibold text-slate-700">Suggestions:</h4>
                                        {item.suggestions.map((sugg, sIndex) => (
                                            <div key={sIndex} className="border-l-4 border-green-500 pl-3 bg-slate-50 p-3 rounded-r-md">
                                                <p className="font-semibold text-green-800">{sugg.optimizedHeading}</p>
                                                <p className="text-xs text-slate-500 mt-1">{sugg.reasoning}</p>
                                                <div className="text-right text-xs font-bold text-green-600">SEO Score: {sugg.seoScore}/100</div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {!isLoading && !results && !error && (
                        <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200 sticky top-24">
                            <h3 className="text-xl font-medium text-slate-700">Ready to improve your article?</h3>
                            <p className="text-slate-500 mt-2">Paste your content and primary keyword on the left to get started.</p>
                        </div>
                    )}
                </div>
            </div>
            
            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default SubheadingOptimizerTool;
