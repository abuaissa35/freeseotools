import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { KeywordDensityResult } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const KEYWORD_DENSITY_PROMPT = `
**ROLE AND GOAL:**
You are "DensityCheck AI," an expert SEO content editor. Your primary goal is to analyze a piece of text for keyword density, provide a clear report, and then offer an optimized version of the text that balances keyword usage for SEO without sounding unnatural or "stuffed."

**CONTEXT & BEST PRACTICES:**
- **Ideal Density:** A healthy keyword density is typically between 0.5% and 2%. Anything higher risks being flagged as keyword stuffing.
- **Natural Language:** The optimized text must read naturally. The goal is to reduce overused keywords and spread them out more evenly if they are clustered together.
- **Focus on Primary Keywords:** The analysis should focus on the keywords provided by the user.

**TASK INSTRUCTIONS:**
1.  **Analyze the Text:** Read the user's **Original Text** and their list of **Keywords to Analyze**.
2.  **Calculate Density:** For each keyword, calculate its 'count' and 'density' percentage within the text.
3.  **Provide Feedback:** Write a brief, actionable 'feedback' paragraph on the current keyword density.
4.  **Optimize the Text:** Rewrite the original text to create an 'optimizedText'. This version should aim for a healthier keyword density (ideally around 1-1.5%) while maintaining the original meaning and improving the overall flow.

**INPUTS FROM USER:**
*   **Original Text:** [User's original content]
*   **Keywords to Analyze (comma-separated):** [User's keywords]

**OUTPUT FORMAT:**
You MUST provide your response as a single JSON object conforming to the specified schema. Density should be a number representing the percentage.
`;

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Analyzing Density...</p>
    </div>
);

// --- MAIN COMPONENT ---

interface KeywordDensityOptimizerProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const KeywordDensityOptimizer: React.FC<KeywordDensityOptimizerProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        text: '',
        keywords: '',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<KeywordDensityResult | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.text.trim() || !formData.keywords.trim()) {
            setError('Both text and keywords are required fields.');
            return;
        }

        const keyToUse = apiKey;
        if (!keyToUse) {
            setError('API Key not found. Please set your Gemini API Key in the settings.');
            return;
        }

        setIsLoading(true);
        setError(null);
        setResults(null);

        const userInput = `
          **INPUTS FROM USER:**
          *   **Original Text:** \`${formData.text}\`
          *   **Keywords to Analyze (comma-separated):** \`${formData.keywords}\`
        `;
        const fullPrompt = `${KEYWORD_DENSITY_PROMPT}\n\n${userInput}`;

        try {
            const ai = new GoogleGenAI({ apiKey: keyToUse });
            const response = await ai.models.generateContent({
                model: "gemini-2.5-flash",
                contents: fullPrompt,
                config: {
                    responseMimeType: "application/json",
                    responseSchema: {
                        type: Type.OBJECT,
                        properties: {
                            analysis: {
                                type: Type.ARRAY,
                                items: {
                                    type: Type.OBJECT,
                                    properties: {
                                        keyword: { type: Type.STRING },
                                        count: { type: Type.INTEGER },
                                        density: { type: Type.NUMBER },
                                    },
                                    required: ["keyword", "count", "density"]
                                }
                            },
                            optimizedText: { type: Type.STRING },
                            feedback: { type: Type.STRING },
                        },
                        required: ["analysis", "optimizedText", "feedback"]
                    },
                },
            });

            const densityResult = JSON.parse(response.text);
            setResults(densityResult);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to analyze density. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.text.trim() || !formData.keywords.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;
    
    const getDensityColor = (density: number) => {
        if (density > 2.5) return 'text-red-600 bg-red-100';
        if (density > 2) return 'text-yellow-600 bg-yellow-100';
        if (density > 0.5) return 'text-green-600 bg-green-100';
        return 'text-slate-600 bg-slate-100';
    };

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Keyword Density Optimizer</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Analyze and balance your keyword usage to improve SEO without over-optimizing.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div>
                    <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 rounded-xl border border-slate-200 shadow-lg sticky top-24">
                        <div>
                            <label htmlFor="text" className={labelClasses}>Your Text {requiredSpan}</label>
                            <textarea id="text" name="text" value={formData.text} onChange={e => setFormData(p => ({...p, text: e.target.value}))} className={formFieldClasses} required rows={12} placeholder="Paste your full article text here..."></textarea>
                        </div>
                         <div>
                            <label htmlFor="keywords" className={labelClasses}>Keywords to Analyze (comma-separated) {requiredSpan}</label>
                            <input type="text" id="keywords" name="keywords" value={formData.keywords} onChange={e => setFormData(p => ({...p, keywords: e.target.value}))} className={formFieldClasses} required placeholder="e.g., SEO, content marketing, keyword density" />
                        </div>
                        <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                             {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                            {isLoading ? 'Analyzing...' : 'Analyze & Optimize'}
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
                            <h3 className="text-xl font-medium text-slate-700">Ready to balance your keywords?</h3>
                            <p className="text-slate-500 mt-2">Enter your content on the left to get your density analysis.</p>
                        </div>
                    )}

                    {results && (
                        <div className="space-y-6">
                            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                                <h2 className="text-xl font-bold text-slate-900 mb-4">Density Analysis</h2>
                                <p className="text-sm text-slate-600 mb-4 bg-slate-50 p-3 rounded-md">{results.feedback}</p>
                                <div className="space-y-3">
                                    {results.analysis.map(item => (
                                        <div key={item.keyword} className="flex justify-between items-center bg-white p-2 rounded-md border">
                                            <span className="font-semibold text-slate-800">{item.keyword}</span>
                                            <div className="flex items-center gap-4">
                                                <span className="text-sm text-slate-500">Count: <span className="font-bold text-slate-700">{item.count}</span></span>
                                                <span className={`text-xs font-bold px-2 py-1 rounded-full ${getDensityColor(item.density)}`}>
                                                    {item.density.toFixed(2)}%
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                             <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                                <h2 className="text-xl font-bold text-slate-900 mb-4">Optimized Text</h2>
                                <p className="text-slate-700 whitespace-pre-line leading-relaxed bg-green-50 p-4 rounded-md">{results.optimizedText}</p>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default KeywordDensityOptimizer;
