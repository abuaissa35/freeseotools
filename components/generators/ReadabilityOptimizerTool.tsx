
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { ReadabilityOptimizationResult } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const READABILITY_OPTIMIZER_PROMPT = `
**ROLE AND GOAL:**
You are "ClarityAI," an expert copy editor and readability specialist. Your primary goal is to analyze a piece of text and rewrite it to be clearer, more concise, and easier to understand for a general audience, while preserving the original meaning.

**CONTEXT & READABILITY METRICS:**
- **Flesch-Kincaid Grade Level:** A widely used metric to assess the grade level required to understand a text. Lower is simpler.
- **Passive Voice:** While not always bad, overuse can make writing weak and convoluted. Aim for a low percentage.
- **Complex Words:** Words with three or more syllables can hinder readability.

**TASK INSTRUCTIONS:**
1.  **Analyze the Original Text:**
    -   Calculate the Flesch-Kincaid 'gradeLevel'.
    -   Provide an overall 'score' (0-100, where 100 is very easy to read).
    -   Count the percentage of 'passiveVoice' sentences.
    -   Count the number of 'complexWords'.
2.  **Generate an Optimized Version:**
    -   Rewrite the entire 'originalText' to create the 'optimizedText'. This new version should be significantly easier to read. Simplify sentences, replace jargon, and use active voice where appropriate.
3.  **Provide Specific Suggestions:**
    -   Generate an array of 'suggestions'. For 3-5 of the most complex sentences in the original text, provide:
        -   The 'originalSentence'.
        -   A 'suggestedSentence' that is a clearer, simpler alternative.
        -   A brief 'reasoning' explaining the improvement (e.g., "Changed passive to active voice," "Broke down a long sentence").

**INPUTS FROM USER:**
*   **Original Text:** [User's original content]

**OUTPUT FORMAT:**
You MUST provide your response as a single JSON object that strictly conforms to the specified schema.
`;

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Optimizing Readability...</p>
    </div>
);

// --- MAIN COMPONENT ---

interface ReadabilityOptimizerToolProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const ReadabilityOptimizerTool: React.FC<ReadabilityOptimizerToolProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [originalText, setOriginalText] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<ReadabilityOptimizationResult | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!originalText.trim()) {
            setError('Original Text is a required field.');
            return;
        }

        if (!apiKey) {
            setError('API Key not found. Please set your Gemini API Key in the settings.');
            return;
        }

        setIsLoading(true);
        setError(null);
        setResults(null);

        const userInput = `**Original Text:** \`${originalText}\``;
        const fullPrompt = `${READABILITY_OPTIMIZER_PROMPT}\n\n${userInput}`;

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
                            analysis: {
                                type: Type.OBJECT,
                                properties: {
                                    gradeLevel: { type: Type.STRING },
                                    score: { type: Type.INTEGER },
                                    issues: {
                                        type: Type.OBJECT,
                                        properties: {
                                            passiveVoice: { type: Type.INTEGER },
                                            complexWords: { type: Type.INTEGER },
                                        }
                                    }
                                }
                            },
                            optimizedText: { type: Type.STRING },
                            suggestions: {
                                type: Type.ARRAY,
                                items: {
                                    type: Type.OBJECT,
                                    properties: {
                                        originalSentence: { type: Type.STRING },
                                        suggestedSentence: { type: Type.STRING },
                                        reasoning: { type: Type.STRING },
                                    },
                                    required: ["originalSentence", "suggestedSentence", "reasoning"]
                                }
                            }
                        },
                        required: ["analysis", "optimizedText", "suggestions"]
                    },
                },
            });

            const optimizationResult = JSON.parse(response.text);
            setResults(optimizationResult);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to optimize text. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !originalText.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Readability Optimizer</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Simplify complex content to make it clear, accessible, and easy to understand.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div>
                    <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 rounded-xl border border-slate-200 shadow-lg sticky top-24">
                        <div>
                            <label htmlFor="originalText" className={labelClasses}>Text to Optimize {requiredSpan}</label>
                            <textarea id="originalText" name="originalText" value={originalText} onChange={e => setOriginalText(e.target.value)} className={formFieldClasses} required rows={15} placeholder="Paste your text here..."></textarea>
                        </div>
                        <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                             {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                            {isLoading ? 'Optimizing...' : 'Optimize Text'}
                        </button>
                    </form>
                </div>

                <div>
                    {isLoading && <Loader />}
                    {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                    
                    {results && (
                        <div className="space-y-6">
                            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                                <h2 className="text-xl font-bold text-slate-900 mb-4">Readability Analysis</h2>
                                <div className="grid grid-cols-2 gap-4 text-center">
                                    <div className="bg-slate-50 p-3 rounded-md">
                                        <p className="text-sm text-slate-500">Grade Level</p>
                                        <p className="text-2xl font-bold text-blue-600">{results.analysis.gradeLevel}</p>
                                    </div>
                                     <div className="bg-slate-50 p-3 rounded-md">
                                        <p className="text-sm text-slate-500">Readability Score</p>
                                        <p className="text-2xl font-bold text-green-600">{results.analysis.score}/100</p>
                                    </div>
                                    <div className="bg-slate-50 p-3 rounded-md">
                                        <p className="text-sm text-slate-500">Passive Voice</p>
                                        <p className="text-2xl font-bold text-yellow-600">{results.analysis.issues.passiveVoice}%</p>
                                    </div>
                                     <div className="bg-slate-50 p-3 rounded-md">
                                        <p className="text-sm text-slate-500">Complex Words</p>
                                        <p className="text-2xl font-bold text-red-600">{results.analysis.issues.complexWords}</p>
                                    </div>
                                </div>
                            </div>

                             <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                                <h2 className="text-xl font-bold text-slate-900 mb-4">Optimized Version</h2>
                                <p className="text-slate-700 whitespace-pre-line leading-relaxed bg-green-50 p-4 rounded-md">{results.optimizedText}</p>
                            </div>

                             <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                                <h2 className="text-xl font-bold text-slate-900 mb-4">Specific Suggestions</h2>
                                <div className="space-y-4">
                                {results.suggestions.map((sugg, index) => (
                                    <div key={index}>
                                        <p className="text-sm text-red-600 line-through bg-red-50 p-2 rounded-t-md">{sugg.originalSentence}</p>
                                        <p className="text-sm text-green-700 bg-green-50 p-2 rounded-b-md">{sugg.suggestedSentence}</p>
                                        <p className="text-xs text-slate-500 mt-1 italic">{sugg.reasoning}</p>
                                    </div>
                                ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {!isLoading && !results && !error && (
                        <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200 sticky top-24">
                            <h3 className="text-xl font-medium text-slate-700">Ready to simplify your content?</h3>
                            <p className="text-slate-500 mt-2">Enter your text on the left to get your readability analysis.</p>
                        </div>
                    )}
                </div>
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default ReadabilityOptimizerTool;
