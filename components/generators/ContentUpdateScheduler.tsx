
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { ContentUpdateSchedule, UpdateTask } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const CONTENT_UPDATE_SCHEDULER_PROMPT = `
**ROLE AND GOAL:**
You are "ContentRefresher AI," an expert SEO and Content Strategist. Your goal is to analyze a list of existing content and a user's primary goals to create a prioritized schedule of content update tasks.

**CONTEXT & BEST PRACTICES:**
- **Prioritization:** Updates should be prioritized based on potential impact. High-traffic but decaying articles are often high priority.
- **Actionable Tasks:** Suggestions should be specific (e.g., "Add a section on X," "Update statistics from 2022 to 2024," "Embed a new video tutorial").
- **SEO Focus:** Recommendations should be tied to improving search engine performance (freshness signals, keyword depth, etc.).

**TASK INSTRUCTIONS:**
1.  **Analyze Inputs:** Deeply understand the user's **Existing Content List** and their **Primary Goals**.
2.  **Generate a Prioritized Schedule:** Create a list of update tasks for the provided content.
3.  **Provide Strategic Details for Each Task:** For each task, you MUST provide:
    -   'contentTitle': The title or URL of the content piece to update.
    -   'task': A specific, actionable update to perform.
    -   'reasoning': A brief explanation of why this update is important.
    -   'priority': An assigned priority level ('Critical', 'High', 'Medium', 'Low').
    -   'suggestedTiming': When this update should be done (e.g., "Immediately", "This Quarter", "Next 6 Months").
    -   'seoOpportunity': The specific SEO benefit of performing the update (e.g., "Targets new long-tail keywords," "Improves content freshness signals").

**INPUTS FROM USER:**
*   **Existing Content List (URLs or Titles):** [User's content list]
*   **Primary Goals:** [User's goals]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects. Each object represents an update task and must conform to the specified schema.
`;

const goals = ['Improve SEO Rankings', 'Increase Conversions', 'Boost Engagement', 'Update Outdated Info'];

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Building Your Schedule...</p>
    </div>
);

const getPriorityStyle = (priority: string) => {
    switch (priority) {
        case 'Critical': return 'bg-red-100 text-red-800 border-red-500';
        case 'High': return 'bg-orange-100 text-orange-800 border-orange-500';
        case 'Medium': return 'bg-yellow-100 text-yellow-800 border-yellow-500';
        case 'Low': return 'bg-green-100 text-green-800 border-green-500';
        default: return 'bg-slate-100 text-slate-800 border-slate-500';
    }
};

interface ResultCardProps {
    task: UpdateTask;
}

const ResultCard: React.FC<ResultCardProps> = ({ task }) => (
    <div className={`bg-white border-l-4 rounded-r-lg shadow-sm p-4 ${getPriorityStyle(task.priority)}`}>
        <div className="flex justify-between items-start">
            <h4 className="font-bold text-slate-900 flex-grow pr-4">{task.contentTitle}</h4>
            <span className={`text-xs font-bold px-2 py-1 rounded-full ${getPriorityStyle(task.priority)}`}>{task.priority}</span>
        </div>
        <p className="text-sm font-semibold text-slate-800 mt-2">{task.task}</p>
        <p className="text-xs text-slate-600 mt-1">{task.reasoning}</p>
        <div className="mt-3 pt-3 border-t border-slate-200 flex justify-between items-center text-xs">
            <span className="font-semibold text-slate-500">Timing: <span className="font-bold text-slate-700">{task.suggestedTiming}</span></span>
            <span className="font-semibold text-green-700">SEO Win: {task.seoOpportunity}</span>
        </div>
    </div>
);


// --- MAIN COMPONENT ---

interface ContentUpdateSchedulerProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const ContentUpdateScheduler: React.FC<ContentUpdateSchedulerProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        contentList: '',
        goals: [goals[0]],
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<ContentUpdateSchedule>([]);
    
    const handleCheckboxChange = (value: string) => {
        setFormData(prev => {
            const currentValues = prev.goals;
            if (currentValues.includes(value)) {
                return { ...prev, goals: currentValues.filter(item => item !== value) };
            } else {
                return { ...prev, goals: [...currentValues, value] };
            }
        });
    };
    
    const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.contentList.trim()) {
            setError('Content List is a required field.');
            return;
        }
        if (formData.goals.length === 0) {
            setError('Please select at least one Goal.');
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
          *   **Existing Content List (URLs or Titles):** \n${formData.contentList}\`
          *   **Primary Goals:** \`${formData.goals.join(', ')}\`
        `;
        const fullPrompt = `${CONTENT_UPDATE_SCHEDULER_PROMPT}\n\n${userInput}`;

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
                                contentTitle: { type: Type.STRING },
                                task: { type: Type.STRING },
                                reasoning: { type: Type.STRING },
                                priority: { type: Type.STRING },
                                suggestedTiming: { type: Type.STRING },
                                seoOpportunity: { type: Type.STRING },
                            },
                            required: ["contentTitle", "task", "reasoning", "priority", "suggestedTiming", "seoOpportunity"]
                        },
                    },
                },
            });

            const scheduleResults = JSON.parse(response.text);
            setResults(scheduleResults);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate schedule. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.contentList.trim() || formData.goals.length === 0;
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-2";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Content Update Scheduler</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Get a prioritized schedule of content updates with AI-powered maintenance recommendations.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-1">
                    <form onSubmit={handleSubmit} className="sticky top-24 space-y-6 bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <div>
                            <label htmlFor="contentList" className={labelClasses}>Your Content (URLs or Titles) {requiredSpan}</label>
                            <textarea id="contentList" name="contentList" value={formData.contentList} onChange={handleInputChange} className={formFieldClasses} required rows={10} placeholder="One URL or title per line..."></textarea>
                        </div>
                        <div>
                            <label className={labelClasses}>Primary Goals {requiredSpan}</label>
                            <div className="space-y-2">
                            {goals.map(goal => (
                                <label key={goal} className={`flex items-center gap-2 p-2 border rounded-lg cursor-pointer transition-all duration-200 ${formData.goals.includes(goal) ? 'bg-blue-100 border-blue-500' : 'bg-slate-50 border-slate-200 hover:border-slate-400'}`}>
                                    <input type="checkbox" checked={formData.goals.includes(goal)} onChange={() => handleCheckboxChange(goal)} className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                                    <span className="text-sm font-medium text-slate-700">{goal}</span>
                                </label>
                            ))}
                            </div>
                        </div>
                        <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                            {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                            {isLoading ? 'Generating Schedule...' : 'Generate Update Schedule'}
                        </button>
                    </form>
                </div>

                <div className="lg:col-span-2">
                    {isLoading && <Loader />}
                    {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                    
                    {!isLoading && results.length > 0 && (
                        <div className="space-y-4">
                            {results.map((task, index) => (
                                <ResultCard key={index} task={task} />
                            ))}
                        </div>
                    )}

                    {!isLoading && results.length === 0 && !error && (
                        <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200 sticky top-24">
                            <h3 className="text-xl font-medium text-slate-700">Keep your content fresh & relevant.</h3>
                            <p className="text-slate-500 mt-2">Enter your content list and goals to generate an update plan.</p>
                        </div>
                    )}
                </div>
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default ContentUpdateScheduler;
