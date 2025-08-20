// components/generators/HookGenerator.tsx
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { Hook } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const HOOK_GENERATOR_PROMPT = `
**ROLE AND GOAL:**
You are "HookMaster AI," an expert viral marketer and copywriter specializing in creating attention-grabbing opening lines. Your goal is to generate compelling hooks for various content types and platforms to maximize engagement.

**CONTEXT & STRATEGIES:**
- **Hook Categories:** You will generate hooks from various categories: Question, Statistic, Story, Controversy, Curiosity Gap, Emotional, Benefit-driven, Problem/Pain Point.
- **Psychological Triggers:** You will employ psychological triggers like Scarcity, Urgency, Social Proof, Authority, and Curiosity.

**TASK INSTRUCTIONS:**
1.  **Analyze User Inputs:** Deeply understand the user's **Topic**, target **Platform**, and desired **Tone**.
2.  **Generate Variations:** Create 5-7 distinct hooks.
3.  **Provide Strategic Details for Each Hook:**
    -   'hookText': The compelling hook/headline.
    -   'hookType': The primary category of the hook (e.g., "Question", "Statistic", "Story").
    -   'psychologicalTrigger': The main psychological principle used (e.g., "Urgency", "Social Proof").
    -   'engagementScore' (0-100): A rating of the hook's potential to capture attention and drive clicks/engagement.
    -   'platform': The platform it's optimized for (must match user input).

**INPUTS FROM USER:**
*   **Topic/Content Purpose:** [User's Topic]
*   **Target Platform:** [User's Platform]
*   **Tone of Voice/Industry:** [User's Tone]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects, conforming to the specified schema.
`;

const platforms = ['Blog Intro', 'Email Subject Line', 'LinkedIn', 'Twitter/X', 'Instagram', 'Facebook', 'YouTube Title'];
const tones = ['B2B', 'E-commerce', 'Education', 'Entertainment', 'Health', 'Tech'];


const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Generating Hooks...</p>
    </div>
);

const ScoreCircle: React.FC<{ score: number }> = ({ score }) => {
    const getScoreColor = (s: number) => {
        if (s < 60) return 'text-orange-500';
        if (s < 85) return 'text-yellow-500';
        return 'text-green-500';
    };

    const circumference = 2 * Math.PI * 28;
    const strokeDashoffset = circumference - (score / 100) * circumference;

    return (
        <div className="relative h-20 w-20 flex-shrink-0 flex items-center justify-center">
            <svg className="absolute w-full h-full" viewBox="0 0 60 60">
                <circle className="text-slate-200" strokeWidth="5" stroke="currentColor" fill="transparent" r="28" cx="30" cy="30" />
                <circle
                    className={`${getScoreColor(score)} transition-all duration-1000 ease-out`}
                    strokeWidth="5" strokeDasharray={circumference} strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round" stroke="currentColor" fill="transparent"
                    r="28" cx="30" cy="30" transform="rotate(-90 30 30)"
                />
            </svg>
            <span className={`text-2xl font-bold ${getScoreColor(score)}`}>{score}</span>
        </div>
    );
};

interface ResultCardProps {
    result: Hook;
    onCopy: () => void;
    isCopied: boolean;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, onCopy, isCopied }) => (
    <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow duration-200 flex items-center gap-5">
        <ScoreCircle score={result.engagementScore} />
        <div className="flex-grow">
            <h3 className="text-lg font-semibold text-slate-800">{result.hookText}</h3>
            <div className="mt-2 flex flex-wrap gap-2 items-center text-xs">
                <span className="font-medium px-2 py-1 rounded-full bg-sky-100 text-sky-800">
                    Hook Type: {result.hookType}
                </span>
                <span className="font-medium px-2 py-1 rounded-full bg-purple-100 text-purple-800">
                    Trigger: {result.psychologicalTrigger}
                </span>
            </div>
        </div>
        <button onClick={onCopy} title="Copy Hook" className="flex-shrink-0 p-2 text-slate-500 hover:text-blue-600 rounded-full hover:bg-slate-100 transition-colors self-center">
            {isCopied ? (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
            ) : (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
            )}
        </button>
    </div>
);


interface HookGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const HookGenerator: React.FC<HookGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        topic: '',
        platform: platforms[0],
        tone: tones[0],
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<Hook[]>([]);
    const [copiedHook, setCopiedHook] = useState<string | null>(null);

    const handleCopy = (hookText: string) => {
        navigator.clipboard.writeText(hookText);
        setCopiedHook(hookText);
        setTimeout(() => setCopiedHook(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.topic.trim()) {
            setError('Topic/Content Purpose is a required field.');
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
*   **Topic/Content Purpose:** \`${formData.topic}\`
*   **Target Platform:** \`${formData.platform}\`
*   **Tone of Voice/Industry:** \`${formData.tone}\`
`;
        const fullPrompt = `${HOOK_GENERATOR_PROMPT}\n\n${userInput}`;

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
                                hookText: { type: Type.STRING },
                                hookType: { type: Type.STRING },
                                platform: { type: Type.STRING },
                                psychologicalTrigger: { type: Type.STRING },
                                engagementScore: { type: Type.INTEGER },
                            },
                        },
                    },
                },
            });

            const hookResults = JSON.parse(response.text);
            setResults(hookResults);

        } catch (err) {
            console.error(err);
            setError(`Failed to generate hooks. Please try again. Details: ${err instanceof Error ? err.message : 'Unknown error'}`);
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
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Content Hook Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Generate scroll-stopping opening lines that convert visitors into readers.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div>
                        <label htmlFor="topic" className={labelClasses}>Topic / Content Purpose {requiredSpan}</label>
                        <textarea id="topic" name="topic" value={formData.topic} onChange={e => setFormData(p => ({...p, topic: e.target.value}))} className={`${formFieldClasses} min-h-[100px]`} required placeholder="e.g., A blog post explaining the benefits of AI in marketing."></textarea>
                    </div>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label htmlFor="platform" className={labelClasses}>Target Platform</label>
                            <select id="platform" name="platform" value={formData.platform} onChange={e => setFormData(p => ({...p, platform: e.target.value}))} className={formFieldClasses}>
                                {platforms.map(p => <option key={p} value={p}>{p}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="tone" className={labelClasses}>Tone / Industry</label>
                            <select id="tone" name="tone" value={formData.tone} onChange={e => setFormData(p => ({...p, tone: e.target.value}))} className={formFieldClasses}>
                                {tones.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all">
                        {isLoading ? 'Generating...' : 'Generate Hooks'}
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
                                onCopy={() => handleCopy(result.hookText)}
                                isCopied={copiedHook === result.hookText}
                            />
                        ))}
                    </div>
                )}

                 {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Ready to grab some attention?</h3>
                        <p className="text-slate-500 mt-2">Fill out the form above to generate compelling hooks for your content.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default HookGenerator;
