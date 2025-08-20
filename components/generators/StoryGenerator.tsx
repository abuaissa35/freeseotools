// components/generators/StoryGenerator.tsx
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { StoryResult } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';
import SimpleMarkdownRenderer from '../SimpleMarkdownRenderer';

const STORY_GENERATOR_PROMPT = `
**ROLE AND GOAL:**
You are "NarrateAI," an expert Brand Storyteller and Narrative Designer. Your goal is to create compelling, emotionally resonant narratives for business and marketing purposes, using proven story frameworks.

**STORY FRAMEWORK TEMPLATES:**
- **Hero's Journey:** Classic arc where the protagonist goes on an adventure, wins a victory, and comes home transformed.
- **Problem-Solution:** Clearly defines a challenge and presents the solution in a satisfying way.
- **Before-After:** Shows a clear transformation, contrasting the state before a solution with the state after.
- **Customer Success:** Tells the real-world story of how a customer achieved their goals.

**TASK INSTRUCTIONS:**
1.  **Analyze Inputs:** Deeply understand the user's **Core Message**, **Protagonist**, **Conflict**, desired **Framework**, and **Tone**.
2.  **Generate a Complete Story:** Based on the chosen framework, write a complete narrative.
3.  **Provide Strategic Details:**
    -   'title': A compelling title for the story.
    -   'framework': The framework used.
    -   'storyContent': The full story, formatted with Markdown for readability (e.g., ## for headings, * for emphasis).
    -   'emotionalArcAnalysis': A brief analysis of the story's emotional journey for the reader (e.g., "Starts with empathy for the struggle, builds hope with the solution, and ends with a feeling of triumph and inspiration.").

**INPUTS FROM USER:**
*   **Core Message/Takeaway:** [User's Message]
*   **Protagonist/Hero (Your Customer/Brand):** [User's Protagonist]
*   **The Conflict/Challenge They Faced:** [User's Conflict]
*   **Story Framework:** [User's chosen Framework]
*   **Tone of Voice:** [User's chosen Tone]

**OUTPUT FORMAT:**
You MUST provide your response as a single JSON object conforming to the specified schema.
`;

const frameworks = ['Hero\'s Journey', 'Problem-Solution', 'Before-After', 'Customer Success'];
const tones = ['Inspirational', 'Professional', 'Casual', 'Data-Driven', 'Empathetic'];

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10 h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Generating Story...</p>
    </div>
);

interface StoryGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const StoryGenerator: React.FC<StoryGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        coreMessage: '',
        protagonist: '',
        conflict: '',
        framework: frameworks[0],
        tone: tones[0],
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<StoryResult | null>(null);
    const [copied, setCopied] = useState(false);

    const formatStoryForCopy = (story: StoryResult): string => {
        return `# ${story.title}\n\n${story.storyContent}`;
    };

    const handleCopy = () => {
        if (results) {
            navigator.clipboard.writeText(formatStoryForCopy(results));
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.coreMessage.trim() || !formData.protagonist.trim() || !formData.conflict.trim()) {
            setError('Please fill out all required fields.');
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
*   **Core Message/Takeaway:** \`${formData.coreMessage}\`
*   **Protagonist/Hero (Your Customer/Brand):** \`${formData.protagonist}\`
*   **The Conflict/Challenge They Faced:** \`${formData.conflict}\`
*   **Story Framework:** \`${formData.framework}\`
*   **Tone of Voice:** \`${formData.tone}\`
`;
        const fullPrompt = `${STORY_GENERATOR_PROMPT}\n\n${userInput}`;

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
                            title: { type: Type.STRING },
                            framework: { type: Type.STRING },
                            storyContent: { type: Type.STRING },
                            emotionalArcAnalysis: { type: Type.STRING },
                        },
                    },
                },
            });

            const storyResult = JSON.parse(response.text);
            setResults(storyResult);

        } catch (err) {
            console.error(err);
            setError(`Failed to generate story. Please try again. Details: ${err instanceof Error ? err.message : 'Unknown error'}`);
        } finally {
            setIsLoading(false);
        }
    };

    const isFormIncomplete = !formData.coreMessage.trim() || !formData.protagonist.trim() || !formData.conflict.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Story Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Create compelling narratives for your brand using proven storytelling frameworks.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-1">
                    <form onSubmit={handleSubmit} className="sticky top-24 space-y-4 bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <h2 className="text-xl font-bold text-slate-800">Story Elements</h2>
                        <div>
                            <label htmlFor="coreMessage" className={labelClasses}>Core Message / Takeaway {requiredSpan}</label>
                            <textarea id="coreMessage" name="coreMessage" value={formData.coreMessage} onChange={e => setFormData(p => ({...p, coreMessage: e.target.value}))} className={formFieldClasses} required rows={3} placeholder="e.g., Our software helps teams double their productivity."></textarea>
                        </div>
                         <div>
                            <label htmlFor="protagonist" className={labelClasses}>Protagonist / Hero {requiredSpan}</label>
                            <input type="text" id="protagonist" name="protagonist" value={formData.protagonist} onChange={e => setFormData(p => ({...p, protagonist: e.target.value}))} className={formFieldClasses} required placeholder="e.g., A busy project manager" />
                        </div>
                        <div>
                            <label htmlFor="conflict" className={labelClasses}>The Conflict / Challenge {requiredSpan}</label>
                            <textarea id="conflict" name="conflict" value={formData.conflict} onChange={e => setFormData(p => ({...p, conflict: e.target.value}))} className={formFieldClasses} required rows={3} placeholder="e.g., Drowning in emails and missed deadlines."></textarea>
                        </div>
                         <div>
                            <label htmlFor="framework" className={labelClasses}>Story Framework</label>
                            <select id="framework" name="framework" value={formData.framework} onChange={e => setFormData(p => ({...p, framework: e.target.value}))} className={formFieldClasses}>
                                {frameworks.map(f => <option key={f} value={f}>{f}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="tone" className={labelClasses}>Tone of Voice</label>
                            <select id="tone" name="tone" value={formData.tone} onChange={e => setFormData(p => ({...p, tone: e.target.value}))} className={formFieldClasses}>
                                {tones.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                        <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all">
                            {isLoading ? 'Generating...' : 'Generate Story'}
                        </button>
                    </form>
                </div>

                <div className="lg:col-span-2">
                     {isLoading && <Loader />}
                    {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                    
                    {results && (
                        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                            <div className="flex justify-between items-center mb-4">
                                <h2 className="text-2xl font-bold text-slate-900">{results.title}</h2>
                                <button onClick={handleCopy} className="text-sm font-semibold text-blue-600 hover:underline">{copied ? 'Copied!' : 'Copy Story'}</button>
                            </div>
                            <div className="prose prose-slate max-w-none prose-h2:text-slate-800 prose-p:text-slate-700">
                                <SimpleMarkdownRenderer content={results.storyContent} />
                            </div>
                            <div className="mt-6 p-4 bg-slate-50 rounded-md border border-slate-200">
                                <h3 className="font-bold text-slate-700">Emotional Arc Analysis</h3>
                                <p className="text-sm text-slate-600 italic mt-1">{results.emotionalArcAnalysis}</p>
                            </div>
                        </div>
                    )}
                    
                    {!isLoading && !results && !error && (
                        <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200 sticky top-24">
                            <h3 className="text-xl font-medium text-slate-700">Ready to tell a great story?</h3>
                            <p className="text-slate-500 mt-2">Fill out your story elements on the left to begin.</p>
                        </div>
                    )}
                </div>
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default StoryGenerator;
