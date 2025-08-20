
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { ContentExpansionResult } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const CONTENT_EXPANDER_PROMPT = `
**ROLE AND GOAL:**
You are "ElaborateAI," an expert copywriter and content developer. Your primary goal is to take a brief piece of text (a paragraph, bullet points, or an outline) and expand it into a more comprehensive, detailed, and engaging piece of content, while meticulously maintaining the original intent, style, and voice.

**CONTEXT & BEST PRACTICES:**
- **Maintain Core Message:** The expanded content must stay true to the original text's core message. Do not introduce unrelated topics.
- **Add Value:** Expansion is not just about adding words. It's about adding relevant details, examples, explanations, and smoother transitions.
- **Incorporate Keywords:** Naturally weave in the provided keywords to enhance the topic's depth and SEO value.
- **Match Tone & Length:** Adhere strictly to the user's desired tone and target length.

**TASK INSTRUCTIONS:**
1.  **Analyze Inputs:** Deeply understand the user's **Original Text**, the **Keywords to Include**, the desired **Tone**, and the **Expansion Goal**.
2.  **Generate Expanded Content:** Rewrite and expand the original text to create a single, cohesive piece of content.
3.  **Ensure Quality:** The final text should be well-written, grammatically correct, and logically structured.

**INPUTS FROM USER:**
*   **Original Text:** [User's original content]
*   **Keywords to Include (Optional):** [User's keywords, comma-separated]
*   **Expansion Goal (Length):** [User's desired length, e.g., "2x", "3x", "a full paragraph"]
*   **Tone of Voice:** [User's chosen tone]

**OUTPUT FORMAT:**
You MUST provide your response as a single JSON object with one key: "expandedContent", which holds the final expanded text as a string.
`;

const toneOptions = ['Professional', 'Casual', 'Informative', 'Persuasive', 'Storytelling', 'Humorous'];
const lengthOptions = ['Double the length (2x)', 'Triple the length (3x)', 'Expand to a full paragraph (~150 words)', 'Expand to a detailed section (~300 words)'];

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Expanding Content...</p>
    </div>
);

// --- MAIN COMPONENT ---

interface ContentExpanderToolProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const ContentExpanderTool: React.FC<ContentExpanderToolProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        originalText: '',
        keywords: '',
        length: lengthOptions[0],
        tone: toneOptions[0],
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<ContentExpansionResult | null>(null);
    const [copied, setCopied] = useState(false);

    const handleCopy = () => {
        if (!results) return;
        navigator.clipboard.writeText(results.expandedContent);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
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
          *   **Keywords to Include (Optional):** \`${formData.keywords}\`
          *   **Expansion Goal (Length):** \`${formData.length}\`
          *   **Tone of Voice:** \`${formData.tone}\`
        `;
        const fullPrompt = `${CONTENT_EXPANDER_PROMPT}\n\n${userInput}`;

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
                            expandedContent: { type: Type.STRING },
                        },
                        required: ["expandedContent"]
                    },
                },
            });

            const expansionResult = JSON.parse(response.text);
            setResults(expansionResult);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to expand content. Please check your API key and try again. Details: ${errorMessage}`);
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
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Content Expander</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Transform short sentences or bullet points into comprehensive and engaging paragraphs.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div>
                    <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 rounded-xl border border-slate-200 shadow-lg sticky top-24">
                        <div>
                            <label htmlFor="originalText" className={labelClasses}>Original Text {requiredSpan}</label>
                            <textarea id="originalText" name="originalText" value={formData.originalText} onChange={e => setFormData(p => ({...p, originalText: e.target.value}))} className={formFieldClasses} required rows={6} placeholder="Enter your short text, bullet points, or outline here..."></textarea>
                        </div>
                        <div>
                           <label htmlFor="keywords" className={labelClasses}>Keywords to Include (Optional)</label>
                           <input type="text" id="keywords" name="keywords" value={formData.keywords} onChange={e => setFormData(p => ({...p, keywords: e.target.value}))} className={formFieldClasses} placeholder="e.g., SEO, user engagement, content strategy" />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="length" className={labelClasses}>Expansion Goal</label>
                                <select id="length" name="length" value={formData.length} onChange={e => setFormData(p => ({...p, length: e.target.value}))} className={formFieldClasses}>
                                    {lengthOptions.map(t => <option key={t} value={t}>{t}</option>)}
                                </select>
                            </div>
                             <div>
                                <label htmlFor="tone" className={labelClasses}>Tone of Voice</label>
                                <select id="tone" name="tone" value={formData.tone} onChange={e => setFormData(p => ({...p, tone: e.target.value}))} className={formFieldClasses}>
                                    {toneOptions.map(t => <option key={t} value={t}>{t}</option>)}
                                </select>
                            </div>
                        </div>
                        <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                             {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                            {isLoading ? 'Expanding...' : 'Expand Content'}
                        </button>
                    </form>
                </div>

                <div>
                    {isLoading && <Loader />}
                    {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                    
                    {results && (
                         <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                            <div className="flex justify-between items-center mb-4">
                                <h2 className="text-xl font-bold text-slate-900">Expanded Content</h2>
                                <button onClick={handleCopy} className="text-sm font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1.5 transition-colors">
                                    {copied ? 'Copied!' : 'Copy'}
                                </button>
                            </div>
                            <div className="prose prose-slate max-w-none text-slate-700 whitespace-pre-line leading-relaxed bg-slate-50 p-4 rounded-md">
                                {results.expandedContent}
                            </div>
                        </div>
                    )}

                    {!isLoading && !results && !error && (
                        <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200 sticky top-24">
                            <h3 className="text-xl font-medium text-slate-700">Ready to add more detail?</h3>
                            <p className="text-slate-500 mt-2">Enter your content on the left to expand it into a richer piece.</p>
                        </div>
                    )}
                </div>
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default ContentExpanderTool;
