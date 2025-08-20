
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { BulletPointResult } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const BULLET_POINT_GENERATOR_PROMPT = `
**ROLE AND GOAL:**
You are "PointPerfect AI," an expert copy editor and content strategist. Your goal is to transform blocks of text into clear, concise, and scannable bullet points.

**CONTEXT & BEST PRACTICES:**
- **Clarity:** Each bullet point should represent a single, distinct idea.
- **Conciseness:** Keep points brief and to the point.
- **Action-Oriented:** Start with a verb when possible, especially for actionable lists.
- **Strategic Focus:** The style of the bullet points should match the user's intended goal.

**TASK INSTRUCTIONS:**
1.  **Analyze Inputs:** Read the user's **Text to Convert** and understand the desired **List Style**.
2.  **Extract Key Information:** Identify the most important pieces of information from the text.
3.  **Generate Variations:** Create 3-5 distinct bullet point list variations. Each variation should have a different strategic focus or title that aligns with the user's chosen style.
4.  **Provide Structured Output:** For each variation, you MUST provide:
    -   'title': A clear, descriptive title for the bullet point list (e.g., "Key Takeaways," "Actionable Steps").
    -   'points': An array of strings, where each string is a single bullet point.

**INPUTS FROM USER:**
*   **Text to Convert:** [User's text block]
*   **List Style:** [User's chosen style]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects, conforming to the specified schema.
`;

const listStyles = ['Key Takeaways', 'Actionable Steps', 'Main Features', 'Pros and Cons', 'Simplified Summary'];

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Generating Bullet Points...</p>
    </div>
);

interface ResultCardProps {
    result: BulletPointResult;
    onCopy: () => void;
    isCopied: boolean;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, onCopy, isCopied }) => (
    <div className="bg-white border border-slate-200 rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200">
        <div className="p-4">
            <div className="flex justify-between items-center mb-3">
                 <h3 className="text-lg font-bold text-slate-800">{result.title}</h3>
                 <button onClick={onCopy} title="Copy List" className="p-2 text-slate-500 hover:text-blue-600 rounded-full hover:bg-slate-100 transition-colors">
                     {isCopied ? (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                     ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                     )}
                </button>
            </div>
            <ul className="list-disc list-inside space-y-2 text-slate-700">
                {result.points.map((point, index) => (
                    <li key={index}>{point}</li>
                ))}
            </ul>
        </div>
    </div>
);


// --- MAIN COMPONENT ---

interface BulletPointGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const BulletPointGenerator: React.FC<BulletPointGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        text: '',
        style: listStyles[0],
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<BulletPointResult[]>([]);
    const [copiedList, setCopiedList] = useState<string | null>(null);

    const handleCopy = (list: BulletPointResult) => {
        const textToCopy = `${list.title}\n${list.points.map(p => `- ${p}`).join('\n')}`;
        navigator.clipboard.writeText(textToCopy);
        setCopiedList(list.title);
        setTimeout(() => setCopiedList(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.text.trim()) {
            setError('Text to Convert is a required field.');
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
          *   **Text to Convert:** \`${formData.text}\`
          *   **List Style:** \`${formData.style}\`
        `;
        const fullPrompt = `${BULLET_POINT_GENERATOR_PROMPT}\n\n${userInput}`;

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
                                title: { type: Type.STRING },
                                points: { type: Type.ARRAY, items: { type: Type.STRING } },
                            },
                            required: ["title", "points"]
                        },
                    },
                },
            });

            const listResults = JSON.parse(response.text);
            setResults(listResults);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate bullet points. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.text.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Bullet Point Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Instantly convert paragraphs and long text into clear, concise bullet points.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div>
                    <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 rounded-xl border border-slate-200 shadow-lg sticky top-24">
                        <div>
                            <label htmlFor="text" className={labelClasses}>Text to Convert {requiredSpan}</label>
                            <textarea id="text" name="text" value={formData.text} onChange={e => setFormData(p => ({...p, text: e.target.value}))} className={formFieldClasses} required rows={10} placeholder="Paste your paragraph or block of text here..."></textarea>
                        </div>
                        <div>
                            <label htmlFor="style" className={labelClasses}>List Style</label>
                            <select id="style" name="style" value={formData.style} onChange={e => setFormData(p => ({...p, style: e.target.value}))} className={formFieldClasses}>
                                {listStyles.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                        <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                             {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                            {isLoading ? 'Generating...' : 'Generate Bullet Points'}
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
                                    onCopy={() => handleCopy(result)}
                                    isCopied={copiedList === result.title}
                                />
                            ))}
                        </div>
                    )}

                    {!isLoading && results.length === 0 && !error && (
                        <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200 sticky top-24">
                            <h3 className="text-xl font-medium text-slate-700">Ready to make your content scannable?</h3>
                            <p className="text-slate-500 mt-2">Enter your text on the left to convert it into bullet points.</p>
                        </div>
                    )}
                </div>
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default BulletPointGenerator;
