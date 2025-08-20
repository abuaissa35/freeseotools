
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { AudienceQuestionCategory } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const AUDIENCE_QA_PROMPT = `
**ROLE AND GOAL:**
You are "EngageMaster AI," an expert event moderator and community manager. Your goal is to generate a comprehensive and strategically structured list of questions for an audience Q&A session, live stream, or AMA (Ask Me Anything).

**CONTEXT & QUESTION FLOW:**
A successful Q&A session has a natural flow. You will generate questions and categorize them to guide the conversation:
- **Opening Questions:** Light, rapport-building questions to warm up the speaker and audience.
- **Core Topic Deep Dive:** In-depth questions that explore the main subject matter.
- **Audience Participation Prompts:** Questions designed to be asked *to* the audience to boost interaction.
- **Future & Forward-Looking:** Questions that explore future trends, predictions, or upcoming projects.
- **Closing Questions:** Reflective or fun questions to end the session on a high note.

**TASK INSTRUCTIONS:**
1.  **Analyze User Inputs:** Deeply understand the **Event Topic**, the **Event Format**, and the desired **Question Type/Tone**.
2.  **Generate a Structured List:** Create 15-20 questions in total, distributed across the categories above.
3.  **Provide Strategic Details for Each Question:**
    -   'question': The specific question to ask.
    -   'category': The category from the list above that the question belongs to.
    -   'questionType': The style of the question (e.g., "Open-Ended," "Specific Data," "Opinion-Based," "Fun").
    -   'rationale': A brief explanation of why this question is effective and what it aims to achieve.

**INPUTS FROM USER:**
*   **Event Topic/Subject:** [User's Topic]
*   **Event Format:** [User's Format]
*   **Question Type/Tone:** [User's Tone]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects. Each object represents a question category and must contain a 'categoryName' and an array of 'questions'.
`;

const formats = ['Live Stream (e.g., YouTube, Twitch)', 'Webinar', 'AMA (Ask Me Anything)', 'Panel Discussion', 'Fireside Chat'];
const tones = ['Icebreaker & Fun', 'Intermediate Discussion', 'Deep Dive & Technical', 'Controversial & Provocative'];

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Generating Questions...</p>
    </div>
);

const Section: React.FC<{ title: string; children: React.ReactNode; }> = ({ title, children }) => (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
        <h2 className="text-xl font-bold text-slate-900 mb-4 border-b-2 border-blue-200 pb-2">{title}</h2>
        <div className="space-y-4">
            {children}
        </div>
    </div>
);

// --- MAIN COMPONENT ---
interface AudienceQAGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const AudienceQAGenerator: React.FC<AudienceQAGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        topic: '',
        format: formats[0],
        tone: tones[0],
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<AudienceQuestionCategory[]>([]);
    const [copiedQuestion, setCopiedQuestion] = useState<string | null>(null);

    const handleCopy = (question: string) => {
        navigator.clipboard.writeText(question);
        setCopiedQuestion(question);
        setTimeout(() => setCopiedQuestion(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.topic.trim()) {
            setError('Event Topic is a required field.');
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
*   **Event Topic/Subject:** \`${formData.topic}\`
*   **Event Format:** \`${formData.format}\`
*   **Question Type/Tone:** \`${formData.tone}\`
`;
        const fullPrompt = `${AUDIENCE_QA_PROMPT}\n\n${userInput}`;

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
                                categoryName: { type: Type.STRING },
                                questions: {
                                    type: Type.ARRAY,
                                    items: {
                                        type: Type.OBJECT,
                                        properties: {
                                            question: { type: Type.STRING },
                                            category: { type: Type.STRING },
                                            questionType: { type: Type.STRING },
                                            rationale: { type: Type.STRING },
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
            });

            const qaResults = JSON.parse(response.text);
            setResults(qaResults);

        } catch (err) {
            console.error(err);
            setError(`Failed to generate questions. Please try again. Details: ${err instanceof Error ? err.message : 'Unknown error'}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.topic.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Audience Q&A Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Generate engaging questions for your live events, AMAs, and webinars.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-1">
                    <form onSubmit={handleSubmit} className="sticky top-24 space-y-4 bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <h2 className="text-xl font-bold text-slate-800">Event Details</h2>
                        <div>
                            <label htmlFor="topic" className={labelClasses}>Event Topic / Subject {requiredSpan}</label>
                            <input type="text" id="topic" name="topic" value={formData.topic} onChange={e => setFormData(p => ({...p, topic: e.target.value}))} className={formFieldClasses} required placeholder="e.g., The Future of AI" />
                        </div>
                         <div>
                            <label htmlFor="format" className={labelClasses}>Event Format</label>
                            <select id="format" name="format" value={formData.format} onChange={e => setFormData(p => ({...p, format: e.target.value}))} className={formFieldClasses}>
                                {formats.map(f => <option key={f} value={f}>{f}</option>)}
                            </select>
                        </div>
                         <div>
                            <label htmlFor="tone" className={labelClasses}>Question Type / Tone</label>
                            <select id="tone" name="tone" value={formData.tone} onChange={e => setFormData(p => ({...p, tone: e.target.value}))} className={formFieldClasses}>
                                {tones.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                        <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all">
                            {isLoading ? 'Generating...' : 'Generate Questions'}
                        </button>
                    </form>
                </div>

                <div className="lg:col-span-2">
                    {isLoading && <Loader />}
                    {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                    
                    {results.length > 0 && (
                         <div className="space-y-6">
                            {results.map((category, i) => (
                                <Section key={i} title={category.categoryName}>
                                    {category.questions.map((q, qi) => (
                                        <div key={qi} className="py-2 border-b border-slate-100 last:border-b-0">
                                            <div className="flex justify-between items-start gap-2">
                                                <p className="font-semibold text-slate-800 flex-grow">{q.question}</p>
                                                <button onClick={() => handleCopy(q.question)} title="Copy Question" className="p-2 text-slate-400 hover:text-blue-600 rounded-full hover:bg-slate-100 transition-colors flex-shrink-0">
                                                    {copiedQuestion === q.question ? (
                                                        <i className="fa-solid fa-check text-green-500"></i>
                                                    ) : (
                                                        <i className="fa-solid fa-copy"></i>
                                                    )}
                                                </button>
                                            </div>
                                            <p className="text-xs text-slate-500 italic mt-1">{q.rationale}</p>
                                        </div>
                                    ))}
                                </Section>
                            ))}
                        </div>
                    )}

                    {!isLoading && results.length === 0 && !error && (
                        <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200 sticky top-24">
                            <h3 className="text-xl font-medium text-slate-700">Ready to host an engaging Q&A?</h3>
                            <p className="text-slate-500 mt-2">Fill out the form on the left to get started.</p>
                        </div>
                    )}
                </div>
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default AudienceQAGenerator;