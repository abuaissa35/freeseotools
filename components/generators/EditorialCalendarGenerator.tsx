
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { EditorialCalendarResult, CalendarEntry } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const EDITORIAL_CALENDAR_PROMPT = `
**ROLE AND GOAL:**
You are "CalendarBot AI," an expert Content Strategist and Social Media Manager. Your goal is to generate a complete, actionable editorial calendar based on a user's inputs. The calendar should be strategic, providing diverse content ideas scheduled over a specific duration.

**CONTEXT & BEST PRACTICES:**
- **Content Mix:** A good calendar balances different content formats (e.g., blog posts, videos, social media updates) and themes.
- **Platform-Specific:** Content ideas should be tailored to the platform's strengths (e.g., visual for Instagram, professional for LinkedIn).
- **Consistency:** The plan should provide a consistent posting schedule.

**TASK INSTRUCTIONS:**
1.  **Analyze Inputs:** Deeply understand the user's **Core Topic**, **Primary Goals**, **Target Platforms**, and the desired **Duration** of the calendar.
2.  **Generate a Calendar:** Create a structured content plan for the specified duration. When the duration is "1 Week", provide entries for all 7 days (Monday through Sunday). If the duration is more than one week, structure the 'day' field as "Monday, Week 1", "Tuesday, Week 1", etc.
3.  **Provide Actionable Details for Each Entry:** For each day/entry in the calendar, you MUST provide:
    -   'day': A clear label for the day (e.g., "Monday, Week 1").
    -   'platform': The target platform for the content.
    -   'topicIdea': A specific and creative topic idea.
    -   'contentFormat': The format of the content (e.g., "Blog Post," "Instagram Reel," "LinkedIn Poll").
    -   'keywords': An array of 3-5 relevant keywords or hashtags.
    -   'notes': A brief note on the angle or CTA for the post.

**INPUTS FROM USER:**
*   **Core Topic:** [User's Topic]
*   **Primary Goals:** [User's Goals]
*   **Target Platforms:** [User's Platforms]
*   **Duration:** [User's chosen duration, e.g., "1 Week", "2 Weeks"]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects. Each object represents a single calendar entry and must conform to the specified schema.
`;

const platforms = ['Blog', 'Facebook', 'Instagram', 'LinkedIn', 'Threads', 'TikTok', 'Tumblr', 'Twitter/X', 'YouTube'];
const goals = ['Increase Brand Awareness', 'Drive Website Traffic', 'Generate Leads', 'Boost Engagement'];
const durations = ['1 Week', '2 Weeks', '1 Month'];

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Building Your Calendar...</p>
    </div>
);

interface ResultCardProps {
    entry: CalendarEntry;
}

const ResultCard: React.FC<ResultCardProps> = ({ entry }) => (
    <div className="bg-white border border-slate-200 rounded-lg shadow-sm p-4 h-full flex flex-col">
        <h4 className="font-bold text-slate-800">{entry.day} - <span className="text-blue-600">{entry.platform}</span></h4>
        <p className="text-sm font-semibold text-slate-700 mt-2">{entry.topicIdea}</p>
        <p className="text-xs text-slate-500 mt-1">{entry.contentFormat}</p>
        <div className="mt-3 flex-grow">
            <p className="text-xs text-slate-600 bg-slate-100 p-2 rounded-md"><strong>Notes:</strong> {entry.notes}</p>
        </div>
        <div className="mt-3 border-t pt-2">
             <div className="flex flex-wrap gap-1.5">
                {entry.keywords.map((kw, i) => (
                    <span key={i} className="text-xs bg-indigo-100 text-indigo-800 font-medium px-2 py-0.5 rounded-full">{kw}</span>
                ))}
            </div>
        </div>
    </div>
);


// --- MAIN COMPONENT ---

interface EditorialCalendarGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const EditorialCalendarGenerator: React.FC<EditorialCalendarGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        topic: '',
        goals: [goals[0]],
        platforms: [platforms[0]],
        duration: durations[0],
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<EditorialCalendarResult>([]);
    const [copied, setCopied] = useState(false);
    
    const handleCheckboxChange = (field: 'goals' | 'platforms', value: string) => {
        setFormData(prev => {
            const currentValues = prev[field];
            if (currentValues.includes(value)) {
                return { ...prev, [field]: currentValues.filter(item => item !== value) };
            } else {
                return { ...prev, [field]: [...currentValues, value] };
            }
        });
    };
    
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const formatCalendarForCopy = (calendar: EditorialCalendarResult): string => {
        return calendar.map(entry => {
            return `## ${entry.day} - ${entry.platform}\n\n` +
                   `**Topic Idea:** ${entry.topicIdea}\n` +
                   `**Content Format:** ${entry.contentFormat}\n` +
                   `**Keywords:** ${entry.keywords.join(', ')}\n` +
                   `**Notes:** ${entry.notes}`;
        }).join('\n\n---\n\n');
    };

    const handleCopy = () => {
        if (!results || results.length === 0) return;
        const reportText = formatCalendarForCopy(results);
        navigator.clipboard.writeText(reportText);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.topic.trim()) {
            setError('Core Topic is a required field.');
            return;
        }
        if (formData.platforms.length === 0 || formData.goals.length === 0) {
            setError('Please select at least one Goal and one Platform.');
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
          *   **Core Topic:** \`${formData.topic}\`
          *   **Primary Goals:** \`${formData.goals.join(', ')}\`
          *   **Target Platforms:** \`${formData.platforms.join(', ')}\`
          *   **Duration:** \`${formData.duration}\`
        `;
        const fullPrompt = `${EDITORIAL_CALENDAR_PROMPT}\n\n${userInput}`;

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
                                day: { type: Type.STRING },
                                platform: { type: Type.STRING },
                                topicIdea: { type: Type.STRING },
                                contentFormat: { type: Type.STRING },
                                keywords: { type: Type.ARRAY, items: { type: Type.STRING } },
                                notes: { type: Type.STRING },
                            },
                            required: ["day", "platform", "topicIdea", "contentFormat", "keywords", "notes"]
                        },
                    },
                },
            });

            const calendarResults = JSON.parse(response.text);
            setResults(calendarResults);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate calendar. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.topic.trim() || formData.platforms.length === 0 || formData.goals.length === 0;
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-2";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Editorial Calendar Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Plan your content strategy with AI-powered topic ideas and scheduling suggestions.</p>
            </header>
            
            <div className="max-w-4xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div>
                        <label htmlFor="topic" className="block text-sm font-medium text-slate-700 mb-1">Core Topic {requiredSpan}</label>
                        <input type="text" id="topic" name="topic" value={formData.topic} onChange={handleInputChange} className={formFieldClasses} required placeholder="e.g., Sustainable Living, B2B SaaS Marketing" />
                    </div>
                     <div>
                        <label className={labelClasses}>Primary Goals {requiredSpan}</label>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                           {goals.map(goal => (
                                <label key={goal} className={`flex items-center gap-2 p-3 border rounded-lg cursor-pointer transition-all duration-200 ${formData.goals.includes(goal) ? 'bg-blue-100 border-blue-500 ring-2 ring-blue-500' : 'bg-slate-50 border-slate-200 hover:border-slate-400'}`}>
                                    <input type="checkbox" checked={formData.goals.includes(goal)} onChange={() => handleCheckboxChange('goals', goal)} className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                                    <span className="text-sm font-medium text-slate-700">{goal}</span>
                                </label>
                           ))}
                        </div>
                    </div>
                     <div>
                        <label className={labelClasses}>Target Platforms {requiredSpan}</label>
                        <div className="grid grid-cols-3 md:grid-cols-5 gap-3">
                           {platforms.map(p => (
                                <label key={p} className={`flex items-center gap-2 p-3 border rounded-lg cursor-pointer transition-all duration-200 ${formData.platforms.includes(p) ? 'bg-blue-100 border-blue-500 ring-2 ring-blue-500' : 'bg-slate-50 border-slate-200 hover:border-slate-400'}`}>
                                    <input type="checkbox" checked={formData.platforms.includes(p)} onChange={() => handleCheckboxChange('platforms', p)} className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                                    <span className="text-sm font-medium text-slate-700">{p}</span>
                                </label>
                           ))}
                        </div>
                    </div>
                     <div>
                        <label htmlFor="duration" className="block text-sm font-medium text-slate-700 mb-1">Duration</label>
                         <select id="duration" name="duration" value={formData.duration} onChange={handleInputChange} className={`${formFieldClasses} max-w-xs`}>
                            {durations.map(d => <option key={d} value={d}>{d}</option>)}
                        </select>
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                         {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Generating Calendar...' : 'Generate Calendar'}
                    </button>
                </form>
            </div>

            <div className="mt-12">
                {isLoading && <Loader />}
                {error && <div className="max-w-4xl mx-auto bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {!isLoading && results.length > 0 && (
                     <>
                        <div className="max-w-7xl mx-auto flex justify-end mb-4">
                             <button 
                                onClick={handleCopy}
                                className="bg-blue-600 text-white font-semibold py-2 px-4 rounded-md hover:bg-blue-700 transition-colors text-sm flex items-center gap-2"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                                </svg>
                                {copied ? 'Copied!' : 'Copy Calendar'}
                            </button>
                        </div>
                        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                          {results.map((entry, index) => (
                              <ResultCard key={index} entry={entry} />
                            ))}
                        </div>
                     </>
                )}

                {!isLoading && results.length === 0 && !error && (
                    <div className="max-w-4xl mx-auto text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Your content plan starts here.</h3>
                        <p className="text-slate-500 mt-2">Fill out your topic and goals to generate a strategic editorial calendar.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default EditorialCalendarGenerator;
