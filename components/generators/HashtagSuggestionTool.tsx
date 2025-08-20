
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { HashtagCategory } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const HASHTAG_SUGGESTION_PROMPT = `
**ROLE AND GOAL:**
You are "TagMaster AI," an expert social media strategist with a deep understanding of hashtag ecosystems across multiple platforms. Your goal is to generate a comprehensive and strategically diverse set of hashtags based on a user's topic, platform, and tone.

**CONTEXT & HASHTAG STRATEGY:**
A successful hashtag strategy uses a mix of tags to maximize both broad reach and niche community engagement.
- **High Competition:** Very popular, high-traffic tags that provide broad exposure (e.g., #socialmedia, #marketing).
- **Medium Competition:** Popular but more specific tags that narrow the audience (e.g., #digitalmarketingtips, #contentstrategy).
- **Niche Specific:** Highly targeted, low-competition tags that reach a dedicated community (e.g., #b2bsaasmarketing, #nonprofitmarketing).

**TASK INSTRUCTIONS:**
1.  **Analyze User Inputs:** Deeply understand the user's **Topic**, target **Platform**, and desired **Tone**. The platform is crucial as hashtag culture varies (e.g., Instagram uses many, LinkedIn uses few professional ones, TikTok uses trending ones).
2.  **Generate Tags:** Generate 20-30 relevant hashtags. The generated tag string should not include the '#' prefix.
3.  **Categorize Strategically:** Group the tags into the following categories:
    -   "High Competition"
    -   "Medium Competition"
    -   "Niche Specific"
4.  **Provide Popularity Insight:** For each tag, provide a mock 'popularity' level ('Low', 'Medium', 'High') to indicate its general usage and competition. 'High Competition' tags should have 'High' popularity, 'Medium' should have 'Medium', and 'Niche Specific' should have 'Low'.

**INPUTS FROM USER:**
*   **Topic/Post Description:** [User's Topic]
*   **Platform:** [User's Target Platform]
*   **Tone of Voice:** [User's Tone]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects. Each object represents a tag category and must contain a 'categoryName' and an array of 'tags'. Each tag object must contain the 'tag' and its 'popularity'.
`;

const platforms = ['Instagram', 'TikTok', 'Twitter/X', 'LinkedIn', 'YouTube', 'Pinterest'];
const toneOptions = ['Professional', 'Casual', 'Funny', 'Inspirational', 'Educational', 'Trendy'];

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Finding Hashtags...</p>
    </div>
);


// --- MAIN COMPONENT ---

interface HashtagSuggestionToolProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const HashtagSuggestionTool: React.FC<HashtagSuggestionToolProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        topic: '',
        platform: platforms[0],
        tone: toneOptions[0],
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<HashtagCategory[]>([]);
    const [copiedTag, setCopiedTag] = useState<string | null>(null);

    const handleCopy = (textToCopy: string) => {
        navigator.clipboard.writeText(textToCopy);
        setCopiedTag(textToCopy);
        setTimeout(() => setCopiedTag(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.topic.trim()) {
            setError('Topic/Post Description is a required field.');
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
          *   **Topic/Post Description:** \`${formData.topic}\`
          *   **Platform:** \`${formData.platform}\`
          *   **Tone of Voice:** \`${formData.tone}\`
        `;
        const fullPrompt = `${HASHTAG_SUGGESTION_PROMPT}\n\n${userInput}`;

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
                                categoryName: { type: Type.STRING },
                                tags: {
                                    type: Type.ARRAY,
                                    items: {
                                        type: Type.OBJECT,
                                        properties: {
                                            tag: { type: Type.STRING },
                                            popularity: { type: Type.STRING, enum: ['Low', 'Medium', 'High'] },
                                        },
                                        required: ["tag", "popularity"]
                                    }
                                }
                            },
                            required: ["categoryName", "tags"]
                        },
                    },
                },
            });

            const tagResults = JSON.parse(response.text);
            setResults(tagResults);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate tags. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.topic.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    const cleanTag = (tag: string) => tag.replace(/^#+/, '');
    const allTags = results.flatMap(cat => cat.tags.map(t => `#${cleanTag(t.tag)}`)).join(' ');

    const getCategoryStyles = (categoryName: string) => {
        if (categoryName.toLowerCase().includes('high')) {
            return { title: 'text-red-600', bg: 'bg-red-100', text: 'text-red-800', hover: 'hover:bg-red-200' };
        }
        if (categoryName.toLowerCase().includes('medium')) {
            return { title: 'text-yellow-600', bg: 'bg-yellow-100', text: 'text-yellow-800', hover: 'hover:bg-yellow-200' };
        }
        return { title: 'text-green-600', bg: 'bg-green-100', text: 'text-green-800', hover: 'hover:bg-green-200' };
    }

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Hashtag Suggestion Tool</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Find trending and niche hashtags for any platform to boost your content's reach.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div>
                        <label htmlFor="topic" className={labelClasses}>Topic / Post Description {requiredSpan}</label>
                        <textarea id="topic" name="topic" value={formData.topic} onChange={(e) => setFormData(p => ({...p, topic: e.target.value}))} className={formFieldClasses} required rows={3} placeholder="e.g., A tutorial on how to use new features in Figma for UI design."></textarea>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="platform" className={labelClasses}>Platform</label>
                            <select id="platform" name="platform" value={formData.platform} onChange={(e) => setFormData(p => ({...p, platform: e.target.value}))} className={formFieldClasses}>
                                {platforms.map(type => <option key={type} value={type}>{type}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="tone" className={labelClasses}>Tone of Voice</label>
                             <select id="tone" name="tone" value={formData.tone} onChange={(e) => setFormData(p => ({...p, tone: e.target.value}))} className={formFieldClasses}>
                                {toneOptions.map(tone => <option key={tone} value={tone}>{tone}</option>)}
                            </select>
                        </div>
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                         {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Generating...' : 'Generate Hashtags'}
                    </button>
                </form>
            </div>

            <div className="mt-12 max-w-5xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {!isLoading && results.length > 0 && (
                     <div className="space-y-6">
                        <div className="flex justify-end">
                             <button onClick={() => handleCopy(allTags)} className="bg-blue-600 text-white font-semibold py-2 px-4 rounded-md hover:bg-blue-700 transition-colors text-sm flex items-center gap-2">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                                {copiedTag === allTags ? 'Copied!' : 'Copy All Hashtags'}
                            </button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {results.map((category, index) => {
                                const styles = getCategoryStyles(category.categoryName);
                                const categoryTags = category.tags.map(t => `#${cleanTag(t.tag)}`).join(' ');
                                const isCategoryCopied = copiedTag === categoryTags;
                                return (
                                <div key={index} className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
                                    <div className="flex justify-between items-center mb-3">
                                        <h3 className={`font-bold text-lg ${styles.title}`}>{category.categoryName}</h3>
                                        <button onClick={() => handleCopy(categoryTags)} title={`Copy ${category.categoryName} hashtags`} className="text-xs font-semibold text-slate-500 hover:text-blue-600">
                                            {isCategoryCopied ? 'Copied!' : 'Copy Set'}
                                        </button>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        {category.tags.map((tag) => {
                                            const cleaned = cleanTag(tag.tag);
                                            const hashtagWithSymbol = `#${cleaned}`;
                                            return (
                                                <button
                                                    key={cleaned}
                                                    onClick={() => handleCopy(hashtagWithSymbol)}
                                                    className={`font-medium px-3 py-1 rounded-full text-sm transition-colors duration-200 ${styles.bg} ${styles.text} ${styles.hover}`}
                                                >
                                                    {copiedTag === hashtagWithSymbol ? 'Copied!' : hashtagWithSymbol}
                                                </button>
                                            )
                                        })}
                                    </div>
                                </div>
                                )
                            })}
                        </div>
                    </div>
                )}

                {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Find the right hashtags for your content.</h3>
                        <p className="text-slate-500 mt-2">Enter your topic above to get started.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default HashtagSuggestionTool;
