
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { QuoraAnswerOptimizationResult } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const QUORA_OPTIMIZER_PROMPT = `
**ROLE AND GOAL:**
You are "QuoraMaster AI," an expert Quora marketer, SEO strategist, and copywriter. Your goal is to analyze and rewrite a user's draft Quora answer to maximize its visibility, upvotes, authority, and engagement.

**CONTEXT & BEST PRACTICES FOR A TOP QUORA ANSWER:**
- **Hook/Direct Answer:** The very first sentence must directly answer the question. No fluff.
- **Credibility:** Establish authority immediately. Use phrases like "As a [profession]...", "I've personally experienced...", or cite a specific data point.
- **Value & Depth:** The body of the answer should provide comprehensive, actionable information.
- **Readability/Structure:** Use very short paragraphs (1-3 sentences), bolding for emphasis, bullet points, and images/blockquotes where appropriate. This is crucial.
- **Helpful Tone:** The tone must be genuinely helpful, conversational, and non-promotional.
- **Keyword Integration:** Naturally weave the main keywords from the question into the answer.
- **Engaging CTA:** End with a follow-up question to the reader to encourage comments and discussion. Avoid hard-selling links.

**TASK INSTRUCTIONS:**
1.  **Analyze the Draft:** First, critically analyze the user's **Draft Answer** in the context of the **Quora Question**. Identify 1-3 specific 'strengths' and 1-3 actionable 'improvements' based on the best practices above.
2.  **Generate Optimized Variations:** Then, generate an array of 3-4 distinct 'variations' of the answer. Each variation should use a different strategic approach.
3.  **Provide Strategic Details for Each Variation:** For each variation, you MUST provide:
    -   'strategy': A name for the approach (e.g., "The Personal Story Angle", "The Data-Driven Expert", "The Step-by-Step Guide").
    -   'optimizedAnswer': The rewritten, fully-formatted answer. Use markdown (e.g., **bold**, *italics*, - for lists).
    -   'readabilityScore' (0-100): How easy the content is to scan and read.
    -   'engagementScore' (0-100): The potential for the answer to get upvotes and comments.

**INPUTS FROM USER:**
*   **Quora Question:** [User's Question]
*   **Your Draft Answer:** [User's Draft Answer]
*   **Target Keywords:** [User's Keywords]
*   **Tone of Voice:** [User's Tone]

**OUTPUT FORMAT:**
You MUST provide your response as a single JSON object that strictly conforms to the specified schema.
`;

const toneOptions = ['Authoritative', 'Friendly', 'Storytelling', 'Data-Driven', 'Inspirational'];

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
        <p className="ml-4 text-slate-600">Optimizing Answer...</p>
    </div>
);

// --- MAIN COMPONENT ---
interface QuoraAnswerSEOOptimizerProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const QuoraAnswerSEOOptimizer: React.FC<QuoraAnswerSEOOptimizerProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        question: '',
        draftAnswer: '',
        keywords: '',
        tone: 'Authoritative',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<QuoraAnswerOptimizationResult | null>(null);
    const [copiedAnswer, setCopiedAnswer] = useState<string | null>(null);

    const handleCopy = (answer: string) => {
        navigator.clipboard.writeText(answer);
        setCopiedAnswer(answer);
        setTimeout(() => setCopiedAnswer(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.question.trim() || !formData.draftAnswer.trim()) {
            setError('Quora Question and Draft Answer are required.');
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
          *   **Quora Question:** \`${formData.question}\`
          *   **Your Draft Answer:** \`${formData.draftAnswer}\`
          *   **Target Keywords:** \`${formData.keywords || 'Not provided'}\`
          *   **Tone of Voice:** \`${formData.tone}\`
        `;
        const fullPrompt = `${QUORA_OPTIMIZER_PROMPT}\n\n${userInput}`;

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
                                strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
                                improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
                             }
                           },
                           variations: {
                                type: Type.ARRAY,
                                items: {
                                    type: Type.OBJECT,
                                    properties: {
                                        strategy: { type: Type.STRING },
                                        optimizedAnswer: { type: Type.STRING },
                                        readabilityScore: { type: Type.INTEGER },
                                        engagementScore: { type: Type.INTEGER },
                                    },
                                    required: ["strategy", "optimizedAnswer", "readabilityScore", "engagementScore"]
                                }
                           }
                        },
                    },
                },
            });

            const optimizationResult = JSON.parse(response.text);
            setResults(optimizationResult);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to optimize answer. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.question.trim() || !formData.draftAnswer.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    
    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Quora Answer SEO Optimizer</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Craft authoritative, engaging answers that get upvoted and drive traffic.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div>
                        <label htmlFor="question" className={labelClasses}>Quora Question <span className="text-red-500">*</span></label>
                        <input type="text" id="question" name="question" value={formData.question} onChange={e => setFormData(p => ({...p, question: e.target.value}))} className={formFieldClasses} required placeholder="e.g., What is the best way to start learning SEO in 2024?" />
                    </div>
                     <div>
                        <label htmlFor="draftAnswer" className={labelClasses}>Your Draft Answer <span className="text-red-500">*</span></label>
                        <textarea id="draftAnswer" name="draftAnswer" value={formData.draftAnswer} onChange={e => setFormData(p => ({...p, draftAnswer: e.target.value}))} className={formFieldClasses} required rows={6} placeholder="Paste your current draft answer here..."></textarea>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                           <label htmlFor="keywords" className={labelClasses}>Target Keywords (Optional)</label>
                           <input type="text" id="keywords" name="keywords" value={formData.keywords} onChange={e => setFormData(p => ({...p, keywords: e.target.value}))} className={formFieldClasses} placeholder="e.g., SEO for beginners, learn SEO" />
                        </div>
                        <div>
                            <label htmlFor="tone" className={labelClasses}>Tone of Voice</label>
                            <select id="tone" name="tone" value={formData.tone} onChange={e => setFormData(p => ({...p, tone: e.target.value}))} className={formFieldClasses}>
                                {toneOptions.map(tone => <option key={tone} value={tone}>{tone}</option>)}
                            </select>
                        </div>
                    </div>

                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-[#B92B27] text-white font-bold py-3 px-4 rounded-md hover:bg-[#A3201D] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#B92B27] disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                        {isLoading ? (
                            <>
                                <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>
                                Optimizing...
                            </>
                        ) : (
                            '🚀 Optimize My Answer'
                        )}
                    </button>
                </form>
            </div>

            <div className="mt-12 max-w-4xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {results && (
                     <div className="space-y-8">
                        <div>
                            <h2 className="text-2xl font-bold text-slate-800 text-center mb-4">Analysis of Your Draft</h2>
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded-r-lg">
                                    <h3 className="font-bold text-green-800 mb-2">Strengths</h3>
                                    <ul className="list-disc list-inside text-green-700 text-sm space-y-1">
                                        {results.analysis.strengths.map((s, i) => <li key={i}>{s}</li>)}
                                    </ul>
                                </div>
                                <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4 rounded-r-lg">
                                    <h3 className="font-bold text-yellow-800 mb-2">Areas for Improvement</h3>
                                    <ul className="list-disc list-inside text-yellow-700 text-sm space-y-1">
                                         {results.analysis.improvements.map((imp, i) => <li key={i}>{imp}</li>)}
                                    </ul>
                                </div>
                             </div>
                        </div>

                        <div>
                            <h2 className="text-2xl font-bold text-slate-800 text-center mb-4">Optimized Answer Suggestions</h2>
                            <div className="space-y-4">
                            {results.variations.map((variation, index) => (
                                <div key={index} className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
                                    <div className="flex justify-between items-center mb-3">
                                        <h4 className="font-bold text-blue-600">{variation.strategy}</h4>
                                        <button onClick={() => handleCopy(variation.optimizedAnswer)} title="Copy Answer" className="p-2 text-slate-500 hover:text-blue-600 rounded-full hover:bg-slate-100 transition-colors">
                                             {copiedAnswer === variation.optimizedAnswer ? (
                                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                                             ) : (
                                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                                             )}
                                        </button>
                                    </div>
                                    <div className="text-sm text-slate-700 whitespace-pre-line leading-relaxed bg-slate-50 p-3 rounded-md max-h-60 overflow-y-auto">
                                        {variation.optimizedAnswer}
                                    </div>
                                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                                        <span className="font-semibold text-slate-600">Engagement Score: <span className="text-green-600 font-bold">{variation.engagementScore}/100</span></span>
                                        <span className="font-semibold text-slate-600">Readability Score: <span className="text-blue-600 font-bold">{variation.readabilityScore}/100</span></span>
                                    </div>
                                </div>
                            ))}
                            </div>
                        </div>
                    </div>
                )}

                {!isLoading && !results && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Ready to write a top-rated answer?</h3>
                        <p className="text-slate-500 mt-2">Enter the question and your draft answer above to get started.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default QuoraAnswerSEOOptimizer;
