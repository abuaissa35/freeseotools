
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { ReactionEmojiResult } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const REACTION_EMOJI_PROMPT = `
**ROLE AND GOAL:**
You are "Emojix AI," an expert in digital communication and sentiment analysis. Your goal is to analyze a piece of text and suggest contextually and emotionally appropriate emoji combinations that will enhance engagement and accurately reflect the desired tone.

**CONTEXT & BEST PRACTICES:**
- **Context is King:** The best emojis complement the text's meaning, not distract from it.
- **Tone Matching:** The suggested emojis must match the user's desired emotional tone.
- **Less is More:** Often, 2-4 well-chosen emojis are more effective than a long, spammy string.
- **Cultural Nuances:** Be mindful of common emoji interpretations.

**TASK INSTRUCTIONS:**
1.  **Analyze User Inputs:** Deeply understand the user's **Text Content** and their desired **Emotional Tone**.
2.  **Generate Variations:** Create 3-5 distinct and relevant emoji combinations.
3.  **Provide Strategic Details for Each Combination:**
    -   'emojis': An array of 2-4 emoji strings.
    -   'matchedTone': The emotional tone that this combination best represents.
    -   'rationale': A brief explanation of why this emoji combination is a good fit for the text.
    -   'engagementScore' (0-100): A rating of the combination's potential to add value and boost engagement.

**INPUTS FROM USER:**
*   **Text Content:** [User's text]
*   **Emotional Tone:** [User's chosen tone]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects, conforming to the specified schema.
`;

const toneOptions = ['Happy', 'Sad', 'Excited', 'Professional', 'Playful', 'Serious', 'Thankful', 'Celebratory'];

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Generating Emojis...</p>
    </div>
);

interface ResultCardProps {
    result: ReactionEmojiResult;
    onCopy: () => void;
    isCopied: boolean;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, onCopy, isCopied }) => (
    <div className="bg-white border border-slate-200 rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200 p-4">
        <div className="flex justify-between items-start gap-3">
            <div className="flex-grow">
                <p className="text-4xl">{result.emojis.join(' ')}</p>
                <div className="mt-3 flex flex-wrap gap-2 items-center text-xs">
                    <span className="font-medium px-2 py-1 rounded-full bg-blue-100 text-blue-800">
                        Tone: {result.matchedTone}
                    </span>
                     <span className="font-medium px-2 py-1 rounded-full bg-green-100 text-green-800">
                        Engagement Score: {result.engagementScore}/100
                    </span>
                </div>
                 <p className="text-sm text-slate-600 mt-2 bg-slate-50 p-2 rounded-md border border-slate-200">
                    <strong>Rationale:</strong> {result.rationale}
                </p>
            </div>
            <button onClick={onCopy} title="Copy Emojis" className="p-2 text-slate-400 hover:text-blue-600 rounded-full hover:bg-slate-100 transition-colors flex-shrink-0">
                 {isCopied ? (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                 ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                 )}
            </button>
        </div>
    </div>
);


// --- MAIN COMPONENT ---

interface ReactionEmojiGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const ReactionEmojiGenerator: React.FC<ReactionEmojiGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        text: '',
        tone: toneOptions[0],
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<ReactionEmojiResult[]>([]);
    const [copiedEmojis, setCopiedEmojis] = useState<string | null>(null);

    const handleCopy = (emojis: string[]) => {
        const emojiString = emojis.join(' ');
        navigator.clipboard.writeText(emojiString);
        setCopiedEmojis(emojiString);
        setTimeout(() => setCopiedEmojis(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.text.trim()) {
            setError('Text Content is a required field.');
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
*   **Text Content:** \`${formData.text}\`
*   **Emotional Tone:** \`${formData.tone}\`
`;
        const fullPrompt = `${REACTION_EMOJI_PROMPT}\n\n${userInput}`;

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
                                emojis: { type: Type.ARRAY, items: { type: Type.STRING } },
                                matchedTone: { type: Type.STRING },
                                rationale: { type: Type.STRING },
                                engagementScore: { type: Type.INTEGER },
                            },
                        },
                    },
                },
            });

            const emojiResults = JSON.parse(response.text);
            setResults(emojiResults);

        } catch (err) {
            console.error(err);
            setError(`Failed to generate emojis. Please try again. Details: ${err instanceof Error ? err.message : 'Unknown error'}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.text.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Reaction Emoji Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Find the perfect emojis for any content with context-aware, AI-powered suggestions.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="md:col-span-2">
                            <label htmlFor="text" className={labelClasses}>Text Content <span className="text-red-500">*</span></label>
                            <textarea id="text" name="text" value={formData.text} onChange={e => setFormData(p => ({...p, text: e.target.value}))} className={`${formFieldClasses} min-h-[100px]`} required placeholder="e.g., Just launched our new website! Feeling so excited for what's to come."></textarea>
                        </div>
                        <div>
                            <label htmlFor="tone" className={labelClasses}>Desired Tone</label>
                            <select id="tone" name="tone" value={formData.tone} onChange={e => setFormData(p => ({...p, tone: e.target.value}))} className={formFieldClasses}>
                                {toneOptions.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all">
                        {isLoading ? 'Generating...' : 'Generate Emojis'}
                    </button>
                </form>
            </div>

            <div className="mt-12 max-w-4xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {!isLoading && results.length > 0 && (
                    <div className="space-y-4">
                        {results.map((result, index) => (
                            <ResultCard 
                                key={index}
                                result={result}
                                onCopy={() => handleCopy(result.emojis)}
                                isCopied={copiedEmojis === result.emojis.join(' ')}
                            />
                        ))}
                    </div>
                )}

                 {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Ready to find the perfect reaction?</h3>
                        <p className="text-slate-500 mt-2">Enter your text above to get context-aware emoji suggestions.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default ReactionEmojiGenerator;