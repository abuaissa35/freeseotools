
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { StoryInteractionIdea } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const STORY_INTERACTION_PROMPT = `
**ROLE AND GOAL:**
You are "StorySpark AI," an expert social media strategist specializing in interactive and engaging story content. Your goal is to generate creative, platform-specific interaction ideas that boost engagement and build community.

**CONTEXT & INTERACTION FORMATS:**
- **Polls:** Simple A/B choice to gauge opinion.
- **Quizzes:** Multiple-choice questions to test knowledge.
- **Q&A (Questions):** Invite followers to ask you anything.
- **Sliders (Emoji Sliders):** A way to measure sentiment or a rating on a sliding scale.
- **This or That:** A visual poll comparing two options side-by-side.

**PLATFORM-SPECIFIC NUANCES:**
- **Instagram/Facebook Stories:** Highly visual. All sticker types work well. Great for behind-the-scenes content and direct community interaction.
- **YouTube Stories:** Ideal for engaging with subscribers between main video uploads. Q&A and Polls are great for gathering feedback on future video ideas.
- **TikTok:** Interactions are often part of the video itself or through stickers. Ideas should be fast-paced, trendy, and encourage comments (e.g., "Ask a question and tell people to answer in the comments").

**TASK INSTRUCTIONS:**
1.  **Analyze User Inputs:** Deeply understand the user's **Industry**, target **Platform**, and primary **Goal**.
2.  **Generate Creative Ideas:** Create 5-7 distinct and creative ideas for interactive stories.
3.  **Provide Strategic Details for Each Idea:**
    -   'title': A catchy name for the interaction idea.
    -   'interactionType': The primary sticker/format to use ('Poll', 'Quiz', 'Q&A', 'Slider', 'This or That').
    -   'description': A brief explanation of the concept and why it works.
    -   'example': A concrete, ready-to-use example of the question or prompt.
    -   'engagementPotential' (1-10): A rating of the idea's potential to generate interaction.

**INPUTS FROM USER:**
*   **Industry/Niche:** [User's Industry]
*   **Target Platform:** [User's Platform]
*   **Primary Goal:** [User's Goal]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects, conforming to the specified schema.
`;

const industries = ['Beauty', 'Fitness', 'Food', 'Travel', 'Business', 'Education', 'Fashion', 'Tech', 'Real Estate', 'Gaming', 'Health & Wellness', 'Parenting', 'Finance', 'Non-profit'];
const platforms = ['Instagram Stories', 'Facebook Stories', 'YouTube Stories', 'TikTok'];
const goals = ['Boost Engagement', 'Educate Audience', 'Market a Product', 'Get User Feedback', 'Drive Traffic to Link', 'Build Community', 'Increase Reach'];

// --- UI COMPONENTS ---
const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Generating Ideas...</p>
    </div>
);

interface ResultCardProps {
    result: StoryInteractionIdea;
}

const ResultCard: React.FC<ResultCardProps> = ({ result }) => (
    <div className="bg-white border border-slate-200 rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200 p-4">
        <div className="flex justify-between items-start gap-3">
            <div className="flex-grow">
                <span className="text-xs font-bold bg-blue-100 text-blue-800 px-2 py-1 rounded-full">{result.interactionType}</span>
                <h3 className="text-lg font-semibold text-slate-800 mt-2">{result.title}</h3>
            </div>
            <div className="flex-shrink-0 text-center">
                 <div className="text-3xl font-bold text-green-600">{result.engagementPotential}<span className="text-sm font-normal text-slate-500">/10</span></div>
                 <div className="text-xs font-semibold text-slate-500">Potential</div>
            </div>
        </div>
        <p className="text-sm text-slate-600 mt-2">{result.description}</p>
        <div className="mt-3 p-3 bg-slate-50 rounded-md border border-slate-200">
            <p className="text-xs font-semibold text-slate-500">Example:</p>
            <p className="text-sm text-slate-700 italic">"{result.example}"</p>
        </div>
    </div>
);

// --- MAIN COMPONENT ---
interface StoryInteractionIdeasGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const StoryInteractionIdeasGenerator: React.FC<StoryInteractionIdeasGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        industry: industries[0],
        platform: platforms[0],
        goal: goals[0],
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<StoryInteractionIdea[]>([]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!apiKey) {
            setError('API Key not found. Please set your Gemini API Key in the settings.');
            return;
        }

        setIsLoading(true);
        setError(null);
        setResults([]);

        const userInput = `
**INPUTS FROM USER:**
*   **Industry/Niche:** \`${formData.industry}\`
*   **Target Platform:** \`${formData.platform}\`
*   **Primary Goal:** \`${formData.goal}\`
`;
        const fullPrompt = `${STORY_INTERACTION_PROMPT}\n\n${userInput}`;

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
                                interactionType: { type: Type.STRING },
                                description: { type: Type.STRING },
                                example: { type: Type.STRING },
                                engagementPotential: { type: Type.INTEGER },
                            },
                        },
                    },
                },
            });

            const ideaResults = JSON.parse(response.text);
            setResults(ideaResults);

        } catch (err) {
            console.error(err);
            setError(`Failed to generate ideas. Please try again. Details: ${err instanceof Error ? err.message : 'Unknown error'}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Story Interaction Ideas Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Generate creative ideas for Instagram & Facebook stories with polls, sliders, and Q&As.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                     <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <label htmlFor="industry" className={labelClasses}>Industry / Niche</label>
                            <select id="industry" name="industry" value={formData.industry} onChange={e => setFormData(p => ({...p, industry: e.target.value}))} className={formFieldClasses}>
                                {industries.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="platform" className={labelClasses}>Platform</label>
                            <select id="platform" name="platform" value={formData.platform} onChange={e => setFormData(p => ({...p, platform: e.target.value}))} className={formFieldClasses}>
                                {platforms.map(d => <option key={d} value={d}>{d}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="goal" className={labelClasses}>Primary Goal</label>
                            <select id="goal" name="goal" value={formData.goal} onChange={e => setFormData(p => ({...p, goal: e.target.value}))} className={formFieldClasses}>
                                {goals.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </div>
                    </div>
                    <button type="submit" disabled={isLoading} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all">
                        {isLoading ? 'Generating...' : 'Generate Interaction Ideas'}
                    </button>
                </form>
            </div>

            <div className="mt-12 max-w-4xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {!isLoading && results.length > 0 && (
                    <div className="space-y-4">
                        {results.map((result, index) => (
                            <ResultCard 
                                key={index}
                                result={result}
                            />
                        ))}
                    </div>
                )}

                 {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Never run out of Story ideas again.</h3>
                        <p className="text-slate-500 mt-2">Select your options above to get started.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default StoryInteractionIdeasGenerator;