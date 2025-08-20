
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { ContentSeriesPlan } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const CONTENT_SERIES_PROMPT = `
**ROLE AND GOAL:**
You are "SeriesStrategist AI," an expert Content Strategist specializing in creating engaging, multi-part content series. Your goal is to take a broad topic and develop a complete content series plan, from the main title to each individual part.

**CONTEXT:**
A content series is a powerful way to build topical authority, keep an audience engaged over time, and create a cohesive body of work.

**TASK INSTRUCTIONS:**
1.  **Analyze the Core Topic:** Deeply understand the user's main topic.
2.  **Develop a Series Concept:**
    -   Create a catchy and descriptive 'seriesTitle'.
    -   Write a brief 'seriesDescription' that explains what the series will cover.
3.  **Plan Individual Parts:**
    -   Generate 4-6 'parts' for the series.
    -   For each part, provide a 'partNumber', a specific 'title', a suggested 'format' ('Blog Post', 'Video', 'Podcast Episode', 'Infographic'), and a 'description' of what that part will cover.

**INPUTS FROM USER:**
*   **Core Topic:** [User's Topic]
*   **Target Audience (Optional):** [User's Audience]

**OUTPUT FORMAT:**
You MUST provide your response as a single JSON object that strictly conforms to the specified schema.
`;

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Planning Your Series...</p>
    </div>
);

const ContentSeriesPlanner: React.FC<{
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        topic: '',
        audience: '',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<ContentSeriesPlan | null>(null);
    const [copied, setCopied] = useState(false);

    const formatSeriesPlanForCopy = (plan: ContentSeriesPlan): string => {
        let text = `# ${plan.seriesTitle}\n\n`;
        text += `${plan.seriesDescription}\n\n---\n\n`;
        
        plan.parts.forEach(part => {
            text += `## Part ${part.partNumber}: ${part.title}\n\n`;
            text += `**Format:** ${part.format}\n\n`;
            text += `${part.description}\n\n`;
        });
    
        return text;
    };

    const handleCopy = () => {
        if (!results) return;
        const planText = formatSeriesPlanForCopy(results);
        navigator.clipboard.writeText(planText);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };


    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.topic.trim()) {
            setError('Core Topic is a required field.');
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
          *   **Core Topic:** \`${formData.topic}\`
          *   **Target Audience (Optional):** \`${formData.audience}\`
        `;
        const fullPrompt = `${CONTENT_SERIES_PROMPT}\n\n${userInput}`;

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
                            seriesTitle: { type: Type.STRING },
                            seriesDescription: { type: Type.STRING },
                            parts: {
                                type: Type.ARRAY,
                                items: {
                                    type: Type.OBJECT,
                                    properties: {
                                        partNumber: { type: Type.INTEGER },
                                        title: { type: Type.STRING },
                                        format: { type: Type.STRING },
                                        description: { type: Type.STRING },
                                    },
                                    required: ["partNumber", "title", "format", "description"]
                                }
                            }
                        },
                        required: ["seriesTitle", "seriesDescription", "parts"]
                    },
                },
            });

            const planResult = JSON.parse(response.text);
            setResults(planResult);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to plan series. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.topic.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Content Series Planner</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Plan an entire multi-part content series to build authority and keep your audience engaged.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-1">
                    <form onSubmit={handleSubmit} className="sticky top-24 space-y-6 bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <div>
                            <label htmlFor="topic" className={labelClasses}>Core Topic {requiredSpan}</label>
                            <input type="text" id="topic" name="topic" value={formData.topic} onChange={e => setFormData(p => ({...p, topic: e.target.value}))} className={formFieldClasses} required placeholder="e.g., Introduction to Python Programming" />
                        </div>
                         <div>
                            <label htmlFor="audience" className={labelClasses}>Target Audience (Optional)</label>
                            <input type="text" id="audience" name="audience" value={formData.audience} onChange={e => setFormData(p => ({...p, audience: e.target.value}))} className={formFieldClasses} placeholder="e.g., Absolute beginners with no coding experience" />
                        </div>
                        <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                             {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                            {isLoading ? 'Planning...' : 'Plan Content Series'}
                        </button>
                    </form>
                </div>

                <div className="lg:col-span-2">
                    {isLoading && <Loader />}
                    {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                    
                    {results && (
                        <div className="space-y-6">
                            <div className="bg-white p-6 rounded-xl border-2 border-blue-500 shadow-2xl">
                                <div className="flex justify-between items-center mb-4">
                                     <h2 className="text-sm font-bold text-blue-600 uppercase tracking-wider">Content Series Plan</h2>
                                     <button 
                                        onClick={handleCopy}
                                        className="bg-blue-600 text-white font-semibold py-2 px-4 rounded-md hover:bg-blue-700 transition-colors text-sm flex items-center gap-2"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                                        </svg>
                                        {copied ? 'Copied!' : 'Copy Full Plan'}
                                    </button>
                                </div>
                                <div className="text-center">
                                    <p className="text-3xl font-extrabold text-slate-900">{results.seriesTitle}</p>
                                    <p className="mt-2 text-slate-600 max-w-2xl mx-auto">{results.seriesDescription}</p>
                                </div>
                            </div>

                            <div className="space-y-4">
                                {results.parts.map((part) => (
                                    <div key={part.partNumber} className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm flex gap-4">
                                        <div className="flex-shrink-0 text-3xl font-bold text-slate-300">
                                            {part.partNumber.toString().padStart(2, '0')}
                                        </div>
                                        <div className="border-l border-slate-200 pl-4">
                                            <h3 className="font-bold text-slate-800">{part.title}</h3>
                                            <p className="text-sm text-slate-600 mt-1">{part.description}</p>
                                            <span className="text-xs font-semibold bg-blue-100 text-blue-800 px-2 py-1 rounded-full mt-2 inline-block">
                                                Format: {part.format}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {!isLoading && !results && !error && (
                        <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200 sticky top-24">
                            <h3 className="text-xl font-medium text-slate-700">Ready to plan your next big series?</h3>
                            <p className="text-slate-500 mt-2">Enter your core topic on the left to get a complete plan.</p>
                        </div>
                    )}
                </div>
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default ContentSeriesPlanner;
