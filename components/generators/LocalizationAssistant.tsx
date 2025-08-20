import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { LocalizationResult } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const LOCALIZATION_PROMPT = `
**ROLE AND GOAL:**
You are "LingoAdapt AI," an expert localization and internationalization specialist. Your goal is to adapt a piece of content for a specific language and region, going beyond simple translation to include cultural nuances, formatting, and region-specific context.

**TASK INSTRUCTIONS:**
1.  **Analyze Inputs:** Deeply understand the user's **Original Text**, the target **Language**, and the target **Region**.
2.  **Translate & Adapt:** Generate the 'localizedText' by translating and adapting the original content. This includes:
    -   Translating the text accurately.
    -   Adjusting idioms, cultural references, and examples to be relevant to the target region.
    -   Converting currency, units of measurement, and date/time formats.
    -   Considering local SEO keywords where applicable.
3.  **Provide Detailed Notes:** Create an array of 'notes' explaining the key changes made. For each note, provide:
    -   'changeType': The category of the change ('Translation', 'Cultural Adaptation', 'Formatting', 'Legal', 'Sensitivity').
    -   'original': The original text snippet.
    -   'localized': The new, localized text snippet.
    -   'reasoning': A clear explanation for why the change was made.

**INPUTS FROM USER:**
*   **Original Text:** [User's text]
*   **Target Language:** [User's chosen language]
*   **Target Region:** [User's chosen region]
*   **Context (Optional):** [User's context, e.g., "This is for an e-commerce product page"]

**OUTPUT FORMAT:**
You MUST provide your response as a single JSON object conforming to the specified schema.
`;

const languages = ['English', 'Spanish', 'French', 'German', 'Japanese', 'Chinese (Simplified)', 'Italian', 'Portuguese', 'Russian', 'Arabic'];
const regions = ['United States', 'United Kingdom', 'Canada', 'Australia', 'Mexico', 'Spain', 'France', 'Germany', 'Japan', 'China', 'Brazil'];

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Localizing Content...</p>
    </div>
);

interface LocalizationAssistantProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const LocalizationAssistant: React.FC<LocalizationAssistantProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        originalText: '',
        language: languages[1],
        region: regions[5],
        context: '',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<LocalizationResult | null>(null);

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
*   **Target Language:** \`${formData.language}\`
*   **Target Region:** \`${formData.region}\`
*   **Context (Optional):** \`${formData.context}\`
`;
        const fullPrompt = `${LOCALIZATION_PROMPT}\n\n${userInput}`;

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
                            localizedText: { type: Type.STRING },
                            notes: {
                                type: Type.ARRAY,
                                items: {
                                    type: Type.OBJECT,
                                    properties: {
                                        changeType: { type: Type.STRING },
                                        original: { type: Type.STRING },
                                        localized: { type: Type.STRING },
                                        reasoning: { type: Type.STRING },
                                    }
                                }
                            }
                        },
                    },
                },
            });

            const localizationResult = JSON.parse(response.text);
            setResults(localizationResult);

        } catch (err) {
            console.error(err);
            setError(`Failed to localize content. Please try again. Details: ${err instanceof Error ? err.message : 'Unknown error'}`);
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
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Localization Assistant</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Adapt your content for global audiences with culturally-aware translations and formatting.</p>
            </header>
            
            <div className="max-w-7xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                         <div>
                            <label htmlFor="originalText" className={labelClasses}>Original Text <span className="text-red-500">*</span></label>
                            <textarea id="originalText" name="originalText" value={formData.originalText} onChange={e => setFormData(p => ({...p, originalText: e.target.value}))} className={`${formFieldClasses} min-h-[150px]`} required placeholder="Enter the text to localize..."></textarea>
                        </div>
                        <div className="space-y-4">
                            <div>
                                <label htmlFor="language" className={labelClasses}>Target Language</label>
                                <select id="language" name="language" value={formData.language} onChange={e => setFormData(p => ({...p, language: e.target.value}))} className={formFieldClasses}>
                                    {languages.map(l => <option key={l} value={l}>{l}</option>)}
                                </select>
                            </div>
                            <div>
                                <label htmlFor="region" className={labelClasses}>Target Region</label>
                                <select id="region" name="region" value={formData.region} onChange={e => setFormData(p => ({...p, region: e.target.value}))} className={formFieldClasses}>
                                    {regions.map(r => <option key={r} value={r}>{r}</option>)}
                                </select>
                            </div>
                             <div>
                                <label htmlFor="context" className={labelClasses}>Context (Optional)</label>
                                <input id="context" name="context" value={formData.context} onChange={e => setFormData(p => ({...p, context: e.target.value}))} className={formFieldClasses} placeholder="e.g., E-commerce product description" />
                            </div>
                        </div>
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all">
                        {isLoading ? 'Localizing...' : 'Localize Content'}
                    </button>
                </form>

                <div className="mt-8">
                    {isLoading && <Loader />}
                    {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                    
                    {results && (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                                <h2 className="text-xl font-bold text-slate-900 mb-4">Localized Text</h2>
                                <p className="text-slate-700 whitespace-pre-line leading-relaxed bg-slate-50 p-4 rounded-md">{results.localizedText}</p>
                            </div>
                            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                                <h2 className="text-xl font-bold text-slate-900 mb-4">Localization Notes</h2>
                                <div className="space-y-3 max-h-[400px] overflow-y-auto">
                                {results.notes.map((note, index) => (
                                    <div key={index} className="border-l-4 border-blue-300 pl-3">
                                        <p className="font-semibold text-blue-800 text-sm">{note.changeType}</p>
                                        <p className="text-xs text-slate-500"><strong>Original:</strong> {note.original}</p>
                                        <p className="text-xs text-slate-700"><strong>Localized:</strong> {note.localized}</p>
                                        <p className="text-xs text-slate-600 italic mt-1">{note.reasoning}</p>
                                    </div>
                                ))}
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

export default LocalizationAssistant;
