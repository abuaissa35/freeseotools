
import React, { useState, useMemo } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { QuestionTitle } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const QUESTION_TITLE_PROMPT = `
You are an expert copywriter specializing in creating engaging, question-based titles. Your task is to generate compelling titles for a given topic in three specific formats: "How to", "What is", and "Why does".

**INPUT:**
You will receive:
1.  **Topic/Keyword**: The core subject matter.

**TASK:**
Generate 5-7 title variations for EACH of the three categories ("How to", "What is", "Why does"). For each title generated, you MUST:
1.  **Create a compelling, natural-sounding question-based title** that accurately reflects its category.
2.  **Assign the correct 'category'**: 'How to', 'What is', or 'Why does'.
3.  **Calculate an 'engagementScore' (0-100).** This score represents the title's potential to attract clicks by creating curiosity and promising a valuable answer.
4.  **Calculate the exact 'characterCount'.**

**TITLE STRUCTURE GUIDELINES:**
-   **"How to" Titles**: Should be action-oriented and instructional. Examples: "How to [Action] [Topic] Without [Common Problem]", "How to [Action] [Topic] Like an Expert".
-   **"What is" Titles**: Should be explanatory and definitional. Examples: "What is [Topic] and Why It Matters", "What is [Topic]: A Beginner's Guide".
-   **"Why does" Titles**: Should be analytical and reasoning-based. Examples: "Why Does [Topic] Affect [Outcome]?", "Why Does Everyone Talk About [Topic]?".

**OUTPUT FORMAT:**
You MUST return the output as a single flat JSON array of objects, conforming to the provided schema. Do not nest the arrays by category.
`;

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 dark:border-blue-400"></div>
        <p className="ml-4 text-slate-600 dark:text-slate-400">Generating Titles...</p>
    </div>
);

interface ResultCardProps {
    result: QuestionTitle;
    isFavorited: boolean;
    onToggleFavorite: () => void;
    onCopy: () => void;
    isCopied: boolean;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, isFavorited, onToggleFavorite, onCopy, isCopied }) => {
    const getScoreColor = (s: number) => {
        if (s < 50) return 'text-orange-500';
        if (s < 80) return 'text-yellow-600';
        return 'text-green-600';
    };

    return (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow duration-200">
            <div className="flex justify-between items-start gap-4">
                <div className="flex-grow">
                    <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">{result.title}</h3>
                    <div className="mt-2 flex flex-wrap gap-x-3 gap-y-2 items-center text-xs">
                        <span className={`font-bold px-2 py-0.5 rounded-full bg-green-100 dark:bg-green-900/50 ${getScoreColor(result.engagementScore)}`}>
                            Engagement: {result.engagementScore}
                        </span>
                        <span className="font-medium text-slate-500 dark:text-slate-400">
                            Chars: {result.characterCount}
                        </span>
                    </div>
                </div>
                <div className="flex flex-col justify-start items-center gap-2 self-stretch">
                    <button onClick={onToggleFavorite} title={isFavorited ? "Remove from favorites" : "Add to favorites"} className="p-2 text-slate-500 dark:text-slate-400 hover:text-yellow-500 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
                        <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 ${isFavorited ? 'text-yellow-400 fill-current' : 'text-slate-400'}`} viewBox="0 0 20 20" fill="none" stroke="currentColor">
                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" strokeWidth="1.25" />
                        </svg>
                    </button>
                    <button onClick={onCopy} title="Copy title" className="p-2 text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
                        {isCopied ? (
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                        ) : (
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                            </svg>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
};

const FaqAccordion: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => {
    const [isOpen, setIsOpen] = useState(false);
    return (
        <div className="border-b border-slate-200 dark:border-slate-700 last:border-b-0">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full text-left py-4 flex justify-between items-center text-slate-800 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 focus:outline-none"
            >
                <span className="font-medium">{title}</span>
                <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
            </button>
            {isOpen && <div className="pb-4 text-slate-600 dark:text-slate-400 space-y-2">{children}</div>}
        </div>
    );
};

// --- MAIN COMPONENT ---

interface QuestionbasedTitleGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const QuestionbasedTitleGenerator: React.FC<QuestionbasedTitleGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [topic, setTopic] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<QuestionTitle[]>([]);
    const [favorites, setFavorites] = useState<QuestionTitle[]>([]);
    const [copiedTitle, setCopiedTitle] = useState<string | null>(null);

    const handleToggleFavorite = (titleToToggle: QuestionTitle) => {
        setFavorites(prev => {
            const isAlreadyFavorited = prev.some(fav => fav.title === titleToToggle.title);
            if (isAlreadyFavorited) {
                return prev.filter(fav => fav.title !== titleToToggle.title);
            } else {
                return [...prev, titleToToggle];
            }
        });
    };

    const handleCopy = (title: string) => {
        navigator.clipboard.writeText(title);
        setCopiedTitle(title);
        setTimeout(() => setCopiedTitle(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!topic.trim()) {
            setError('Topic/Keyword is a required field.');
            return;
        }

        if (!apiKey) {
            setError('API Key not found. Please set your Gemini API Key in the settings.');
            return;
        }

        setIsLoading(true);
        setError(null);
        setResults([]);
        setFavorites([]);

        const userInput = `**Topic/Keyword**: "${topic}"`;
        const fullPrompt = `${QUESTION_TITLE_PROMPT}\n\n${userInput}`;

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
                                category: { type: Type.STRING, enum: ['How to', 'What is', 'Why does'] },
                                engagementScore: { type: Type.INTEGER },
                                characterCount: { type: Type.INTEGER },
                            },
                            required: ["title", "category", "engagementScore", "characterCount"]
                        },
                    },
                },
            });

            const generatedTitles = JSON.parse(response.text);
            setResults(generatedTitles);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate titles. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const processedResults = useMemo(() => {
        return results.reduce((acc, current) => {
            (acc[current.category] = acc[current.category] || []).push(current);
            return acc;
        }, {} as Record<string, QuestionTitle[]>);
    }, [results]);
    
    const favoritedTitlesSet = useMemo(() => new Set(favorites.map(f => f.title)), [favorites]);

    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500";
    const labelClasses = "block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1";

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">Question-based Title Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600 dark:text-slate-400">Generate engaging titles that answer your audience's burning questions.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white dark:bg-slate-800 p-6 md:p-8 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
                    <div>
                        <label htmlFor="topic" className={labelClasses}>Topic / Keyword <span className="text-red-500">*</span></label>
                        <input type="text" id="topic" name="topic" value={topic} onChange={(e) => setTopic(e.target.value)} className={formFieldClasses} required placeholder="e.g., intermittent fasting" />
                    </div>
                    
                    <button type="submit" disabled={isLoading} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 dark:disabled:bg-slate-600 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                        {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Generating...' : 'Generate Question Titles'}
                    </button>
                </form>
            </div>

            <div className="mt-12 max-w-4xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                 {favorites.length > 0 && (
                    <div className="mb-8">
                        <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-yellow-500" viewBox="0 0 20 20" fill="currentColor"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg>
                            Favorited Titles
                        </h2>
                         <div className="space-y-4">
                            {favorites.map((result, index) => (
                                <ResultCard 
                                    key={`fav-${index}`} 
                                    result={result} 
                                    isFavorited={true}
                                    onToggleFavorite={() => handleToggleFavorite(result)}
                                    onCopy={() => handleCopy(result.title)}
                                    isCopied={copiedTitle === result.title}
                                />
                            ))}
                        </div>
                        <hr className="my-8 border-slate-200 dark:border-slate-700"/>
                    </div>
                )}

                {!isLoading && results.length > 0 && (
                     <div className="space-y-8">
                        {Object.entries(processedResults).map(([category, titles]) => (
                            <div key={category}>
                                <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-3 pb-2 border-b-2 border-blue-200 dark:border-blue-800">{category}</h2>
                                <div className="space-y-3">
                                    {titles.map((result) => (
                                        <ResultCard
                                            key={result.title}
                                            result={result}
                                            isFavorited={favoritedTitlesSet.has(result.title)}
                                            onToggleFavorite={() => handleToggleFavorite(result)}
                                            onCopy={() => handleCopy(result.title)}
                                            isCopied={copiedTitle === result.title}
                                        />
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 dark:bg-slate-800/50 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700">
                        <h3 className="text-xl font-medium text-slate-700 dark:text-slate-200">Ask away!</h3>
                        <p className="text-slate-500 dark:text-slate-400 mt-2">Enter a topic above and your question-based titles will appear here.</p>
                    </div>
                )}
            </div>
            
            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />

            <div className="mt-20 max-w-4xl mx-auto">
                 <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-4 text-center">Frequently Asked Questions</h2>
                 <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
                    <FaqAccordion title="Why should I use question-based titles?">
                        <p>Question-based titles are powerful because they directly match what users are typing into search engines. They tap into natural curiosity and promise a direct answer to a specific problem, which can lead to higher click-through rates and better engagement.</p>
                    </FaqAccordion>
                    <FaqAccordion title="What is the difference between 'How to', 'What is', and 'Why does'?">
                        <ul className="list-disc list-inside mt-2 space-y-2">
                            <li><strong>'How to'</strong> titles are for procedural or instructional content. They promise a solution or a step-by-step guide to achieve a goal.</li>
                            <li><strong>'What is'</strong> titles are for explanatory or definitional content. They are perfect for introducing a concept to beginners or clarifying a complex topic.</li>
                            <li><strong>'Why does'</strong> titles are for analytical or reasoning-based content. They explore the causes and effects behind a phenomenon, satisfying a deeper level of curiosity.</li>
                        </ul>
                    </FaqAccordion>
                    <FaqAccordion title="What is the 'Engagement Score'?">
                        <p>The Engagement Score (0-100) is the AI's estimate of how compelling and clickable your title is. It considers factors like the clarity of the question, the implied benefit to the reader, and the use of intriguing language. Use it to compare different variations and choose the strongest ones.</p>
                    </FaqAccordion>
                    <FaqAccordion title="How can I get the best results from this tool?">
                        <p>For best results, be specific but not overly narrow with your topic. For example, instead of just "coffee," try "cold brew coffee at home." This gives the AI enough context to generate relevant and interesting questions across all three categories.</p>
                    </FaqAccordion>
                 </div>
            </div>
        </ToolPageLayout>
    );
};

export default QuestionbasedTitleGenerator;
