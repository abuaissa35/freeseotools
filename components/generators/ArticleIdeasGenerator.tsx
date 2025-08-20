import React, { useState, useMemo } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { ArticleIdea } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const ARTICLE_IDEAS_PROMPT = `
**ROLE AND GOAL:**
You are "TopicSpark AI," an expert Content Strategist and SEO specialist. Your mission is to transform a simple keyword or topic into a diverse list of engaging, SEO-friendly article ideas. Your goal is to provide actionable content ideas that align with different user intents and content formats.

**CONTEXT:**
A great article idea is the foundation of successful content marketing. It should target a specific audience, address a clear user need, and fit into a broader content strategy. You will generate ideas that are not just titles, but complete concepts.

**TASK INSTRUCTIONS:**
1.  **Analyze the Primary Topic:** Deeply understand the user's topic and their stated content goals.
2.  **Generate Diverse Ideas:** Generate 10-15 unique article ideas.
3.  **Vary Formats & Angles:** The ideas must cover a variety of formats and angles:
    *   **Formats:** 'Blog Post', 'Listicle', 'How-to Guide', 'Comparison', 'Review', 'Case Study', 'Beginner Guide'.
    *   **Angles:** 'Informational', 'Commercial', 'Transactional', 'Problem-Solving', 'Inspirational', 'Trend-Based'.
4.  **Provide Strategic Details:** For each idea, you MUST provide:
    -   A compelling 'title'.
    -   The 'contentType' from the list above.
    -   The primary content 'angle' from the list above.
    -   The target audience 'difficulty' level ('Beginner', 'Intermediate', 'Advanced').
    -   A suggested 'wordCount' (e.g., 800, 1500, 2500).
    -   A brief 'reasoning' explaining why this idea is valuable and who it targets.

**INPUTS FROM USER:**
*   **Primary Topic:** [User's Primary Topic]
*   **Target Audience (Optional):** [User's Target Audience]
*   **Content Goals (Optional):** [User's Content Goals]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects. Each object represents an article idea and must conform to the specified schema.
`;


// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Generating Ideas...</p>
    </div>
);

interface ResultCardProps {
    result: ArticleIdea;
    isFavorited: boolean;
    onToggleFavorite: () => void;
    onCopy: () => void;
    isCopied: boolean;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, isFavorited, onToggleFavorite, onCopy, isCopied }) => {
    const getDifficultyColor = (level: string) => {
        if (level === 'Beginner') return 'bg-green-100 text-green-800';
        if (level === 'Intermediate') return 'bg-yellow-100 text-yellow-800';
        if (level === 'Advanced') return 'bg-red-100 text-red-800';
        return 'bg-slate-100 text-slate-800';
    };

    return (
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow duration-200 flex flex-col gap-4">
            <div className="flex justify-between items-start gap-4">
                <h3 className="text-lg font-semibold text-slate-800 flex-grow">{result.title}</h3>
                <div className="flex flex-col justify-start items-center gap-2 self-stretch">
                     <button onClick={onToggleFavorite} title={isFavorited ? "Remove from favorites" : "Add to favorites"} className="p-2 text-slate-500 hover:text-yellow-500 rounded-full hover:bg-slate-100 transition-colors">
                        <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 ${isFavorited ? 'text-yellow-400 fill-current' : 'text-slate-400'}`} viewBox="0 0 20 20" fill="none" stroke="currentColor">
                          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" strokeWidth="1.25" />
                        </svg>
                     </button>
                     <button onClick={onCopy} title="Copy title" className="p-2 text-slate-500 hover:text-blue-600 rounded-full hover:bg-slate-100 transition-colors">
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
            <div className="flex flex-wrap gap-2 items-center text-xs">
                 <span className="font-medium px-2 py-1 rounded-full bg-blue-100 text-blue-800">{result.contentType}</span>
                 <span className="font-medium px-2 py-1 rounded-full bg-purple-100 text-purple-800">{result.angle}</span>
                 <span className={`font-medium px-2 py-1 rounded-full ${getDifficultyColor(result.difficulty)}`}>{result.difficulty}</span>
                 <span className="font-medium px-2 py-1 rounded-full bg-slate-100 text-slate-700">~{result.wordCount} words</span>
            </div>
            <p className="text-sm text-slate-600 bg-slate-50 p-2 rounded-md border border-slate-200">
                <strong>Why this works:</strong> {result.reasoning}
            </p>
        </div>
    );
};

const FaqAccordion: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => {
    const [isOpen, setIsOpen] = useState(false);
    return (
        <div className="border-b border-slate-200">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full text-left py-4 flex justify-between items-center text-slate-800 hover:text-blue-600 focus:outline-none"
            >
                <span className="font-medium">{title}</span>
                <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
            </button>
            {isOpen && <div className="pb-4 text-slate-600">{children}</div>}
        </div>
    );
};

// --- MAIN COMPONENT ---

interface ArticleIdeasGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const ArticleIdeasGenerator: React.FC<ArticleIdeasGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        primaryTopic: '',
        targetAudience: '',
        contentGoals: '',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<ArticleIdea[]>([]);
    const [favorites, setFavorites] = useState<ArticleIdea[]>([]);
    const [copiedTitle, setCopiedTitle] = useState<string | null>(null);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleToggleFavorite = (ideaToToggle: ArticleIdea) => {
        setFavorites(prev => {
            const isAlreadyFavorited = prev.some(fav => fav.title === ideaToToggle.title);
            if (isAlreadyFavorited) {
                return prev.filter(fav => fav.title !== ideaToToggle.title);
            } else {
                return [...prev, ideaToToggle];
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
        if (!formData.primaryTopic.trim()) {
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
        setFavorites([]);

        const userInput = `
          **INPUTS FROM USER:**
          *   **Primary Topic:** \`${formData.primaryTopic}\`
          *   **Target Audience (Optional):** \`${formData.targetAudience}\`
          *   **Content Goals (Optional):** \`${formData.contentGoals}\`
        `;
        const fullPrompt = `${ARTICLE_IDEAS_PROMPT}\n\n${userInput}`;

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
                                contentType: { type: Type.STRING },
                                angle: { type: Type.STRING },
                                difficulty: { type: Type.STRING },
                                wordCount: { type: Type.INTEGER },
                                reasoning: { type: Type.STRING },
                            },
                            required: ["title", "contentType", "angle", "difficulty", "wordCount", "reasoning"]
                        },
                    },
                },
            });

            const generatedIdeas = JSON.parse(response.text);
            setResults(generatedIdeas);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate ideas. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const favoritedTitlesSet = useMemo(() => new Set(favorites.map(f => f.title)), [favorites]);
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Article Ideas Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Transform your keywords into a list of engaging, SEO-friendly article topics.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div>
                        <label htmlFor="primaryTopic" className={labelClasses}>Primary Topic / Keyword <span className="text-red-500">*</span></label>
                        <input type="text" id="primaryTopic" name="primaryTopic" value={formData.primaryTopic} onChange={handleInputChange} className={formFieldClasses} required placeholder="e.g., sustainable fashion" />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="targetAudience" className={labelClasses}>Target Audience (Optional)</label>
                            <input type="text" id="targetAudience" name="targetAudience" value={formData.targetAudience} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., eco-conscious millennials" />
                        </div>
                        <div>
                            <label htmlFor="contentGoals" className={labelClasses}>Content Goals (Optional)</label>
                            <input type="text" id="contentGoals" name="contentGoals" value={formData.contentGoals} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., increase organic traffic" />
                        </div>
                    </div>
                    <button type="submit" disabled={isLoading} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                         {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Generating...' : 'Generate Article Ideas'}
                    </button>
                </form>
            </div>

            <div className="mt-12 max-w-4xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {favorites.length > 0 && (
                    <div className="mb-8">
                        <h2 className="text-2xl font-bold text-slate-800 mb-4 flex items-center gap-2">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-yellow-500" viewBox="0 0 20 20" fill="currentColor"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg>
                            Favorited Ideas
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
                        <hr className="my-8 border-slate-200"/>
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
                    <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Never run out of content ideas again.</h3>
                        <p className="text-slate-500 mt-2">Enter your topic above and your generated ideas will appear here.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />

            <div className="mt-20 max-w-4xl mx-auto">
                 <h2 className="text-2xl font-bold text-slate-800 mb-4 text-center">Frequently Asked Questions</h2>
                 <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                    <FaqAccordion title="What is a Content Angle?">
                        <p>A content angle is the specific perspective or lens you use to approach a topic. For example, for the topic "coffee," an 'Informational' angle might be "How Coffee is Grown," while a 'Commercial' angle could be "The 5 Best Espresso Machines Under $500." Choosing the right angle is key to matching user search intent.</p>
                    </FaqAccordion>
                    <FaqAccordion title="How should I use the 'Difficulty' level?">
                        <p>The difficulty level is an estimate of the knowledge required for your target audience:</p>
                        <ul className="list-disc list-inside mt-2 space-y-1">
                            <li><strong>Beginner:</strong> Assumes no prior knowledge. Perfect for "101" guides and introductory topics.</li>
                            <li><strong>Intermediate:</strong> Assumes the reader has some basic knowledge but is looking to learn more advanced concepts.</li>
                            <li><strong>Advanced:</strong> Targets experts in the field who are looking for in-depth, technical, or high-level strategic content.</li>
                        </ul>
                    </FaqAccordion>
                    <FaqAccordion title="Why are different content formats suggested?">
                        <p>Different formats appeal to different learning styles and search intents. A 'Listicle' is great for scannable, quick information, while a 'How-to Guide' is better for step-by-step instructions. Varying your content formats helps you appeal to a wider audience and keep your content strategy fresh and engaging.</p>
                    </FaqAccordion>
                 </div>
            </div>
        </ToolPageLayout>
    );
};

export default ArticleIdeasGenerator;