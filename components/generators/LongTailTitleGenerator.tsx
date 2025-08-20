
import React, { useState, useMemo } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { LongTailTitle } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';

const LONG_TAIL_PROMPT = `
You are an expert SEO strategist specializing in identifying low-competition, high-relevance content opportunities. Your task is to generate specific, long-tail titles that are more likely to rank well in search engines.

**INPUT:**
You will receive:
1.  **Primary Keyword/Topic**: The broad subject.
2.  **Target Audience**: The intended reader.
3.  **Content Type**: The format of the content.
4.  **Industry/Niche**: The specific field.
5.  **Tone Preference**: The desired voice.

**TASK:**
Generate 10 title variations based on the input. For each title, you MUST:
1.  **Create a highly specific, long-tail title.** Use strategies like adding qualifiers, numbers, dates, locations, asking questions, or using a problem-solution format.
2.  **Assess the competition.** Provide a 'competitionScore' from 0-100, where 0 is extremely low competition and 100 is very high.
3.  **Assign a 'competitionLevel'.** Based on the score, categorize it as 'Low' (0-40), 'Medium' (41-70), or 'High' (71-100).
4.  **Provide 'reasoning'.** Briefly explain WHY the title is considered low-competition (e.g., "Targets a specific user question," "Combines multiple niche concepts," "Uses a specific location and year").

**OUTPUT FORMAT:**
You MUST return the output as a JSON array of objects, conforming to the provided schema.
`;

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 dark:border-blue-400"></div>
        <p className="ml-4 text-slate-600 dark:text-slate-400">Generating Titles...</p>
    </div>
);

const CompetitionMeter: React.FC<{ score: number }> = ({ score }) => {
    const getScoreStyle = (s: number) => {
        if (s <= 40) return { text: 'text-green-600 dark:text-green-400', bg: 'bg-green-500', label: 'Low' };
        if (s <= 70) return { text: 'text-yellow-600 dark:text-yellow-400', bg: 'bg-yellow-500', label: 'Medium' };
        return { text: 'text-red-600 dark:text-red-500', bg: 'bg-red-500', label: 'High' };
    };
    const style = getScoreStyle(score);
    const widthPercentage = Math.max(5, score); // give it a min width

    return (
        <div className="w-full">
            <div className="flex justify-between items-center mb-1">
                <span className={`text-sm font-bold ${style.text}`}>Competition: {style.label}</span>
                <span className={`text-sm font-medium ${style.text}`}>{score}/100</span>
            </div>
            <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2.5">
                <div className={`${style.bg} h-2.5 rounded-full transition-all duration-500`} style={{ width: `${widthPercentage}%` }}></div>
            </div>
        </div>
    );
};


interface ResultCardProps {
    result: LongTailTitle;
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
        <CompetitionMeter score={result.competitionScore} />
        <p className="text-sm text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-700 p-2 rounded-md border border-slate-200 dark:border-slate-600">
            <strong>Reasoning:</strong> {result.reasoning}
        </p>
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
                <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
            </button>
            {isOpen && <div className="pb-4 text-slate-600 dark:text-slate-400 space-y-2">{children}</div>}
        </div>
    );
};

// --- MAIN COMPONENT ---

interface LongTailTitleGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const LongTailTitleGenerator: React.FC<LongTailTitleGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const [formData, setFormData] = useState({
        primaryKeyword: '',
        targetAudience: '',
        contentType: 'Blog Post',
        niche: '',
        toneOfVoice: 'Professional',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<LongTailTitle[]>([]);
    const [favorites, setFavorites] = useState<LongTailTitle[]>([]);
    const [copiedTitle, setCopiedTitle] = useState<string | null>(null);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };
    
    const handleToggleFavorite = (titleToToggle: LongTailTitle) => {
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
        if (!formData.primaryKeyword.trim()) {
            setError('Primary Keyword is a required field.');
            return;
        }

        setIsLoading(true);
        setError(null);
        setResults([]);
        setFavorites([]);

        const userInput = `
          **INPUT:**
          1. **Primary Keyword/Topic**: "${formData.primaryKeyword}"
          2. **Target Audience**: "${formData.targetAudience || 'General Audience'}"
          3. **Content Type**: "${formData.contentType}"
          4. **Industry/Niche**: "${formData.niche || 'General'}"
          5. **Tone Preference**: "${formData.toneOfVoice}"
        `;
        const fullPrompt = `${LONG_TAIL_PROMPT}\n\n${userInput}`;

        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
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
                                competitionScore: { type: Type.INTEGER },
                                competitionLevel: { type: Type.STRING, enum: ['Low', 'Medium', 'High'] },
                                reasoning: { type: Type.STRING },
                            },
                            required: ["title", "competitionScore", "competitionLevel", "reasoning"]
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
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">Low-Competition Title Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600 dark:text-slate-400">Uncover hidden ranking opportunities by generating specific, long-tail titles.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white dark:bg-slate-800 p-6 md:p-8 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
                     <div>
                        <label htmlFor="primaryKeyword" className={labelClasses}>Primary Keyword / Topic <span className="text-red-500">*</span></label>
                        <input type="text" id="primaryKeyword" name="primaryKeyword" value={formData.primaryKeyword} onChange={handleInputChange} className={formFieldClasses} required placeholder="e.g., home gardening" />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="targetAudience" className={labelClasses}>Target Audience</label>
                            <input type="text" id="targetAudience" name="targetAudience" value={formData.targetAudience} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., apartment dwellers" />
                        </div>
                         <div>
                            <label htmlFor="niche" className={labelClasses}>Industry / Niche</label>
                            <input type="text" id="niche" name="niche" value={formData.niche} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., organic hydroponics" />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                       <div>
                            <label htmlFor="contentType" className={labelClasses}>Content Type</label>
                            <select id="contentType" name="contentType" value={formData.contentType} onChange={handleInputChange} className={formFieldClasses}>
                                <option>Blog Post</option>
                                <option>Video</option>
                                <option>Product Page</option>
                                <option>Course</option>
                                <option>Podcast Episode</option>
                            </select>
                        </div>
                        <div>
                            <label htmlFor="toneOfVoice" className={labelClasses}>Tone of Voice</label>
                            <select id="toneOfVoice" name="toneOfVoice" value={formData.toneOfVoice} onChange={handleInputChange} className={formFieldClasses}>
                                <option>Professional</option>
                                <option>Casual</option>
                                <option>Urgent</option>
                                <option>Friendly</option>
                                <option>Inspirational</option>
                            </select>
                        </div>
                    </div>
                    <button type="submit" disabled={isLoading} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 dark:disabled:bg-slate-600 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                         {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Generating...' : 'Generate Low-Competition Titles'}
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
                     <div className="space-y-4">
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
                        <h3 className="text-xl font-medium text-slate-700 dark:text-slate-200">Find your SEO niche</h3>
                        <p className="text-slate-500 dark:text-slate-400 mt-2">Fill out the form above and your low-competition titles will appear here.</p>
                    </div>
                )}
            </div>
            
            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />

            <div className="mt-20 max-w-4xl mx-auto">
                 <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-4 text-center">Frequently Asked Questions</h2>
                 <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
                    <FaqAccordion title="What is a 'long-tail' title?">
                        <p>A long-tail title uses a longer, more specific keyword phrase. While fewer people search for these phrases compared to broad keywords, the traffic they attract is often more targeted and more likely to convert. For example, instead of "baking bread" (broad), a long-tail title might be "how to bake sourdough bread without a dutch oven" (specific).</p>
                    </FaqAccordion>
                    <FaqAccordion title="How does the AI determine the 'Competition Score'?">
                        <p>The AI assesses several factors to estimate competition. It gives lower scores to titles that are longer, ask a very specific question, mention a niche audience or location, or combine multiple topics. These are all indicators that the title targets a smaller, more focused search query, which typically has less competition from large, authoritative websites.</p>
                    </FaqAccordion>
                    <FaqAccordion title="Is a 'Low' competition score always better?">
                        <p>Not necessarily. A low competition score means it may be easier to rank, but it might also mean very few people are searching for that exact term. The best strategy is to find a balance: a title that is specific enough to avoid heavy competition, but still addresses a problem or question that a meaningful number of people in your target audience have.</p>
                    </FaqAccordion>
                     <FaqAccordion title="How should I use the 'Reasoning' section?">
                        <p>The 'Reasoning' tells you the "why" behind the score. Use it to understand the principles of creating low-competition titles. If you see a pattern in the reasoning for titles you like (e.g., they all "target a specific user question"), you can apply that strategy to your own title brainstorming in the future.</p>
                    </FaqAccordion>
                 </div>
            </div>
        </ToolPageLayout>
    );
};

export default LongTailTitleGenerator;