
import React, { useState, useMemo } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { EmotionalTitle } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const EMOTIONAL_TITLE_PROMPT = `
You are a master copywriter with a deep understanding of human psychology. Your task is to generate emotionally compelling titles that drive engagement, clicks, and emotional response.

**INPUT:**
You will receive:
1.  **Base Topic/Keyword**: The core subject.
2.  **Emotional Trigger**: The specific emotion to target.
3.  **Target Audience**: The intended reader.

**TASK:**
Generate 10 title variations based on the input. For each title, you MUST:
1.  Use the specified emotional trigger to craft the headline.
2.  Create a compelling and relevant title that is optimized for search engines (50-60 characters ideally).
3.  Assign an 'impactScore' (0-100) representing its emotional resonance and click-worthiness.
4.  Calculate the exact 'characterCount'.
5.  Identify the 'triggerUsed'.

**EMOTIONAL TRIGGERS DATABASE:**
- **Curiosity:** "The Secret to...", "What They Don't Want You to Know About..."
- **Fear/FOMO:** "Warning:", "The Biggest Mistake You're Making With...", "Don't Miss Out On..."
- **Joy/Excitement:** "The Amazing...", "You Won't Believe...", "Get Ready For..."
- **Anger/Outrage:** "Why [Topic] is a Scam", "The Outrageous Truth About..."
- **Trust/Safety:** "The Proven Method for...", "The Only [Topic] Guide You'll Ever Need"
- **Belonging/Community:** "Join Thousands of...", "The Club for [Audience]..."

**OUTPUT FORMAT:**
You MUST return the output as a JSON array of objects, conforming to the provided schema. Each object must contain 'title', 'triggerUsed', 'impactScore', and 'characterCount'.
`;

const emotionalTriggers = [
    'Curiosity', 'Fear/FOMO', 'Joy/Excitement', 'Anger/Outrage', 'Trust/Safety', 'Belonging/Community'
];

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-600 dark:border-pink-400"></div>
        <p className="ml-4 text-slate-600 dark:text-slate-400">Generating Titles...</p>
    </div>
);

const ImpactMeter: React.FC<{ score: number }> = ({ score }) => {
    const getScoreStyle = (s: number) => {
        if (s <= 50) return { text: 'text-yellow-600 dark:text-yellow-400', bg: 'bg-yellow-500' };
        if (s <= 80) return { text: 'text-orange-600 dark:text-orange-400', bg: 'bg-orange-500' };
        return { text: 'text-red-600 dark:text-red-500', bg: 'bg-red-500' };
    };
    const style = getScoreStyle(score);
    const widthPercentage = Math.max(5, score); // give it a min width

    return (
        <div className="w-full">
            <div className="flex justify-between items-center mb-1">
                <span className={`text-sm font-bold ${style.text}`}>Emotional Impact</span>
                <span className={`text-sm font-medium ${style.text}`}>{score}/100</span>
            </div>
            <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2.5">
                <div className={`${style.bg} h-2.5 rounded-full transition-all duration-500`} style={{ width: `${widthPercentage}%` }}></div>
            </div>
        </div>
    );
};

interface ResultCardProps {
    result: EmotionalTitle;
    isFavorited: boolean;
    onToggleFavorite: () => void;
    onCopy: () => void;
    isCopied: boolean;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, isFavorited, onToggleFavorite, onCopy, isCopied }) => (
    <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow duration-200 flex flex-col gap-4">
        <div className="flex justify-between items-start gap-4">
            <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 flex-grow">{result.title}</h3>
            <div className="flex flex-col justify-start items-center gap-2 self-stretch">
                 <button onClick={onToggleFavorite} title={isFavorited ? "Remove from favorites" : "Add to favorites"} className="p-2 text-slate-500 dark:text-slate-400 hover:text-yellow-500 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 ${isFavorited ? 'text-yellow-400 fill-current' : 'text-slate-400'}`} viewBox="0 0 20 20" fill="none" stroke="currentColor">
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" strokeWidth="1.25" />
                    </svg>
                 </button>
                 <button onClick={onCopy} title="Copy title" className="p-2 text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
                     {isCopied ? (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                     ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                     )}
                </button>
            </div>
        </div>
        <ImpactMeter score={result.impactScore} />
        <div className="flex flex-wrap gap-x-3 gap-y-2 items-center text-xs">
            <span className="font-medium px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-900/50 text-rose-800 dark:text-rose-300">
                Trigger: {result.triggerUsed}
            </span>
            <span className="font-medium text-slate-500 dark:text-slate-400">
                Chars: {result.characterCount}
            </span>
        </div>
    </div>
);

const FaqAccordion: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => {
    const [isOpen, setIsOpen] = useState(false);
    return (
        <div className="border-b border-slate-200 dark:border-slate-700 last:border-b-0">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full text-left py-4 flex justify-between items-center text-slate-800 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 focus:outline-none"
            >
                <span className="font-medium">{title}</span>
                <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
            </button>
            {isOpen && <div className="pb-4 text-slate-600 dark:text-slate-400 space-y-2">{children}</div>}
        </div>
    );
};

interface EmotionalTitleGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const EmotionalTitleGenerator: React.FC<EmotionalTitleGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        topic: '',
        trigger: emotionalTriggers[0],
        audience: '',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<EmotionalTitle[]>([]);
    const [favorites, setFavorites] = useState<EmotionalTitle[]>([]);
    const [copiedTitle, setCopiedTitle] = useState<string | null>(null);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };
    
    const handleToggleFavorite = (titleToToggle: EmotionalTitle) => {
        setFavorites(prev => {
            const isAlreadyFavorited = prev.some(fav => fav.title === titleToToggle.title);
            return isAlreadyFavorited ? prev.filter(fav => fav.title !== titleToToggle.title) : [...prev, titleToToggle];
        });
    };

    const handleCopy = (title: string) => {
        navigator.clipboard.writeText(title);
        setCopiedTitle(title);
        setTimeout(() => setCopiedTitle(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.topic.trim()) {
            setError('Base Topic/Keyword is a required field.');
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

        const userInput = `
          **INPUT:**
          1. **Base Topic/Keyword**: "${formData.topic}"
          2. **Emotional Trigger**: "${formData.trigger}"
          3. **Target Audience**: "${formData.audience || 'General Audience'}"
        `;
        const fullPrompt = `${EMOTIONAL_TITLE_PROMPT}\n\n${userInput}`;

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
                                triggerUsed: { type: Type.STRING },
                                impactScore: { type: Type.INTEGER },
                                characterCount: { type: Type.INTEGER },
                            },
                            required: ["title", "triggerUsed", "impactScore", "characterCount"]
                        },
                    },
                },
            });

            const generatedTitles = JSON.parse(response.text);
            setResults(generatedTitles);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate titles. An API error occurred. Please try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const favoritedTitlesSet = useMemo(() => new Set(favorites.map(f => f.title)), [favorites]);
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500";
    const labelClasses = "block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1";

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">Emotional Title Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600 dark:text-slate-400">Craft titles that connect with your audience on a human level and drive clicks.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white dark:bg-slate-800 p-6 md:p-8 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
                    <div>
                        <label htmlFor="topic" className={labelClasses}>Base Topic / Keyword <span className="text-red-500">*</span></label>
                        <input type="text" id="topic" name="topic" value={formData.topic} onChange={handleInputChange} className={formFieldClasses} required placeholder="e.g., public speaking" />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="trigger" className={labelClasses}>Emotional Trigger</label>
                            <select id="trigger" name="trigger" value={formData.trigger} onChange={handleInputChange} className={formFieldClasses}>
                                {emotionalTriggers.map(t => <option key={t}>{t}</option>)}
                            </select>
                        </div>
                         <div>
                            <label htmlFor="audience" className={labelClasses}>Target Audience</label>
                            <input type="text" id="audience" name="audience" value={formData.audience} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., young professionals" />
                        </div>
                    </div>
                    <button type="submit" disabled={isLoading} className="w-full bg-rose-600 text-white font-bold py-3 px-4 rounded-md hover:bg-rose-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-rose-500 disabled:bg-slate-400 dark:disabled:bg-slate-600 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                         {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Generating...' : 'Generate Emotional Titles'}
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
                         <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {results.map((result, index) => (
                          <ResultCard 
                            key={index} 
                            result={result} 
                            isFavorited={favoritedTitlesSet.has(result.title)}
                            onToggleFavorite={() => handleToggleFavorite(result)}
                            onCopy={() => handleCopy(result.title)}
                            isCopied={copiedTitle === result.title}
                          />
                        ))}
                    </div>
                )}

                {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 dark:bg-slate-800/50 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700">
                        <h3 className="text-xl font-medium text-slate-700 dark:text-slate-200">Ready to make an impact?</h3>
                        <p className="text-slate-500 dark:text-slate-400 mt-2">Fill out the form above and your emotional titles will appear here.</p>
                    </div>
                )}
            </div>
            
            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
            
            <div className="mt-20 max-w-4xl mx-auto">
                 <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-4 text-center">Frequently Asked Questions</h2>
                 <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
                    <FaqAccordion title="Why use emotional titles?">
                        <p>Emotion is a powerful driver of human behavior. Titles that evoke a strong emotional response—whether it's curiosity, fear of missing out (FOMO), or excitement—are far more likely to be clicked than dry, factual titles. They create a personal connection with the reader before they've even read your content.</p>
                    </FaqAccordion>
                    <FaqAccordion title="What is an 'Impact Score'?">
                        <p>The Impact Score (0-100) is the AI's estimate of how strongly a title will resonate emotionally with the target audience. It considers the power of the trigger words, the directness of the emotional appeal, and its overall click-worthiness. Higher scores suggest a title that is more likely to grab attention.</p>
                    </FaqAccordion>
                    <FaqAccordion title="When should I use a negative emotion like 'Fear' or 'Anger'?">
                        <p>Negative emotions can be very powerful but should be used ethically and strategically. They work best for content that solves a major pain point or warns the reader about a common mistake. For example, a title like "The #1 Mistake Killing Your Houseplants" uses fear to attract readers who are struggling with this exact problem. Always ensure your content delivers on the promise and provides a helpful solution.</p>
                    </FaqAccordion>
                 </div>
            </div>
        </ToolPageLayout>
    );
};

export default EmotionalTitleGenerator;
