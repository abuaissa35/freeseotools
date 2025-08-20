import React, { useState, useMemo } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { ContentAngle } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const CONTENT_ANGLE_PROMPT = `
**ROLE AND GOAL:**
You are "AngleFinder AI," a world-class Content Strategist and creative director. Your specialty is finding unique, compelling, and non-obvious angles for any given topic to help content stand out in a crowded market.

**CONTEXT:**
A content angle is the specific perspective, lens, or hook used to approach a topic. A good angle makes old topics feel new and attracts audience attention. You must avoid generic or overused ideas.

**TASK INSTRUCTIONS:**
1.  **Analyze the Core Topic:** Deeply understand the user's primary topic.
2.  **Generate Unique Angles:** Generate a list of 10-15 distinct content angles.
3.  **Categorize the Angles:** Group the angles into diverse categories to provide a range of strategic options. Use categories like:
    *   **Contrarian/Debunking:** Challenge a common belief or myth about the topic.
    *   **Data-Driven/Analytical:** Use statistics, studies, or data analysis to provide a fresh perspective.
    *   **Personal Story/Experience:** Frame the topic through a personal narrative or case study.
    *   **Historical/Evolutionary:** Explore the history or evolution of the topic.
    *   **Predictive/Future-Focused:** Make predictions or discuss the future of the topic.
    *   **Instructional/Process-Oriented:** Focus on a very specific, niche "how-to" aspect that is often overlooked.
4.  **Provide Actionable Details for Each Angle:** For each idea, you MUST provide:
    -   A catchy 'angleName' that summarizes the perspective.
    -   A 'description' explaining the angle in more detail.
    -   The 'category' it belongs to (from the list above).
    -   A 'suggestedFormat' like 'Blog Post', 'Video', 'Infographic', 'Podcast', or 'Case Study'.

**INPUTS FROM USER:**
*   **Primary Topic:** [User's Primary Topic]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects. Each object represents a content angle and must conform to the specified schema.
`;


// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Finding Angles...</p>
    </div>
);

interface ResultCardProps {
    result: ContentAngle;
    onCopy: () => void;
    isCopied: boolean;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, onCopy, isCopied }) => {
    return (
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow duration-200">
            <div className="flex justify-between items-start gap-3">
                <div className="flex-grow">
                    <h4 className="font-bold text-slate-800">{result.angleName}</h4>
                    <p className="text-sm text-slate-600 mt-1">{result.description}</p>
                </div>
                <button onClick={onCopy} title="Copy Angle Details" className="flex-shrink-0 p-2 text-slate-400 hover:text-blue-600 rounded-full hover:bg-slate-100 transition-colors">
                    {isCopied ? (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                    ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                    )}
                </button>
            </div>
            <div className="mt-3">
                <span className="text-xs font-semibold bg-blue-100 text-blue-800 px-2 py-1 rounded-full">Format: {result.suggestedFormat}</span>
            </div>
        </div>
    );
};

const AngleCategory: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => {
    const [isOpen, setIsOpen] = useState(true);
    return (
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-lg">
             <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full text-left flex justify-between items-center"
            >
                <h3 className="text-xl font-bold text-slate-900">{title}</h3>
                <svg xmlns="http://www.w3.org/2000/svg" className={`h-6 w-6 text-slate-500 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
            </button>
            {isOpen && <div className="mt-4 space-y-3 border-t border-slate-200 pt-4">{children}</div>}
        </div>
    );
};


// --- MAIN COMPONENT ---

interface ContentAngleGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const ContentAngleGenerator: React.FC<ContentAngleGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [topic, setTopic] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<ContentAngle[]>([]);
    const [copiedAngle, setCopiedAngle] = useState<string | null>(null);

    const handleCopy = (angle: ContentAngle) => {
        const textToCopy = `Angle: ${angle.angleName}\nDescription: ${angle.description}\nSuggested Format: ${angle.suggestedFormat}`;
        navigator.clipboard.writeText(textToCopy);
        setCopiedAngle(angle.angleName);
        setTimeout(() => setCopiedAngle(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!topic.trim()) {
            setError('Primary Topic is a required field.');
            return;
        }

        if (!apiKey) {
            setError('API Key not found. Please set your Gemini API Key in the settings.');
            return;
        }

        setIsLoading(true);
        setError(null);
        setResults([]);

        const userInput = `**Primary Topic:** \`${topic}\``;
        const fullPrompt = `${CONTENT_ANGLE_PROMPT}\n\n${userInput}`;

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
                                angleName: { type: Type.STRING },
                                description: { type: Type.STRING },
                                category: { type: Type.STRING },
                                suggestedFormat: { type: Type.STRING },
                            },
                            required: ["angleName", "description", "category", "suggestedFormat"]
                        },
                    },
                },
            });

            const angleResults = JSON.parse(response.text);
            setResults(angleResults);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate angles. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const groupedResults = useMemo(() => {
        if (!results) return {};
        return results.reduce((acc, angle) => {
            (acc[angle.category] = acc[angle.category] || []).push(angle);
            return acc;
        }, {} as Record<string, ContentAngle[]>);
    }, [results]);

    const isFormIncomplete = !topic.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Content Angle Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Discover unique perspectives and fresh ideas to make your content stand out.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div>
                        <label htmlFor="topic" className={labelClasses}>Primary Topic / Keyword <span className="text-red-500">*</span></label>
                        <input type="text" id="topic" name="topic" value={topic} onChange={(e) => setTopic(e.target.value)} className={formFieldClasses} required placeholder="e.g., Artificial Intelligence, Remote Work" />
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                         {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Generating...' : 'Find Unique Angles'}
                    </button>
                </form>
            </div>

            <div className="mt-12 max-w-4xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {!isLoading && results.length > 0 && (
                    <div className="space-y-6">
                        {Object.entries(groupedResults).map(([category, angles]) => (
                            <AngleCategory key={category} title={category}>
                                {angles.map(angle => (
                                     <ResultCard 
                                        key={angle.angleName} 
                                        result={angle} 
                                        onCopy={() => handleCopy(angle)}
                                        isCopied={copiedAngle === angle.angleName}
                                     />
                                ))}
                            </AngleCategory>
                        ))}
                    </div>
                )}

                {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Tired of the same old content?</h3>
                        <p className="text-slate-500 mt-2">Enter a topic above to find a fresh perspective.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />

        </ToolPageLayout>
    );
};

export default ContentAngleGenerator;