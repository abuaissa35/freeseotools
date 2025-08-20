
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { Introduction } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const INTRODUCTION_PROMPT = `
**ROLE AND GOAL:**
You are "IntroSpark AI," an expert copywriter and storyteller. Your goal is to craft compelling, attention-grabbing introduction paragraphs for blog posts, articles, or essays.

**CORE WRITING PHILOSOPHY:**
Write as if you're an experienced professional sharing knowledge conversationally. Your writing should feel authentic and based on real expertise. Use a natural voice, varied sentence structures, and contractions (like you're, it's). Address the reader directly. The hook should feel organic, not formulaic.

**CONTEXT & INTRODUCTION STRUCTURE:**
A powerful introduction consists of three key parts:
1.  **The Hook:** The first sentence that grabs the reader's attention and makes them want to continue reading.
2.  **The Bridge:** Sentences that connect the hook to the main topic, providing context and building interest.
3.  **The Thesis:** A clear statement that tells the reader what the article will cover.

**TASK INSTRUCTIONS:**
1.  **Analyze User Inputs:** Deeply understand the user's **Topic**, **Target Audience**, and desired **Tone** and **Hook Style**.
2.  **Generate Variations:** Create 5-7 distinct introduction paragraphs.
3.  **Provide Strategic Details for Each Introduction:**
    -   'fullText': The complete introduction paragraph, formatted with line breaks (\\n) for readability.
    -   'hook': The exact first sentence (the hook).
    -   'hookType': The specific style used for the hook (e.g., "Question", "Statistic", "Storytelling", "Bold Statement", "Relatable").
    -   'engagementScore' (0-100): A rating of the introduction's potential to capture and hold reader attention.

**INPUTS FROM USER:**
*   **Topic/Title:** [User's Topic]
*   **Target Audience:** [User's Audience]
*   **Tone of Voice:** [User's Tone]
*   **Hook Style:** [User's Hook Style]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects, conforming to the specified schema.
`;

const toneOptions = ['Informative', 'Casual', 'Professional', 'Persuasive', 'Storytelling', 'Humorous'];
const hookStyles = ['Question', 'Statistic', 'Storytelling', 'Bold Statement', 'Relatable', 'Let AI Decide'];

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Generating Introductions...</p>
    </div>
);

interface ResultCardProps {
    result: Introduction;
    onCopy: () => void;
    isCopied: boolean;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, onCopy, isCopied }) => (
    <div className="bg-white border border-slate-200 rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200">
        <div className="p-4">
            <div className="flex justify-between items-start gap-4">
                 <p className="text-slate-700 whitespace-pre-line leading-relaxed flex-grow">{result.fullText}</p>
                 <button onClick={onCopy} title="Copy Introduction" className="p-2 text-slate-500 hover:text-blue-600 rounded-full hover:bg-slate-100 transition-colors">
                     {isCopied ? (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                     ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                     )}
                </button>
            </div>
        </div>
        <div className="bg-slate-50 p-3 border-t border-slate-200 flex justify-between items-center">
             <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                <span className="font-semibold text-slate-600">Engagement Score: <span className="text-green-600 font-bold">{result.engagementScore}/100</span></span>
                <span className="font-semibold text-slate-600">Hook Type: <span className="font-bold bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full">{result.hookType}</span></span>
            </div>
        </div>
    </div>
);


// --- MAIN COMPONENT ---

interface IntroductionGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const IntroductionGenerator: React.FC<IntroductionGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        topic: '',
        audience: '',
        tone: toneOptions[0],
        hookStyle: hookStyles[0],
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<Introduction[]>([]);
    const [copiedIntro, setCopiedIntro] = useState<string | null>(null);

    const handleCopy = (intro: Introduction) => {
        navigator.clipboard.writeText(intro.fullText);
        setCopiedIntro(intro.fullText);
        setTimeout(() => setCopiedIntro(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.topic.trim()) {
            setError('Topic/Title is a required field.');
            return;
        }
        
        if (!apiKey) {
            setError('API Key not found. Please set your Gemini API Key in the settings.');
            return;
        }

        setIsLoading(true);
        setError(null);
        setResults([]);

        const userInput = `
          **INPUTS FROM USER:**
          *   **Topic/Title:** \`${formData.topic}\`
          *   **Target Audience:** \`${formData.audience || 'General audience'}\`
          *   **Tone of Voice:** \`${formData.tone}\`
          *   **Hook Style:** \`${formData.hookStyle}\`
        `;
        const fullPrompt = `${INTRODUCTION_PROMPT}\n\n${userInput}`;

        try {
            const ai = new GoogleGenAI({ apiKey });
            const response = await ai.models.generateContent({
                model: "gemini-2.5-flash",
                contents: fullPrompt,
                config: {
                    responseMimeType: "application/json",
                    responseSchema: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                fullText: { type: Type.STRING },
                                hook: { type: Type.STRING },
                                hookType: { type: Type.STRING },
                                engagementScore: { type: Type.INTEGER },
                            },
                            required: ["fullText", "hook", "hookType", "engagementScore"]
                        },
                    },
                },
            });

            const introResults = JSON.parse(response.text);
            setResults(introResults);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate introductions. Please check your API key and try again. Details: ${errorMessage}`);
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
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Introduction Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Craft engaging opening paragraphs that hook your readers from the first sentence.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div>
                        <label htmlFor="topic" className={labelClasses}>Topic / Title of Article {requiredSpan}</label>
                        <input type="text" id="topic" name="topic" value={formData.topic} onChange={e => setFormData(p => ({...p, topic: e.target.value}))} className={formFieldClasses} required placeholder="e.g., The Future of Renewable Energy" />
                    </div>
                     <div>
                        <label htmlFor="audience" className={labelClasses}>Target Audience (Optional)</label>
                        <input type="text" id="audience" name="audience" value={formData.audience} onChange={e => setFormData(p => ({...p, audience: e.target.value}))} className={formFieldClasses} placeholder="e.g., Tech enthusiasts, environmentalists" />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="tone" className={labelClasses}>Tone of Voice</label>
                            <select id="tone" name="tone" value={formData.tone} onChange={e => setFormData(p => ({...p, tone: e.target.value}))} className={formFieldClasses}>
                                {toneOptions.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="hookStyle" className={labelClasses}>Hook Style</label>
                             <select id="hookStyle" name="hookStyle" value={formData.hookStyle} onChange={e => setFormData(p => ({...p, hookStyle: e.target.value}))} className={formFieldClasses}>
                                {hookStyles.map(h => <option key={h} value={h}>{h}</option>)}
                            </select>
                        </div>
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                         {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Generating...' : 'Generate Introductions'}
                    </button>
                </form>
            </div>

            <div className="mt-12 max-w-4xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {!isLoading && results.length > 0 && (
                     <div className="space-y-6">
                      {results.map((result, index) => (
                          <ResultCard 
                            key={index} 
                            result={result}
                            onCopy={() => handleCopy(result)}
                            isCopied={copiedIntro === result.fullText}
                          />
                        ))}
                    </div>
                )}

                {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Ready to write a killer intro?</h3>
                        <p className="text-slate-500 mt-2">Enter your article details above to get started.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default IntroductionGenerator;
