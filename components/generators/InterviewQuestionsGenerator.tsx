
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { InterviewQuestionsResult, InterviewQuestionCategory } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const INTERVIEW_QUESTIONS_PROMPT = `
**ROLE AND GOAL:**
You are "Interviewer Pro AI," an expert journalist and podcast host. Your goal is to generate insightful, engaging, and well-structured interview questions based on user inputs. The questions should be designed to elicit compelling stories, deep insights, and valuable advice from the interviewee.

**CONTEXT & QUESTION CATEGORIES:**
A great interview has a narrative arc. You will structure questions into the following categories to create a natural flow:
- **"Opening & Background":** Questions to build rapport and establish the interviewee's background and expertise.
- **"Deep Dive & Process":** Questions that explore the core topic in-depth, focusing on the "how" and "why."
- **"Challenges & Lessons Learned":** Questions that uncover valuable stories of struggle and growth.
- **"Future & Advice":** Questions that look forward and offer actionable advice to the audience.
- **"Closing Questions":** Fun or reflective questions to end the interview on a high note.

**TASK INSTRUCTIONS:**
1.  **Analyze Inputs:** Deeply understand the **Interviewee**, their **Topic**, the **Interview Goal**, and the desired **Tone**.
2.  **Generate Questions:** Create 15-20 questions in total, distributed across the categories above.
3.  **Provide Strategic Details for Each Question:**
    -   'question': The specific question to ask.
    -   'rationale': A brief explanation of why this is a good question and what it aims to achieve.

**INPUTS FROM USER:**
*   **Interviewee's Name & Title:** [User's interviewee info]
*   **Topic/Field of Expertise:** [User's topic]
*   **Goal of the Interview:** [User's goal]
*   **Target Audience:** [User's audience]
*   **Tone of Questions:** [User's tone]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects. Each object represents a question category and must contain a 'categoryName' and an array of 'questions' objects, which in turn contain 'question' and 'rationale'.
`;

const toneOptions = ['In-depth & Probing', 'Casual & Conversational', 'Challenging & Contrarian', 'Inspirational & Story-driven', 'Technical & Specific'];
const goalOptions = ['Podcast Episode', 'Blog Post/Article', 'Video Interview', 'Internal Knowledge Sharing'];

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Generating Interview Questions...</p>
    </div>
);

const Section: React.FC<{ title: string; children: React.ReactNode; onCopy?: () => void; isCopied?: boolean; }> = ({ title, children, onCopy, isCopied }) => (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
        <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold text-slate-900">{title}</h2>
            {onCopy && (
                <button onClick={onCopy} title={`Copy ${title}`} className="text-sm font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1.5 transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                    {isCopied ? 'Copied!' : 'Copy'}
                </button>
            )}
        </div>
        <div className="space-y-4">
            {children}
        </div>
    </div>
);

interface InterviewQuestionsGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const InterviewQuestionsGenerator: React.FC<InterviewQuestionsGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        interviewee: '',
        topic: '',
        goal: goalOptions[0],
        audience: '',
        tone: toneOptions[0],
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<InterviewQuestionsResult>([]);
    const [copied, setCopied] = useState(false);

    const formatQuestionsForCopy = (categories: InterviewQuestionCategory[]): string => {
        return categories.map(category => {
            const questions = category.questions.map(q => `- ${q.question}`).join('\n');
            return `## ${category.categoryName}\n\n${questions}`;
        }).join('\n\n---\n\n');
    };

    const handleCopy = () => {
        if (!results || results.length === 0) return;
        const questionsText = formatQuestionsForCopy(results);
        navigator.clipboard.writeText(questionsText);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.interviewee.trim() || !formData.topic.trim()) {
            setError('Interviewee and Topic fields are required.');
            return;
        }

        if (!apiKey) {
            setError('API Key not found. Please set your Gemini API Key in the settings.');
            return;
        }

        setIsLoading(true);
        setError(null);
        setResults([]);

        const userInput = `**INPUTS FROM USER:**
*   **Interviewee's Name & Title:** \`${formData.interviewee}\`
*   **Topic/Field of Expertise:** \`${formData.topic}\`
*   **Goal of the Interview:** \`${formData.goal}\`
*   **Target Audience:** \`${formData.audience || 'General audience'}\`
*   **Tone of Questions:** \`${formData.tone}\``;
        
        const fullPrompt = `${INTERVIEW_QUESTIONS_PROMPT}\n\n${userInput}`;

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
                                questions: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { question: { type: Type.STRING }, rationale: { type: Type.STRING } } } }
                            }
                        }
                    }
                }
            });

            const pageContent = JSON.parse(response.text);
            setResults(pageContent);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate questions. Please try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };

    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Interview Questions Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Generate insightful questions to prepare for your next expert interview.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-1">
                    <form onSubmit={handleSubmit} className="sticky top-24 space-y-4 bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <div>
                            <label htmlFor="interviewee" className={labelClasses}>Interviewee's Name & Role {requiredSpan}</label>
                            <input type="text" id="interviewee" name="interviewee" value={formData.interviewee} onChange={e => setFormData(p => ({...p, interviewee: e.target.value}))} className={formFieldClasses} required placeholder="e.g., Jane Doe, CEO of Acme Inc." />
                        </div>
                        <div>
                            <label htmlFor="topic" className={labelClasses}>Topic / Field of Expertise {requiredSpan}</label>
                            <input type="text" id="topic" name="topic" value={formData.topic} onChange={e => setFormData(p => ({...p, topic: e.target.value}))} className={formFieldClasses} required placeholder="e.g., The future of Artificial Intelligence" />
                        </div>
                        <div>
                            <label htmlFor="goal" className={labelClasses}>Goal of the Interview</label>
                            <select id="goal" name="goal" value={formData.goal} onChange={e => setFormData(p => ({...p, goal: e.target.value}))} className={formFieldClasses}>
                                {goalOptions.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="audience" className={labelClasses}>Target Audience</label>
                            <input type="text" id="audience" name="audience" value={formData.audience} onChange={e => setFormData(p => ({...p, audience: e.target.value}))} className={formFieldClasses} placeholder="e.g., Tech entrepreneurs" />
                        </div>
                        <div>
                            <label htmlFor="tone" className={labelClasses}>Tone of Questions</label>
                            <select id="tone" name="tone" value={formData.tone} onChange={e => setFormData(p => ({...p, tone: e.target.value}))} className={formFieldClasses}>
                                {toneOptions.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                        <button type="submit" disabled={isLoading} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                             {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                            {isLoading ? 'Generating...' : 'Generate Questions'}
                        </button>
                    </form>
                </div>

                <div className="lg:col-span-2">
                    {isLoading && <Loader />}
                    {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                    
                    {results.length > 0 && (
                         <div className="space-y-6">
                             <div className="flex justify-between items-center">
                                <h2 className="text-2xl font-bold text-slate-800">Generated Questions</h2>
                                <button onClick={handleCopy} className="bg-blue-600 text-white font-semibold py-2 px-4 rounded-md hover:bg-blue-700 transition-colors text-sm flex items-center gap-2">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                                    {copied ? 'Copied!' : 'Copy All Questions'}
                                </button>
                            </div>
                            {results.map((category, i) => (
                                <Section key={i} title={category.categoryName}>
                                    {category.questions.map((q, qi) => (
                                        <div key={qi} className="py-2 border-b border-slate-100 last:border-b-0">
                                            <p className="font-semibold text-slate-800">{q.question}</p>
                                            <p className="text-xs text-slate-500 italic mt-1">{q.rationale}</p>
                                        </div>
                                    ))}
                                </Section>
                            ))}
                        </div>
                    )}

                    {!isLoading && results.length === 0 && !error && (
                        <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200 sticky top-24">
                            <h3 className="text-xl font-medium text-slate-700">Ready to conduct a great interview?</h3>
                            <p className="text-slate-500 mt-2">Fill out the form on the left to generate your questions.</p>
                        </div>
                    )}
                </div>
            </div>
             <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default InterviewQuestionsGenerator;
