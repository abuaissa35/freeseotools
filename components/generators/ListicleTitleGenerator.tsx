
import React, { useState, useMemo } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { ListicleTitle } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const LISTICLE_TITLE_PROMPT = `
You are an expert copywriter specializing in creating high-engagement listicle titles. Your task is to generate compelling, click-worthy titles for list-style articles using popular formats.

**INPUT:**
You will receive:
1.  **Topic/Keyword**: The core subject matter.
2.  **Listicle Format**: The desired structure for the title.
3.  **Number**: The specific number to use in the listicle.
4.  **Tone**: The desired tone of voice.
5.  **Target Audience**: The intended reader.
6.  **Include Year**: Whether to add the current year for freshness.

**TASK:**
Generate 10 title variations based on the input. For each title, you MUST:
1.  **Strictly adhere to the requested 'Listicle Format' and 'Number'.**
2.  **Incorporate the 'Topic' naturally.**
3.  **Reflect the specified 'Tone' and 'Target Audience'.**
4.  **Calculate an 'engagementScore' (0-100).** This score represents the title's potential to attract clicks, based on clarity, intrigue, power words, and benefit.
5.  **Identify the 'formatUsed'.** This should be the exact format provided in the input.
6.  **Calculate the exact 'characterCount'.**
7.  If requested, include the current year.

**LISTICLE FORMATS DATABASE:**
- Top X
- Best X
- Ultimate Guide to X
- Complete List of X
- Essential X
- Must-Have X
- X That Will Change Your Life
- Surprising X
- Proven X
- Expert-Approved X
- Game-Changing X
- X Ways to...
- X Tips for...
- X Reasons Why...

**OUTPUT FORMAT:**
You MUST return the output as a JSON array of objects, conforming to the provided schema.
`;

const listicleFormats = [
    'Top X', 'Best X', 'Ultimate Guide to X', 'Complete List of X', 'Essential X', 'Must-Have X', 'X That Will Change Your Life', 'Surprising X', 'Proven X', 'Expert-Approved X', 'Game-Changing X', 'X Ways to...', 'X Tips for...', 'X Reasons Why...'
];

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 dark:border-blue-400"></div>
        <p className="ml-4 text-slate-600 dark:text-slate-400">Generating Titles...</p>
    </div>
);

interface ResultCardProps {
    result: ListicleTitle;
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
                        <span className="font-medium px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900/50 text-indigo-800 dark:text-indigo-300">
                            Format: {result.formatUsed}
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

interface ListicleTitleGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const ListicleTitleGenerator: React.FC<ListicleTitleGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        topic: '',
        format: 'Top X',
        number: '10',
        tone: 'Casual/Conversational',
        audience: '',
        includeYear: true,
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<ListicleTitle[]>([]);
    const [favorites, setFavorites] = useState<ListicleTitle[]>([]);
    const [copiedTitle, setCopiedTitle] = useState<string | null>(null);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        const isCheckbox = type === 'checkbox';
        setFormData(prev => ({ ...prev, [name]: isCheckbox ? (e.target as HTMLInputElement).checked : value }));
    };

    const handleToggleFavorite = (titleToToggle: ListicleTitle) => {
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
        if (!formData.topic.trim()) {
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

        const userInput = `
          **INPUT:**
          1. **Topic/Keyword**: "${formData.topic}"
          2. **Listicle Format**: "${formData.format.replace('X', formData.number)}"
          3. **Number**: ${formData.number}
          4. **Tone**: "${formData.tone}"
          5. **Target Audience**: "${formData.audience || 'General Audience'}"
          6. **Include Year**: ${formData.includeYear}
        `;
        const fullPrompt = `${LISTICLE_TITLE_PROMPT}\n\n${userInput}`;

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
                                formatUsed: { type: Type.STRING },
                                engagementScore: { type: Type.INTEGER },
                                characterCount: { type: Type.INTEGER },
                            },
                            required: ["title", "formatUsed", "engagementScore", "characterCount"]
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
    
    const favoritedTitlesSet = useMemo(() => new Set(favorites.map(f => f.title)), [favorites]);
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500";
    const labelClasses = "block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1";

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">Listicle Title Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600 dark:text-slate-400">Quickly generate click-worthy titles for your "Top 10" and "Best 5" style articles.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white dark:bg-slate-800 p-6 md:p-8 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
                    <div>
                        <label htmlFor="topic" className={labelClasses}>Topic / Keyword <span className="text-red-500">*</span></label>
                        <input type="text" id="topic" name="topic" value={formData.topic} onChange={handleInputChange} className={formFieldClasses} required placeholder="e.g., productivity hacks" />
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                       <div>
                            <label htmlFor="format" className={labelClasses}>Listicle Format</label>
                            <select id="format" name="format" value={formData.format} onChange={handleInputChange} className={formFieldClasses}>
                                {listicleFormats.map(f => <option key={f}>{f}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="number" className={labelClasses}>Number (X)</label>
                            <input type="number" id="number" name="number" value={formData.number} onChange={handleInputChange} className={formFieldClasses} min="1" max="100" />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                       <div>
                            <label htmlFor="tone" className={labelClasses}>Tone</label>
                            <select id="tone" name="tone" value={formData.tone} onChange={handleInputChange} className={formFieldClasses}>
                                <option>Casual/Conversational</option>
                                <option>Professional</option>
                                <option>Urgent/Compelling</option>
                                <option>Educational</option>
                                <option>Trendy/Hip</option>
                                <option>Authoritative/Expert</option>
                            </select>
                        </div>
                         <div>
                            <label htmlFor="audience" className={labelClasses}>Target Audience</label>
                            <input type="text" id="audience" name="audience" value={formData.audience} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., for students" />
                        </div>
                    </div>
                    
                    <div className="flex items-center gap-3">
                        <input type="checkbox" id="includeYear" name="includeYear" checked={formData.includeYear} onChange={handleInputChange} className="h-4 w-4 rounded border-gray-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500 bg-slate-100 dark:bg-slate-700"/>
                        <label htmlFor="includeYear" className="text-sm font-medium text-slate-700 dark:text-slate-300">Include current year (for freshness)</label>
                    </div>

                    <button type="submit" disabled={isLoading} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 dark:disabled:bg-slate-600 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                        {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Generating...' : 'Generate Listicle Titles'}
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
                        <h3 className="text-xl font-medium text-slate-700 dark:text-slate-200">Let's make a list!</h3>
                        <p className="text-slate-500 dark:text-slate-400 mt-2">Fill out the form above and your listicle titles will appear here.</p>
                    </div>
                )}
            </div>
            
            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />

            <div className="mt-20 max-w-4xl mx-auto">
                 <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-4 text-center">Frequently Asked Questions</h2>
                 <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
                    <FaqAccordion title="Why are listicles so effective?">
                        <p>Listicles are popular because they make a clear promise to the reader. The numbered format suggests the content will be well-organized, easy to scan, and quick to digest. This appeals to our brains, which are always looking for efficient ways to process information.</p>
                    </FaqAccordion>
                    <FaqAccordion title="What makes a good listicle title?">
                        <p>A great listicle title is specific and benefit-driven. It uses a number to set expectations, a clear topic, and often includes adjectives or power words to create intrigue. For example, "10 Easy Ways to Improve Your Sleep" is better than "Ways to Sleep Better."</p>
                    </FaqAccordion>
                    <FaqAccordion title="What is the 'Engagement Score'?">
                        <p>The Engagement Score (0-100) is the AI's estimate of how likely the title is to be clicked. It analyzes factors like the use of strong, interesting adjectives, whether it promises a clear benefit, and its overall clarity. Use it as a guide to compare the relative strength of different titles.</p>
                    </FaqAccordion>
                     <FaqAccordion title="Should I always use odd numbers?">
                        <p>There's a popular copywriting theory that odd numbers feel more authentic and less "packaged" than even numbers, which can make them more intriguing. While not a strict rule, it's a good principle to test. This tool allows you to use any number you like, so you can experiment and see what works best for your audience.</p>
                    </FaqAccordion>
                 </div>
            </div>
        </ToolPageLayout>
    );
};

export default ListicleTitleGenerator;
