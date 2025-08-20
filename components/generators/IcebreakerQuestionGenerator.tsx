

import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { IcebreakerQuestion } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const ICEBREAKER_PROMPT = `
**ROLE AND GOAL:**
You are "ConvoStarter AI," an expert in communication and team dynamics. Your goal is to generate engaging, context-appropriate icebreaker questions that help people connect, whether in a professional, personal, or creative setting.

**CONTEXT & BEST PRACTICES:**
- **Match the Context:** A question for a corporate team-building event should be different from one for a first date.
- **Vary the Depth:** Offer a mix of light, fun questions and deeper, more thought-provoking ones as requested.
- **Be Inclusive & Safe:** All questions must be appropriate, inclusive, and safe for all participants. Avoid overly personal, controversial, or sensitive topics unless specifically requested in a "Deep" context.
- **Spark, Don't Intimidate:** A good icebreaker is easy to answer but can lead to interesting conversations.

**TASK INSTRUCTIONS:**
1.  **Analyze User Inputs:** Deeply understand the user's chosen **Category**, **Difficulty Level**, and the desired **Number of Questions**.
2.  **Generate Questions:** Create the specified number of unique icebreaker questions that perfectly match the context.
3.  **Provide Strategic Details for Each Question:**
    -   'question': The icebreaker question text.
    -   'category': The category the question belongs to (must match user input).
    -   'difficulty': The difficulty level ('Light', 'Medium', 'Deep').
    -   'engagementScore' (1-10): A rating of the question's potential to spark an interesting conversation.

**INPUTS FROM USER:**
*   **Category:** [User's chosen category]
*   **Difficulty Level:** [User's chosen difficulty]
*   **Number of Questions:** [User's chosen number]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects, conforming to the specified schema.
`;

const categories = ['Professional', 'Personal', 'Creative', 'Team Building', 'Virtual Events', 'Dating', 'Friendship', 'Networking'];
const difficulties: ('Light' | 'Medium' | 'Deep')[] = ['Light', 'Medium', 'Deep'];

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Generating Questions...</p>
    </div>
);

interface ResultCardProps {
    result: IcebreakerQuestion;
    onCopy: () => void;
    isCopied: boolean;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, onCopy, isCopied }) => {
    const getDifficultyColor = (level: string) => {
        if (level === 'Light') return 'bg-green-100 text-green-800';
        if (level === 'Medium') return 'bg-yellow-100 text-yellow-800';
        if (level === 'Deep') return 'bg-red-100 text-red-800';
        return 'bg-slate-100 text-slate-800';
    };

    return (
        <div className="bg-white border border-slate-200 rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200 p-4">
            <div className="flex justify-between items-start gap-3">
                <p className="text-slate-800 flex-grow">{result.question}</p>
                <button onClick={onCopy} title="Copy Question" className="p-2 text-slate-400 hover:text-blue-600 rounded-full hover:bg-slate-100 transition-colors flex-shrink-0">
                     {isCopied ? (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                     ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                     )}
                </button>
            </div>
            <div className="mt-3 flex items-center gap-2 text-xs">
                <span className={`font-semibold px-2 py-1 rounded-full ${getDifficultyColor(result.difficulty)}`}>{result.difficulty}</span>
                <span className="font-semibold text-slate-600">Engagement: {result.engagementScore}/10</span>
            </div>
        </div>
    );
};

// --- MAIN COMPONENT ---

interface IcebreakerQuestionGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const IcebreakerQuestionGenerator: React.FC<IcebreakerQuestionGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        category: categories[0],
        difficulty: difficulties[0],
        count: '5',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<IcebreakerQuestion[]>([]);
    const [copiedQuestion, setCopiedQuestion] = useState<string | null>(null);

    const handleCopy = (question: string) => {
        navigator.clipboard.writeText(question);
        setCopiedQuestion(question);
        setTimeout(() => setCopiedQuestion(null), 2000);
    };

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
*   **Category:** \`${formData.category}\`
*   **Difficulty Level:** \`${formData.difficulty}\`
*   **Number of Questions:** \`${formData.count}\`
`;
        const fullPrompt = `${ICEBREAKER_PROMPT}\n\n${userInput}`;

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
                                question: { type: Type.STRING },
                                category: { type: Type.STRING },
                                difficulty: { type: Type.STRING },
                                engagementScore: { type: Type.INTEGER },
                            },
                        },
                    },
                },
            });

            const questionResults = JSON.parse(response.text);
            setResults(questionResults);

        } catch (err) {
            console.error(err);
            setError(`Failed to generate questions. Please try again. Details: ${err instanceof Error ? err.message : 'Unknown error'}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Icebreaker Question Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Generate engaging icebreaker questions for any situation, from team meetings to social events.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                     <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <label htmlFor="category" className={labelClasses}>Category</label>
                            <select id="category" name="category" value={formData.category} onChange={e => setFormData(p => ({...p, category: e.target.value}))} className={formFieldClasses}>
                                {categories.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="difficulty" className={labelClasses}>Difficulty</label>
                            <select id="difficulty" name="difficulty" value={formData.difficulty} onChange={e => setFormData(p => ({...p, difficulty: e.target.value as any}))} className={formFieldClasses}>
                                {difficulties.map(d => <option key={d} value={d}>{d}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="count" className={labelClasses}>Number of Questions</label>
                            <select id="count" name="count" value={formData.count} onChange={e => setFormData(p => ({...p, count: e.target.value}))} className={formFieldClasses}>
                                <option value="5">5</option>
                                <option value="10">10</option>
                                <option value="15">15</option>
                            </select>
                        </div>
                    </div>
                    <button type="submit" disabled={isLoading} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all">
                        {isLoading ? 'Generating...' : 'Generate Questions'}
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
                                onCopy={() => handleCopy(result.question)}
                                isCopied={copiedQuestion === result.question}
                            />
                        ))}
                    </div>
                )}

                 {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Ready to break the ice?</h3>
                        <p className="text-slate-500 mt-2">Select your options above to generate some great conversation starters.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default IcebreakerQuestionGenerator;
