
import React, { useState, useMemo } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { AbTitleVariation, PlatformLimits } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';

const AB_TITLE_PROMPT = `
You are an expert A/B testing copywriter specializing in creating high-engagement headlines. Your task is to generate a diverse set of title variations for a given topic, using multiple proven copywriting strategies.

**INPUT:**
You will receive:
1.  **Topic/Primary Keyword**: The core subject of the content.
2.  **Content Type**: e.g., Blog Post, Video, Landing Page.
3.  **Target Audience**: The intended reader.

**TASK:**
Generate 8-12 title variations based on the input. For each title, you must:
1.  Use a specific strategy from the list below. Try to use a variety of strategies.
2.  Create a compelling and relevant title.
3.  Assign a mock 'engagementScore' (1-100) representing its potential to attract clicks from the target audience.
4.  Calculate the exact 'characterCount'.

**STRATEGIES TO USE:**
- **Emotional/Power Words**: Use words that trigger a strong emotional response (e.g., "Amazing", "Warning", "Secret", "Guaranteed").
- **Question-Based**: Pose a question that the content answers, sparking curiosity.
- **Listicle/Numbered**: Use numbers to promise a structured, easy-to-digest format (e.g., "7 Ways to...").
- **How-To/Guide**: Clearly state that the content is a guide or tutorial.
- **Benefit-Driven**: Focus on the value or positive outcome the reader will get.
- **Urgency/Scarcity**: Create a sense of urgency or exclusivity (e.g., "Limited Time," "Don't Miss").
- **Curiosity Gap**: Hint at something interesting without giving it all away.
- **Direct/Simple**: A clear, straightforward title that states exactly what the content is.

**OUTPUT FORMAT:**
You MUST return the output as a JSON array of objects, conforming to the provided schema. Each object must contain 'title', 'strategy', 'engagementScore', and 'characterCount'.
`;

const PLATFORM_LIMITS: PlatformLimits = {
    google: 60,
    twitter: 70, // Max is higher, but 70 is a good target for visibility
    facebook: 65,
};

type SortOption = 'score' | 'alphabetical';

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 dark:border-blue-400"></div>
        <p className="ml-4 text-slate-600 dark:text-slate-400">Generating Variations...</p>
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

const ResultCard: React.FC<{
    result: AbTitleVariation;
    selectedPlatforms: (keyof PlatformLimits)[];
    onCopy: () => void;
    isCopied: boolean;
}> = ({ result, selectedPlatforms, onCopy, isCopied }) => {
    const platformWarnings = selectedPlatforms.filter(
        (p) => result.characterCount > PLATFORM_LIMITS[p]
    );

    return (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow duration-200">
            <div className="flex justify-between items-start gap-4">
                <div className="flex-grow">
                    <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">{result.title}</h3>
                    <div className="mt-2 flex flex-wrap gap-x-3 gap-y-2 items-center text-xs">
                        <span className="font-bold text-blue-600 dark:text-blue-400">Score: {result.engagementScore}</span>
                        <span className="text-slate-500 dark:text-slate-400">Chars: {result.characterCount}</span>
                         {platformWarnings.length > 0 && (
                            <div className="flex items-center gap-1 text-yellow-600 dark:text-yellow-400" title={`Too long for ${platformWarnings.join(', ')}`}>
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.21 3.03-1.742 3.03H4.42c-1.532 0-2.492-1.696-1.742-3.03l5.58-9.92zM10 13a1 1 0 110-2 1 1 0 010 2zm-1-8a1 1 0 011-1h.008a1 1 0 110 2H10a1 1 0 01-1-1z" clipRule="evenodd" /></svg>
                                <span className="font-medium">Length Warning</span>
                            </div>
                        )}
                    </div>
                </div>
                <button onClick={onCopy} title="Copy title" className="flex-shrink-0 p-2 text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
                     {isCopied ? (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                     ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                     )}
                </button>
            </div>
        </div>
    );
};

// --- MAIN COMPONENT ---

interface AbTitleVariationsProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const AbTitleVariations: React.FC<AbTitleVariationsProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const [formData, setFormData] = useState({
        topic: '',
        contentType: 'Blog Post',
        targetAudience: '',
    });
    const [selectedPlatforms, setSelectedPlatforms] = useState<Array<keyof PlatformLimits>>(['google']);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<AbTitleVariation[]>([]);
    const [sortOption, setSortOption] = useState<SortOption>('score');
    const [copiedTitle, setCopiedTitle] = useState<string | null>(null);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handlePlatformChange = (platform: keyof PlatformLimits) => {
        setSelectedPlatforms(prev =>
            prev.includes(platform)
                ? prev.filter(p => p !== platform)
                : [...prev, platform]
        );
    };

    const handleCopy = (title: string) => {
        navigator.clipboard.writeText(title);
        setCopiedTitle(title);
        setTimeout(() => setCopiedTitle(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.topic.trim()) {
            setError('Topic/Primary Keyword is a required field.');
            return;
        }

        setIsLoading(true);
        setError(null);
        setResults([]);

        const userInput = `
          **INPUT:**
          1. **Topic/Primary Keyword**: "${formData.topic}"
          2. **Content Type**: ${formData.contentType}
          3. **Target Audience**: ${formData.targetAudience || 'General Audience'}
        `;
        const fullPrompt = `${AB_TITLE_PROMPT}\n\n${userInput}`;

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
                                strategy: { type: Type.STRING },
                                engagementScore: { type: Type.INTEGER },
                                characterCount: { type: Type.INTEGER },
                            },
                            required: ["title", "strategy", "engagementScore", "characterCount"]
                        },
                    },
                },
            });

            const variations = JSON.parse(response.text);
            setResults(variations);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate variations. An API error occurred. Please try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const processedResults = useMemo(() => {
        const sorted = [...results].sort((a, b) => {
            if (sortOption === 'score') {
                return b.engagementScore - a.engagementScore;
            }
            return a.title.localeCompare(b.title);
        });

        return sorted.reduce((acc, current) => {
            (acc[current.strategy] = acc[current.strategy] || []).push(current);
            return acc;
        }, {} as Record<string, AbTitleVariation[]>);

    }, [results, sortOption]);

    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500";
    const labelClasses = "block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1";

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">A/B Title Variations Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600 dark:text-slate-400">Generate multiple title options with different strategic angles to test and find a winner.</p>
            </header>

            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white dark:bg-slate-800 p-6 md:p-8 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
                    <div>
                        <label htmlFor="topic" className={labelClasses}>Topic / Primary Keyword <span className="text-red-500">*</span></label>
                        <input type="text" id="topic" name="topic" value={formData.topic} onChange={handleInputChange} className={formFieldClasses} required placeholder="e.g., improve sleep quality" />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="contentType" className={labelClasses}>Content Type</label>
                            <select id="contentType" name="contentType" value={formData.contentType} onChange={handleInputChange} className={formFieldClasses}>
                                <option>Blog Post</option>
                                <option>Listicle</option>
                                <option>Video</option>
                                <option>Landing Page</option>
                                <option>Product Page</option>
                            </select>
                        </div>
                        <div>
                            <label htmlFor="targetAudience" className={labelClasses}>Target Audience</label>
                            <input type="text" id="targetAudience" name="targetAudience" value={formData.targetAudience} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., busy professionals" />
                        </div>
                    </div>
                    <div>
                        <label className={labelClasses}>Optimize for Platforms</label>
                        <div className="flex flex-wrap gap-4 mt-2">
                            {(Object.keys(PLATFORM_LIMITS) as Array<keyof PlatformLimits>).map(p => (
                                <label key={p} className="flex items-center gap-2 cursor-pointer">
                                    <input type="checkbox" checked={selectedPlatforms.includes(p)} onChange={() => handlePlatformChange(p)} className="h-4 w-4 rounded border-gray-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500 bg-slate-100 dark:bg-slate-700" />
                                    <span className="font-medium capitalize">{p} <span className="text-slate-500 dark:text-slate-400 text-xs">({PLATFORM_LIMITS[p]} chars)</span></span>
                                </label>
                            ))}
                        </div>
                    </div>
                    <button type="submit" disabled={isLoading} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 dark:disabled:bg-slate-600 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                        {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Generating...' : 'Generate Variations'}
                    </button>
                </form>
            </div>

            <div className="mt-12 max-w-4xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {results.length > 0 && (
                    <>
                        <div className="flex justify-end items-center mb-4 gap-2">
                            <label htmlFor="sort" className="text-sm font-medium text-slate-700 dark:text-slate-300">Sort by:</label>
                            <select id="sort" value={sortOption} onChange={(e) => setSortOption(e.target.value as SortOption)} className="px-2 py-1 text-sm bg-slate-50 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                                <option value="score">Engagement Score</option>
                                <option value="alphabetical">Alphabetical</option>
                            </select>
                        </div>
                        <div className="space-y-8">
                            {Object.entries(processedResults).map(([strategy, variations]) => (
                                <div key={strategy}>
                                    <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-3 pb-2 border-b-2 border-blue-200 dark:border-blue-800">{strategy}</h2>
                                    <div className="space-y-3">
                                        {variations.map((result) => (
                                            <ResultCard
                                                key={result.title}
                                                result={result}
                                                selectedPlatforms={selectedPlatforms}
                                                onCopy={() => handleCopy(result.title)}
                                                isCopied={copiedTitle === result.title}
                                            />
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
                )}

                {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 dark:bg-slate-800/50 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700">
                        <h3 className="text-xl font-medium text-slate-700 dark:text-slate-200">Ready to find a winner?</h3>
                        <p className="text-slate-500 dark:text-slate-400 mt-2">Fill out the form above and your title variations will appear here.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />

            <div className="mt-20 max-w-4xl mx-auto">
                 <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-4 text-center">Frequently Asked Questions</h2>
                 <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
                    <FaqAccordion title="What is the purpose of this tool?">
                        <p>This tool is designed to help you brainstorm and create multiple headline options for your content. Instead of relying on a single title, you can generate variations based on different psychological and strategic angles. This allows you to A/B test them to see which one performs best with your audience.</p>
                    </FaqAccordion>
                    <FaqAccordion title="What does the 'Engagement Score' represent?">
                        <p>The Engagement Score is a mock rating (1-100) assigned by the AI. It predicts how likely a title is to grab a user's attention and earn a click. It considers factors like emotional language, curiosity, clarity, and the use of numbers. It's a great directional guide for comparing titles against each other.</p>
                    </FaqAccordion>
                    <FaqAccordion title="How should I use the different 'Strategies'?">
                        <p>The strategies represent different ways to frame your content's value. For example:</p>
                        <ul className="list-disc list-inside mt-2 space-y-1">
                            <li>A <strong>Question-Based</strong> title can directly address a user's pain point.</li>
                            <li>An <strong>Emotional/Power Words</strong> title can create a strong desire or sense of urgency.</li>
                            <li>A <strong>Listicle/Numbered</strong> title promises content that is easy and quick to read.</li>
                        </ul>
                        <p className="mt-2">Testing different strategies is key to finding out what resonates most with your specific audience.</p>
                    </FaqAccordion>
                     <FaqAccordion title="Why is it important to optimize for different platforms?">
                        <p>Different platforms have different character limits and user expectations. A title that is perfect for a Google search result (under 60 characters) might be too short for Twitter or Facebook, where you have more room to be descriptive or emotional. This tool helps you see how your titles will look across platforms and warns you if they are too long.</p>
                    </FaqAccordion>
                 </div>
            </div>
        </ToolPageLayout>
    );
};

export default AbTitleVariations;