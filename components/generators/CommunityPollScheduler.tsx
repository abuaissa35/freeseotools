
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { PollScheduleEntry } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const COMMUNITY_POLL_SCHEDULER_PROMPT = `
**ROLE AND GOAL:**
You are "PollPlanner AI," an expert social media and community manager. Your goal is to generate a strategic, week-long polling schedule based on a user's content theme and target platforms.

**CONTEXT & BEST PRACTICES:**
- **Vary Questions:** The schedule should include a mix of question types (e.g., this vs. that, multiple choice, open-ended) to keep the audience engaged.
- **Strategic Timing:** Suggest optimal times for posting based on general platform usage patterns.
- **Platform Nuance:** The question style must be adapted to the chosen platforms:
    - **Instagram Stories:** Visual, fast, fun. "This or That" works well.
    - **Twitter/X:** Great for sparking quick debates and gauging immediate opinions.
    - **LinkedIn:** Professional context. Polls should be about industry trends, career advice, or work-life balance.
    - **Facebook:** Good for community-building questions. Can be more personal.
    - **TikTok:** Polls are often stickers in videos or questions in comments. Should relate to a trending format.
    - **YouTube (Community):** Excellent for gauging long-term content direction and engaging subscribers.
    - **Threads:** Conversational starters, similar to Twitter.
- **Incorporate Trends:** Based on the content theme, incorporate relevant *trending topics* or *current events* to make the polls more timely and engaging.

**TASK INSTRUCTIONS:**
1.  **Analyze Inputs:** Deeply understand the user's **Content Theme**, **Target Platforms**, and desired **Posting Frequency**.
2.  **Generate a 7-Day Schedule:** Create a schedule for a full week (Monday to Sunday). If the user requests fewer posts, strategically place them on the best days.
3.  **Provide Actionable Details for Each Scheduled Poll:**
    -   'day': The day of the week (e.g., "Monday").
    -   'platform': The best target platform for this specific poll from the user's list.
    -   'question': The poll question itself.
    -   'options': An array of 2-4 strings for the poll options.
    -   'optimalTime': A suggested time to post (e.g., "9:00 AM EST").
    -   'rationale': A brief note explaining the strategic purpose of this poll.
    -   'notes': (Optional) Provide a simple A/B test idea, like an alternative question or different options to try.

**INPUTS FROM USER:**
*   **Content Theme:** [User's theme]
*   **Target Platforms:** [User's platforms]
*   **Posting Frequency:** [User's frequency]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects. Each object represents a single scheduled poll and must conform to the specified schema.
`;

const platforms = ['Instagram Stories', 'Twitter/X', 'LinkedIn', 'Facebook', 'TikTok', 'YouTube (Community)', 'Threads'];
const frequencies = ['2-3 times a week', '5 times a week', 'Daily'];

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Building Your Schedule...</p>
    </div>
);

interface ResultCardProps {
    entry: PollScheduleEntry;
}

const ResultCard: React.FC<ResultCardProps> = ({ entry }) => (
    <div className="bg-white border border-slate-200 rounded-lg shadow-sm p-4 h-full flex flex-col">
        <h4 className="font-bold text-slate-800">{entry.day} - <span className="text-blue-600">{entry.platform}</span></h4>
        <p className="text-xs text-slate-500 font-semibold">{entry.optimalTime}</p>
        <p className="text-sm font-semibold text-slate-700 mt-3">{entry.question}</p>
        <div className="mt-2 space-y-1">
            {entry.options.map((opt, i) => (
                <div key={i} className="text-sm text-slate-600 bg-slate-100 border border-slate-200 rounded px-2 py-1">{opt}</div>
            ))}
        </div>
        <div className="mt-3 flex-grow space-y-2">
            <p className="text-xs text-slate-600 bg-slate-50 p-2 rounded-md"><strong>Rationale:</strong> {entry.rationale}</p>
            {entry.notes && <p className="text-xs text-slate-600 bg-yellow-50 p-2 rounded-md"><strong>A/B Test Idea:</strong> {entry.notes}</p>}
        </div>
    </div>
);

// --- MAIN COMPONENT ---

interface CommunityPollSchedulerProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const CommunityPollScheduler: React.FC<CommunityPollSchedulerProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        theme: '',
        platforms: [platforms[0]],
        frequency: frequencies[0],
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<PollScheduleEntry[]>([]);
    const [copied, setCopied] = useState(false);

    const handleCheckboxChange = (value: string) => {
        setFormData(prev => {
            const currentPlatforms = prev.platforms;
            if (currentPlatforms.includes(value)) {
                return { ...prev, platforms: currentPlatforms.filter(item => item !== value) };
            } else {
                return { ...prev, platforms: [...currentPlatforms, value] };
            }
        });
    };
    
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const formatScheduleForCopy = (schedule: PollScheduleEntry[]): string => {
        return schedule.map(entry => {
            return `## ${entry.day} on ${entry.platform} (${entry.optimalTime})\n\n` +
                   `**Poll Question:** ${entry.question}\n` +
                   `**Options:**\n${entry.options.map(o => `- ${o}`).join('\n')}\n` +
                   `**Rationale:** ${entry.rationale}`;
        }).join('\n\n---\n\n');
    };

    const handleCopy = () => {
        if (!results || results.length === 0) return;
        const scheduleText = formatScheduleForCopy(results);
        navigator.clipboard.writeText(scheduleText);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleExportCsv = () => {
        if (!results || results.length === 0) return;
        const headers = ['Day', 'Platform', 'Optimal Time', 'Question', 'Option 1', 'Option 2', 'Option 3', 'Option 4', 'Rationale', 'Notes'];
        let csvContent = headers.join(',') + '\n';
        
        results.forEach(entry => {
            const options = [...entry.options];
            while (options.length < 4) options.push(''); // Pad options to 4 columns
            const row = [
                entry.day,
                entry.platform,
                entry.optimalTime,
                `"${entry.question.replace(/"/g, '""')}"`,
                `"${options[0].replace(/"/g, '""')}"`,
                `"${options[1].replace(/"/g, '""')}"`,
                `"${options[2].replace(/"/g, '""')}"`,
                `"${options[3].replace(/"/g, '""')}"`,
                `"${entry.rationale.replace(/"/g, '""')}"`,
                `"${(entry.notes || '').replace(/"/g, '""')}"`
            ].join(',');
            csvContent += row + '\n';
        });

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        if (link.download !== undefined) {
            const url = URL.createObjectURL(blob);
            link.setAttribute('href', url);
            link.setAttribute('download', 'poll-schedule.csv');
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    };


    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.theme.trim()) {
            setError('Content Theme is a required field.');
            return;
        }
        if (formData.platforms.length === 0) {
            setError('Please select at least one Platform.');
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
*   **Content Theme:** \`${formData.theme}\`
*   **Target Platforms:** \`${formData.platforms.join(', ')}\`
*   **Posting Frequency:** \`${formData.frequency}\`
`;
        const fullPrompt = `${COMMUNITY_POLL_SCHEDULER_PROMPT}\n\n${userInput}`;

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
                                question: { type: Type.STRING },
                                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                                optimalTime: { type: Type.STRING },
                                rationale: { type: Type.STRING },
                                notes: { type: Type.STRING, optional: true }
                            },
                        },
                    },
                },
            });

            const scheduleResults = JSON.parse(response.text);
            setResults(scheduleResults);

        } catch (err) {
            console.error(err);
            setError(`Failed to generate schedule. Please try again. Details: ${err instanceof Error ? err.message : 'Unknown error'}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.theme.trim() || formData.platforms.length === 0;
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-2";

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Community Poll Scheduler</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Plan and schedule a week of engaging polls with auto-generated, strategic questions.</p>
            </header>
            
            <div className="max-w-4xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div>
                        <label htmlFor="theme" className="block text-sm font-medium text-slate-700 mb-1">Content Theme <span className="text-red-500">*</span></label>
                        <input type="text" id="theme" name="theme" value={formData.theme} onChange={handleInputChange} className={formFieldClasses} required placeholder="e.g., Q3 Product Launch, Summer Marketing Campaign" />
                    </div>
                     <div>
                        <label className={labelClasses}>Target Platforms <span className="text-red-500">*</span></label>
                        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-4 gap-3">
                           {platforms.map(p => (
                                <label key={p} className={`flex items-center gap-2 p-3 border rounded-lg cursor-pointer transition-all duration-200 ${formData.platforms.includes(p) ? 'bg-blue-100 border-blue-500 ring-2 ring-blue-500' : 'bg-slate-50 border-slate-200 hover:border-slate-400'}`}>
                                    <input type="checkbox" checked={formData.platforms.includes(p)} onChange={() => handleCheckboxChange(p)} className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                                    <span className="text-sm font-medium text-slate-700">{p}</span>
                                </label>
                           ))}
                        </div>
                    </div>
                     <div>
                        <label htmlFor="frequency" className="block text-sm font-medium text-slate-700 mb-1">Posting Frequency</label>
                         <select id="frequency" name="frequency" value={formData.frequency} onChange={handleInputChange} className={`${formFieldClasses} max-w-xs`}>
                            {frequencies.map(d => <option key={d} value={d}>{d}</option>)}
                        </select>
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all">
                        {isLoading ? 'Generating Schedule...' : 'Generate Poll Schedule'}
                    </button>
                </form>
            </div>

            <div className="mt-12">
                {isLoading && <Loader />}
                {error && <div className="max-w-4xl mx-auto bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {!isLoading && results.length > 0 && (
                     <>
                        <div className="max-w-7xl mx-auto flex justify-between items-center mb-4">
                            <h2 className="text-2xl font-bold text-slate-800">Your 1-Week Poll Schedule</h2>
                             <div className="flex items-center gap-2">
                                <button 
                                    onClick={handleCopy}
                                    className="bg-white border border-slate-300 text-slate-700 font-semibold py-2 px-4 rounded-md hover:bg-slate-100 transition-colors text-sm flex items-center gap-2"
                                >
                                    <i className={`fa-solid ${copied ? 'fa-check text-green-500' : 'fa-copy'}`}></i>
                                    {copied ? 'Copied!' : 'Copy Text'}
                                </button>
                                <button 
                                    onClick={handleExportCsv}
                                    className="bg-blue-600 text-white font-semibold py-2 px-4 rounded-md hover:bg-blue-700 transition-colors text-sm flex items-center gap-2"
                                >
                                    <i className="fa-solid fa-file-csv"></i>
                                    Export as CSV
                                </button>
                             </div>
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
                        <h3 className="text-xl font-medium text-slate-700">Ready to plan your engagement?</h3>
                        <p className="text-slate-500 mt-2">Fill out your theme and platforms to generate a strategic poll schedule.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default CommunityPollScheduler;