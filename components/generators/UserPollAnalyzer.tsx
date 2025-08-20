
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { UserPollAnalysisResult } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const USER_POLL_ANALYZER_PROMPT = `
**ROLE AND GOAL:**
You are "Pollsights AI," an expert data analyst and content strategist. Your goal is to analyze the results of a user poll and provide a deep, actionable analysis that uncovers audience sentiment, key insights, and concrete next steps for content creation.

**CONTEXT & ANALYSIS FRAMEWORK:**
- **Overall Summary:** A high-level interpretation of the poll results. What is the main takeaway?
- **Sentiment Analysis:** An analysis of the tone and emotion in the user comments. Are they positive, negative, mixed? What are the key themes?
- **Audience Insights:** Deeper insights about the audience's preferences, pain points, or desires revealed by the poll. What did you learn about them?
- **Actionable Content Recommendations:** The most important section. Provide 3-5 specific, creative, and actionable content ideas that the user should create next based on the poll results. Each recommendation needs a title, format, and rationale.

**TASK INSTRUCTIONS:**
1.  **Analyze Inputs:** Read the user's **Poll Question**, the **Options & Results**, and any provided **Audience Comments**.
2.  **Generate a Full Analysis:** Provide a complete analysis covering all four sections described above.
3.  **Be Specific in Recommendations:** The content recommendations must be concrete (e.g., "Write a blog post titled 'The 5 Best X, According to You'", "Create an Instagram Reel comparing Option A and Option B").

**INPUTS FROM USER:**
*   **Poll Question:** [User's question]
*   **Options & Results:** [User's options and their results]
*   **Audience Comments (Optional):** [User's comments]

**OUTPUT FORMAT:**
You MUST provide your response as a single JSON object that strictly conforms to the specified schema.
`;

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Analyzing Poll Data...</p>
    </div>
);

const Section: React.FC<{ title: string; children: React.ReactNode; }> = ({ title, children }) => (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
        <h2 className="text-xl font-bold text-slate-900 mb-4">{title}</h2>
        <div className="prose prose-slate max-w-none prose-p:leading-relaxed prose-li:my-1">
            {children}
        </div>
    </div>
);

interface UserPollAnalyzerProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const UserPollAnalyzer: React.FC<UserPollAnalyzerProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        question: '',
        comments: '',
    });
    const [pollOptions, setPollOptions] = useState([{ option: '', result: '' }]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<UserPollAnalysisResult | null>(null);
    
    const handleOptionChange = (index: number, field: 'option' | 'result', value: string) => {
        const newOptions = [...pollOptions];
        newOptions[index][field] = value;
        setPollOptions(newOptions);
    };

    const addOption = () => setPollOptions([...pollOptions, { option: '', result: '' }]);
    const removeOption = (index: number) => setPollOptions(pollOptions.filter((_, i) => i !== index));

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.question.trim() || pollOptions.some(o => !o.option.trim())) {
            setError('Poll Question and all Option fields are required.');
            return;
        }

        if (!apiKey) {
            setError('API Key not found. Please set your Gemini API Key in the settings.');
            return;
        }

        setIsLoading(true);
        setError(null);
        setResults(null);
        
        const optionsAndResults = pollOptions.map(o => `${o.option}: ${o.result}`).join('\n');

        const userInput = `
**INPUTS FROM USER:**
*   **Poll Question:** \`${formData.question}\`
*   **Options & Results:** \n${optionsAndResults}\`
*   **Audience Comments (Optional):** \`${formData.comments}\`
`;
        const fullPrompt = `${USER_POLL_ANALYZER_PROMPT}\n\n${userInput}`;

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
                            overallSummary: { type: Type.STRING },
                            sentimentAnalysis: { type: Type.STRING },
                            audienceInsights: { type: Type.ARRAY, items: { type: Type.STRING } },
                            contentRecommendations: {
                                type: Type.ARRAY,
                                items: {
                                    type: Type.OBJECT,
                                    properties: {
                                        title: { type: Type.STRING },
                                        format: { type: Type.STRING },
                                        rationale: { type: Type.STRING },
                                    }
                                }
                            }
                        },
                    },
                },
            });

            const analysisResult = JSON.parse(response.text);
            setResults(analysisResult);

        } catch (err) {
            console.error(err);
            setError(`Failed to analyze poll. Please try again. Details: ${err instanceof Error ? err.message : 'Unknown error'}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.question.trim() || pollOptions.some(o => !o.option.trim());
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">User Poll Analyzer</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Get AI-powered insights and content recommendations from your poll results.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-1">
                    <form onSubmit={handleSubmit} className="sticky top-24 space-y-4 bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <h2 className="text-xl font-bold text-slate-800">Poll Data</h2>
                        <div>
                            <label htmlFor="question" className={labelClasses}>Poll Question <span className="text-red-500">*</span></label>
                            <textarea id="question" name="question" value={formData.question} onChange={e => setFormData(p => ({...p, question: e.target.value}))} className={formFieldClasses} required rows={2} placeholder="What's your favorite type of content?"></textarea>
                        </div>
                        <div>
                            <label className={labelClasses}>Options & Results <span className="text-red-500">*</span></label>
                            <div className="space-y-2">
                            {pollOptions.map((opt, index) => (
                                <div key={index} className="flex gap-2 items-center">
                                    <input value={opt.option} onChange={e => handleOptionChange(index, 'option', e.target.value)} className={formFieldClasses} placeholder={`Option ${index + 1}`} />
                                    <input value={opt.result} onChange={e => handleOptionChange(index, 'result', e.target.value)} className={`${formFieldClasses} w-24`} placeholder="e.g., 45%" />
                                    <button type="button" onClick={() => removeOption(index)} className="bg-red-100 text-red-600 h-9 w-9 rounded-md flex-shrink-0 hover:bg-red-200">&times;</button>
                                </div>
                            ))}
                            </div>
                            <button type="button" onClick={addOption} className="mt-2 text-sm font-semibold text-blue-600">+ Add Option</button>
                        </div>
                         <div>
                            <label htmlFor="comments" className={labelClasses}>Audience Comments (Optional)</label>
                            <textarea id="comments" name="comments" value={formData.comments} onChange={e => setFormData(p => ({...p, comments: e.target.value}))} className={formFieldClasses} rows={5} placeholder="Paste any user comments here, one per line..."></textarea>
                        </div>
                        <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all">
                            {isLoading ? 'Analyzing...' : 'Analyze Poll Results'}
                        </button>
                    </form>
                </div>
                <div className="lg:col-span-2">
                    {isLoading && <Loader />}
                    {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                    
                    {results && (
                        <div className="space-y-6">
                            <Section title="Overall Summary">
                                <p>{results.overallSummary}</p>
                            </Section>
                            <Section title="Sentiment Analysis">
                                <p>{results.sentimentAnalysis}</p>
                            </Section>
                            <Section title="Audience Insights">
                                <ul className="list-disc list-inside">
                                    {results.audienceInsights.map((insight, i) => <li key={i}>{insight}</li>)}
                                </ul>
                            </Section>
                            <Section title="Actionable Content Recommendations">
                                <div className="space-y-4">
                                    {results.contentRecommendations.map((rec, i) => (
                                        <div key={i} className="bg-slate-50 p-3 rounded-md border-l-4 border-blue-500">
                                            <h4 className="font-bold text-slate-800">{rec.title}</h4>
                                            <p className="text-xs font-semibold text-blue-700 my-1">{rec.format}</p>
                                            <p className="text-sm text-slate-600">{rec.rationale}</p>
                                        </div>
                                    ))}
                                </div>
                            </Section>
                        </div>
                    )}

                    {!isLoading && !results && !error && (
                        <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200 sticky top-24">
                            <h3 className="text-xl font-medium text-slate-700">Turn poll data into content strategy.</h3>
                            <p className="text-slate-500 mt-2">Fill out the form on the left to get started.</p>
                        </div>
                    )}
                </div>
            </div>
            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default UserPollAnalyzer;
