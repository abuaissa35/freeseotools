
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { AudienceRewriterResult } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const AUDIENCE_REWRITER_PROMPT = `
**ROLE AND GOAL:**
You are "Persona Scribe AI," an expert copywriter and communication strategist. Your goal is to rewrite a piece of content to perfectly match the communication style, vocabulary, and needs of a specific target audience. You must maintain the core message while completely adapting the delivery.

**TASK INSTRUCTIONS:**
1.  **Analyze Inputs:** Deeply understand the user's **Original Text**, the chosen **Target Audience Profile**, the desired **Tone of Voice**, and the target **Reading Level**.
2.  **Rewrite the Content:** Generate a new version of the text, meticulously rewritten to align with all the specified parameters.
3.  **Provide a Detailed Analysis:** Explain the key changes you made in three areas:
    -   'toneShift': How did you change the overall tone and feeling?
    -   'vocabularyChanges': What specific words or phrases were changed and why?
    -   'complexityAdjustment': How did you adjust sentence structure and complexity for the target reading level?

**INPUTS FROM USER:**
*   **Original Text:** [User's text]
*   **Target Audience Profile:** [User's chosen audience]
*   **Tone of Voice:** [User's chosen tone]
*   **Reading Level:** [User's chosen reading level]

**OUTPUT FORMAT:**
You MUST provide your response as a single JSON object conforming to the specified schema: { "rewrittenText": string, "analysis": { "toneShift": string, "vocabularyChanges": string, "complexityAdjustment": string } }.
`;

const audiences = ['B2B Executives', 'Millennials', 'Gen Z', 'Seniors', 'Technical Experts', 'Beginners'];
const tones = ['Formal', 'Casual', 'Inspirational', 'Humorous', 'Data-Driven'];
const readingLevels = ['Elementary', 'High School', 'University', 'Graduate Level'];

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10 h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Rewriting Content...</p>
    </div>
);

interface AudienceSpecificRewriterProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const AudienceSpecificRewriter: React.FC<AudienceSpecificRewriterProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        originalText: '',
        audience: audiences[0],
        tone: tones[0],
        readingLevel: readingLevels[1],
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<AudienceRewriterResult | null>(null);
    const [copied, setCopied] = useState(false);

    const handleCopy = () => {
        if (results?.rewrittenText) {
            navigator.clipboard.writeText(results.rewrittenText);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.originalText.trim()) {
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

        const userInput = `
**INPUTS FROM USER:**
*   **Original Text:** \`${formData.originalText}\`
*   **Target Audience Profile:** \`${formData.audience}\`
*   **Tone of Voice:** \`${formData.tone}\`
*   **Reading Level:** \`${formData.readingLevel}\`
`;
        const fullPrompt = `${AUDIENCE_REWRITER_PROMPT}\n\n${userInput}`;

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
                            rewrittenText: { type: Type.STRING },
                            analysis: {
                                type: Type.OBJECT,
                                properties: {
                                    toneShift: { type: Type.STRING },
                                    vocabularyChanges: { type: Type.STRING },
                                    complexityAdjustment: { type: Type.STRING },
                                }
                            }
                        },
                    },
                },
            });

            const rewriteResult = JSON.parse(response.text);
            setResults(rewriteResult);

        } catch (err) {
            console.error(err);
            setError(`Failed to rewrite content. Please try again. Details: ${err instanceof Error ? err.message : 'Unknown error'}`);
        } finally {
            setIsLoading(false);
        }
    };

    const isFormIncomplete = !formData.originalText.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Audience-Specific Rewriter</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Adapt your content's tone, complexity, and vocabulary for any audience.</p>
            </header>
            
            <div className="max-w-7xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                     <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <label htmlFor="audience" className={labelClasses}>Target Audience</label>
                            <select id="audience" name="audience" value={formData.audience} onChange={e => setFormData(p => ({...p, audience: e.target.value}))} className={formFieldClasses}>
                                {audiences.map(a => <option key={a} value={a}>{a}</option>)}
                            </select>
                        </div>
                         <div>
                            <label htmlFor="tone" className={labelClasses}>Tone of Voice</label>
                            <select id="tone" name="tone" value={formData.tone} onChange={e => setFormData(p => ({...p, tone: e.target.value}))} className={formFieldClasses}>
                                {tones.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="readingLevel" className={labelClasses}>Reading Level</label>
                            <select id="readingLevel" name="readingLevel" value={formData.readingLevel} onChange={e => setFormData(p => ({...p, readingLevel: e.target.value}))} className={formFieldClasses}>
                                {readingLevels.map(rl => <option key={rl} value={rl}>{rl}</option>)}
                            </select>
                        </div>
                    </div>
                     <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="originalText" className={labelClasses}>Original Text <span className="text-red-500">*</span></label>
                            <textarea id="originalText" name="originalText" value={formData.originalText} onChange={e => setFormData(p => ({...p, originalText: e.target.value}))} className={`${formFieldClasses} min-h-[250px] lg:min-h-[300px]`} required placeholder="Enter the text you want to adapt..."></textarea>
                        </div>
                        <div className="bg-slate-50 p-4 rounded-md border border-slate-200 min-h-[250px] lg:min-h-[300px] flex flex-col">
                            <div className="flex justify-between items-center mb-1">
                                <label className={labelClasses}>Rewritten Text</label>
                                {results && <button type="button" onClick={handleCopy} className="text-sm font-semibold text-blue-600 hover:underline">{copied ? 'Copied!' : 'Copy'}</button>}
                            </div>
                            {isLoading ? <Loader/> :
                                <div className="text-slate-700 whitespace-pre-line leading-relaxed flex-grow">
                                    {results ? results.rewrittenText : <span className="text-slate-400">Your rewritten text will appear here...</span>}
                                </div>
                            }
                        </div>
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all">
                        {isLoading ? 'Rewriting...' : 'Rewrite for Audience'}
                    </button>
                </form>

                <div className="mt-8">
                    {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                    
                    {results && !isLoading && (
                         <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                            <h2 className="text-xl font-bold text-slate-900 mb-4">Analysis of Changes</h2>
                            <div className="space-y-4 text-sm">
                                <div className="p-3 bg-slate-50 rounded-md">
                                    <h3 className="font-semibold text-slate-700">Tone Shift</h3>
                                    <p className="text-slate-600">{results.analysis.toneShift}</p>
                                </div>
                                <div className="p-3 bg-slate-50 rounded-md">
                                    <h3 className="font-semibold text-slate-700">Vocabulary Changes</h3>
                                    <p className="text-slate-600">{results.analysis.vocabularyChanges}</p>
                                </div>
                                <div className="p-3 bg-slate-50 rounded-md">
                                    <h3 className="font-semibold text-slate-700">Complexity Adjustment</h3>
                                    <p className="text-slate-600">{results.analysis.complexityAdjustment}</p>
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

export default AudienceSpecificRewriter;
