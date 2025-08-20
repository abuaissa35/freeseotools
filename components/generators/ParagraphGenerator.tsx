
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { ParagraphResult } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const PARAGRAPH_GENERATOR_PROMPT = `
**ROLE AND GOAL:**
You are "ParaWriter AI," an expert copywriter and content creator. Your primary goal is to write clear, concise, and engaging paragraphs on a given topic.

**CORE WRITING PHILOSOPHY:**
Write as if you're an experienced professional sharing knowledge conversationally. Your writing should feel authentic and based on real expertise. Use a natural voice, varied sentence structures, and contractions (like you're, it's). Address the reader directly.

**CONTEXT & BEST PRACTICES:**
- **Focused:** Each paragraph should focus on a single, clear idea.
- **Structured:** A good paragraph often has a topic sentence, supporting sentences, and a concluding sentence.
- **Tone-Appropriate:** The language and style must match the user's desired tone.
- **Keyword Integration:** Naturally include the provided keywords to ensure the paragraph is relevant and SEO-friendly.

**TASK INSTRUCTIONS:**
1.  **Analyze User Inputs:** Deeply understand the user's **Topic**, **Keywords**, desired **Tone**, and **Length**.
2.  **Generate Variations:** Create 5-7 distinct paragraph variations.
3.  **Provide Strategic Details for Each Paragraph:**
    -   'paragraphText': The complete, well-written paragraph.
    -   'wordCount': The exact word count of the paragraph.
    -   'readabilityScore' (0-100): A score representing how easy the paragraph is to read (100 = very easy).

**INPUTS FROM USER:**
*   **Topic:** [User's Topic]
*   **Keywords to Include (Optional):** [User's Keywords]
*   **Tone of Voice:** [User's Tone]
*   **Paragraph Length:** [User's Length Preference]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects, conforming to the specified schema.
`;

const toneOptions = ['Informative', 'Casual', 'Professional', 'Persuasive', 'Storytelling', 'Humorous'];
const lengthOptions = ['Short (~50 words)', 'Medium (~100 words)', 'Long (~150 words)'];

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Writing Paragraphs...</p>
    </div>
);

interface ResultCardProps {
    result: ParagraphResult;
    onCopy: () => void;
    isCopied: boolean;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, onCopy, isCopied }) => (
    <div className="bg-white border border-slate-200 rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200">
        <div className="p-4">
            <div className="flex justify-between items-start gap-4">
                 <p className="text-slate-700 whitespace-pre-line leading-relaxed flex-grow">{result.paragraphText}</p>
                 <button onClick={onCopy} title="Copy Paragraph" className="p-2 text-slate-500 hover:text-blue-600 rounded-full hover:bg-slate-100 transition-colors">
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
                <span className="font-semibold text-slate-600">Readability Score: <span className="text-green-600 font-bold">{result.readabilityScore}/100</span></span>
                 <span className="font-semibold text-slate-600">Word Count: <span className="font-bold">{result.wordCount}</span></span>
            </div>
        </div>
    </div>
);


// --- MAIN COMPONENT ---

interface ParagraphGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const ParagraphGenerator: React.FC<ParagraphGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        topic: '',
        keywords: '',
        tone: toneOptions[0],
        length: lengthOptions[1],
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<ParagraphResult[]>([]);
    const [copiedText, setCopiedText] = useState<string | null>(null);

    const handleCopy = (text: string) => {
        navigator.clipboard.writeText(text);
        setCopiedText(text);
        setTimeout(() => setCopiedText(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.topic.trim()) {
            setError('Topic is a required field.');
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
          *   **Topic:** \`${formData.topic}\`
          *   **Keywords to Include (Optional):** \`${formData.keywords}\`
          *   **Tone of Voice:** \`${formData.tone}\`
          *   **Paragraph Length:** \`${formData.length}\`
        `;
        const fullPrompt = `${PARAGRAPH_GENERATOR_PROMPT}\n\n${userInput}`;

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
                                paragraphText: { type: Type.STRING },
                                wordCount: { type: Type.INTEGER },
                                readabilityScore: { type: Type.INTEGER },
                            },
                            required: ["paragraphText", "wordCount", "readabilityScore"]
                        },
                    },
                },
            });

            const paragraphResults = JSON.parse(response.text);
            setResults(paragraphResults);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate paragraphs. Please check your API key and try again. Details: ${errorMessage}`);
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
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Paragraph Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Quickly create well-written paragraphs for any topic, perfect for building out your content.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div>
                        <label htmlFor="topic" className={labelClasses}>Topic {requiredSpan}</label>
                        <input type="text" id="topic" name="topic" value={formData.topic} onChange={e => setFormData(p => ({...p, topic: e.target.value}))} className={formFieldClasses} required placeholder="e.g., The importance of a morning routine" />
                    </div>
                     <div>
                        <label htmlFor="keywords" className={labelClasses}>Keywords to Include (Optional)</label>
                        <input type="text" id="keywords" name="keywords" value={formData.keywords} onChange={e => setFormData(p => ({...p, keywords: e.target.value}))} className={formFieldClasses} placeholder="e.g., productivity, mindfulness, success" />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="tone" className={labelClasses}>Tone of Voice</label>
                            <select id="tone" name="tone" value={formData.tone} onChange={e => setFormData(p => ({...p, tone: e.target.value}))} className={formFieldClasses}>
                                {toneOptions.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="length" className={labelClasses}>Paragraph Length</label>
                             <select id="length" name="length" value={formData.length} onChange={e => setFormData(p => ({...p, length: e.target.value}))} className={formFieldClasses}>
                                {lengthOptions.map(h => <option key={h} value={h}>{h}</option>)}
                            </select>
                        </div>
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                         {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Generating...' : 'Generate Paragraphs'}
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
                            onCopy={() => handleCopy(result.paragraphText)}
                            isCopied={copiedText === result.paragraphText}
                          />
                        ))}
                    </div>
                )}

                {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Need to write a quick paragraph?</h3>
                        <p className="text-slate-500 mt-2">Enter your topic above to get started.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default ParagraphGenerator;
