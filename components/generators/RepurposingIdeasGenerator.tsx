
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { RepurposingIdeasResult, RepurposingIdea } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const REPURPOSING_IDEAS_PROMPT = `
**ROLE AND GOAL:**
You are "RepurposeMax AI," an expert content strategist specializing in maximizing content value. Your goal is to take a piece of existing content and generate a variety of creative, strategic ideas for repurposing it into new formats for different platforms.

**CONTEXT & REPURPOSING STRATEGIES:**
- **Atomization:** Breaking down a large piece of content (like a blog post) into smaller, bite-sized pieces (like tweets, Instagram posts, or short video clips).
- **Format Shifting:** Changing the medium of the content (e.g., blog post to podcast episode, video to infographic).
- **Audience Adaptation:** Tailoring the angle of the content for a different audience segment or platform culture.

**TASK INSTRUCTIONS:**
1.  **Analyze Inputs:** Deeply understand the user's **Existing Content Summary** and its **Original Format**.
2.  **Generate Ideas:** Create 5-7 distinct repurposing ideas.
3.  **Provide Strategic Details:** For each idea, you MUST provide:
    -   'newFormat': The new format for the content (e.g., "Twitter Thread," "YouTube Short," "Infographic," "LinkedIn Carousel").
    -   'platform': The target platform for the new content.
    -   'title': A compelling, new title or hook for the repurposed content.
    -   'strategy': A brief explanation of the repurposing strategy and why it's effective (e.g., "Atomizes the key stats into a shareable infographic for Pinterest," "Adapts the professional tone for a more casual LinkedIn post").

**INPUTS FROM USER:**
*   **Existing Content Summary:** [User's content summary]
*   **Original Format:** [User's original format]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects, conforming to the specified schema.
`;

const originalFormats = ['Blog Post', 'Video', 'Podcast Episode', 'Webinar', 'Case Study', 'Research Paper'];

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Generating Ideas...</p>
    </div>
);

interface ResultCardProps {
    result: RepurposingIdea;
    onCopy: () => void;
    isCopied: boolean;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, onCopy, isCopied }) => (
    <div className="bg-white border border-slate-200 rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200 p-4">
        <div className="flex justify-between items-start gap-3">
            <div className="flex-grow">
                <h3 className="text-lg font-bold text-slate-800">{result.title}</h3>
                <div className="mt-2 flex items-center gap-3 text-xs">
                    <span className="font-semibold bg-blue-100 text-blue-800 px-2 py-1 rounded-full">New Format: {result.newFormat}</span>
                    <span className="font-semibold bg-green-100 text-green-800 px-2 py-1 rounded-full">Platform: {result.platform}</span>
                </div>
                <p className="text-sm text-slate-600 mt-3 bg-slate-50 p-2 rounded-md border border-slate-200">
                    <strong>Strategy:</strong> {result.strategy}
                </p>
            </div>
            <button onClick={onCopy} title="Copy Idea" className="p-2 text-slate-400 hover:text-blue-600 rounded-full hover:bg-slate-100 transition-colors">
                {isCopied ? (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                )}
            </button>
        </div>
    </div>
);

interface RepurposingIdeasGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const RepurposingIdeasGenerator: React.FC<RepurposingIdeasGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        contentSummary: '',
        originalFormat: originalFormats[0],
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<RepurposingIdeasResult>([]);
    const [copiedIdea, setCopiedIdea] = useState<string | null>(null);

    const handleCopy = (idea: RepurposingIdea) => {
        const textToCopy = `Title: ${idea.title}\nFormat: ${idea.newFormat}\nPlatform: ${idea.platform}\nStrategy: ${idea.strategy}`;
        navigator.clipboard.writeText(textToCopy);
        setCopiedIdea(idea.title);
        setTimeout(() => setCopiedIdea(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.contentSummary.trim()) {
            setError('Content Summary is a required field.');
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
          *   **Existing Content Summary:** \`${formData.contentSummary}\`
          *   **Original Format:** \`${formData.originalFormat}\`
        `;
        const fullPrompt = `${REPURPOSING_IDEAS_PROMPT}\n\n${userInput}`;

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
                                newFormat: { type: Type.STRING },
                                platform: { type: Type.STRING },
                                title: { type: Type.STRING },
                                strategy: { type: Type.STRING },
                            },
                            required: ["newFormat", "platform", "title", "strategy"]
                        },
                    },
                },
            });

            const ideaResults = JSON.parse(response.text);
            setResults(ideaResults);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate ideas. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.contentSummary.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Repurposing Ideas Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Get more value from your content by transforming it into new formats for different platforms.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div>
                        <label htmlFor="contentSummary" className={labelClasses}>Existing Content Summary {requiredSpan}</label>
                        <textarea id="contentSummary" name="contentSummary" value={formData.contentSummary} onChange={e => setFormData(p => ({...p, contentSummary: e.target.value}))} className={formFieldClasses} required rows={6} placeholder="Summarize your existing blog post, video script, or podcast episode here..."></textarea>
                    </div>
                    <div>
                        <label htmlFor="originalFormat" className={labelClasses}>Original Format</label>
                        <select id="originalFormat" name="originalFormat" value={formData.originalFormat} onChange={e => setFormData(p => ({...p, originalFormat: e.target.value}))} className={formFieldClasses}>
                            {originalFormats.map(f => <option key={f} value={f}>{f}</option>)}
                        </select>
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                        {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Generating Ideas...' : 'Generate Repurposing Ideas'}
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
                                onCopy={() => handleCopy(result)}
                                isCopied={copiedIdea === result.title}
                            />
                        ))}
                    </div>
                )}

                {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Work smarter, not harder.</h3>
                        <p className="text-slate-500 mt-2">Enter a summary of your content above to find new ways to share it.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default RepurposingIdeasGenerator;
