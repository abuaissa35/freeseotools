
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { ContentToneResult } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const CONTENT_TONE_ADJUSTER_PROMPT = `
**ROLE AND GOAL:**
You are "ToneMaster AI," an expert copy editor and brand voice specialist. Your primary goal is to rewrite a given piece of text to perfectly match a specified tone of voice, while meticulously preserving the core meaning and information.

**CONTEXT & TONE DEFINITIONS:**
- **Professional:** Formal language, clear structure, no slang, suitable for corporate or academic contexts.
- **Casual:** Relaxed language, use of contractions, more direct and friendly, like talking to a peer.
- **Witty/Humorous:** Injects clever wordplay, light humor, or sarcasm where appropriate.
- **Inspirational:** Uses uplifting language, motivational framing, and an encouraging voice.
- **Persuasive:** Uses rhetorical devices and stronger, more compelling language to convince the reader.
- **Empathetic:** Uses a soft, understanding, and supportive tone.

**TASK INSTRUCTIONS:**
1.  **Analyze Inputs:** Deeply understand the user's **Original Text** and the desired **Tone of Voice**.
2.  **Generate Variations:** Create 3-5 distinct variations of the text, each rewritten in the target tone.
3.  **Provide Strategic Details for Each Variation:** For each variation, you MUST provide:
    -   'adjustedText': The new, rewritten version of the content.
    -   'tone': The specific tone applied.
    -   'analysis': A brief explanation of the key changes made to achieve the new tone (e.g., "Replaced formal language with more conversational phrases," "Added a rhetorical question to be more persuasive").

**INPUTS FROM USER:**
*   **Original Text:** [User's original content]
*   **Tone of Voice:** [User's chosen tone]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects, conforming to the specified schema.
`;

const toneOptions = ['Professional', 'Casual', 'Witty', 'Inspirational', 'Persuasive', 'Empathetic'];

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Adjusting Tone...</p>
    </div>
);

interface ResultCardProps {
    result: ContentToneResult;
    onCopy: () => void;
    isCopied: boolean;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, onCopy, isCopied }) => (
    <div className="bg-white border border-slate-200 rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200">
        <div className="p-4">
            <div className="flex justify-between items-start gap-4">
                 <p className="text-slate-700 whitespace-pre-line leading-relaxed flex-grow">{result.adjustedText}</p>
                 <button onClick={onCopy} title="Copy Text" className="p-2 text-slate-500 hover:text-blue-600 rounded-full hover:bg-slate-100 transition-colors">
                     {isCopied ? (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                     ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                     )}
                </button>
            </div>
             <p className="text-sm text-slate-500 mt-3 bg-slate-50 p-2 rounded-md border border-slate-200">
                <strong>Analysis:</strong> {result.analysis}
            </p>
        </div>
        <div className="bg-slate-50 p-3 border-t border-slate-200 flex justify-between items-center">
             <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                <span className="font-semibold text-slate-600">Tone: <span className="font-bold bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full">{result.tone}</span></span>
            </div>
        </div>
    </div>
);


// --- MAIN COMPONENT ---

interface ContentToneAdjusterProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const ContentToneAdjuster: React.FC<ContentToneAdjusterProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        originalText: '',
        tone: toneOptions[0],
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<ContentToneResult[]>([]);
    const [copiedText, setCopiedText] = useState<string | null>(null);

    const handleCopy = (text: string) => {
        navigator.clipboard.writeText(text);
        setCopiedText(text);
        setTimeout(() => setCopiedText(null), 2000);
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
        setResults([]);

        const userInput = `
          **INPUTS FROM USER:**
          *   **Original Text:** \`${formData.originalText}\`
          *   **Tone of Voice:** \`${formData.tone}\`
        `;
        const fullPrompt = `${CONTENT_TONE_ADJUSTER_PROMPT}\n\n${userInput}`;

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
                                adjustedText: { type: Type.STRING },
                                tone: { type: Type.STRING },
                                analysis: { type: Type.STRING },
                            },
                            required: ["adjustedText", "tone", "analysis"]
                        },
                    },
                },
            });

            const toneResults = JSON.parse(response.text);
            setResults(toneResults);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to adjust tone. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.originalText.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Content Tone Adjuster</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Rewrite your content to match your brand voice, from professional to witty and everything in between.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div>
                    <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 rounded-xl border border-slate-200 shadow-lg sticky top-24">
                        <div>
                            <label htmlFor="originalText" className={labelClasses}>Original Text {requiredSpan}</label>
                            <textarea id="originalText" name="originalText" value={formData.originalText} onChange={e => setFormData(p => ({...p, originalText: e.target.value}))} className={formFieldClasses} required rows={10} placeholder="Enter the text you want to adjust..."></textarea>
                        </div>
                        <div>
                            <label htmlFor="tone" className={labelClasses}>New Tone of Voice</label>
                            <select id="tone" name="tone" value={formData.tone} onChange={e => setFormData(p => ({...p, tone: e.target.value}))} className={formFieldClasses}>
                                {toneOptions.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                        <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                             {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                            {isLoading ? 'Adjusting...' : 'Adjust Tone'}
                        </button>
                    </form>
                </div>

                <div>
                    {isLoading && <Loader />}
                    {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                    
                    {!isLoading && results.length > 0 && (
                        <div className="space-y-4">
                            {results.map((result, index) => (
                                 <ResultCard 
                                    key={index} 
                                    result={result}
                                    onCopy={() => handleCopy(result.adjustedText)}
                                    isCopied={copiedText === result.adjustedText}
                                />
                            ))}
                        </div>
                    )}

                    {!isLoading && results.length === 0 && !error && (
                        <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200 sticky top-24">
                            <h3 className="text-xl font-medium text-slate-700">Ready to match your brand voice?</h3>
                            <p className="text-slate-500 mt-2">Enter your text and select a new tone to get started.</p>
                        </div>
                    )}
                </div>
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default ContentToneAdjuster;
