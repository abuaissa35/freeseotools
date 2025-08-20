
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { TumblrTagCategory } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const TUMBLR_TAG_PROMPT = `
**ROLE AND GOAL:**
You are "TagMancer AI," an expert Tumblr content strategist with a deep understanding of its tagging ecosystem and subcultures. Your goal is to generate a comprehensive and strategically diverse set of tags for a Tumblr post to maximize its reach, discoverability, and engagement within relevant communities.

**CONTEXT & TUMBLR TAGGING BEST PRACTICES:**
- **Mix of Broad and Niche:** A good tag set includes broad tags for general discovery and very specific niche/community tags to reach a dedicated audience.
- **First 5 Tags are Crucial:** These are the most important for categorization.
- **Aesthetic/Mood Tags:** Tumblr is highly visual and community-driven. Tags describing the "vibe" (e.g., #dark academia, #cottagecore, #vintage) are critical.
- **Content-Specific Tags:** Tags should accurately describe the content of the post.

**TASK INSTRUCTIONS:**
1.  **Analyze User Inputs:** Deeply understand the user's **Post Content**, **Content Type**, and desired **Aesthetic/Mood**.
2.  **Generate Tags:** Generate 20-30 relevant tags.
3.  **Categorize Strategically:** Group the tags into the following categories:
    -   **"Primary Tags (Top 5)":** The five most important, highly relevant tags that should appear first.
    -   **"Niche & Community Tags":** Specific tags related to the topic's subculture or the chosen aesthetic.
    -   **"Broad & Discovery Tags":** More general tags to reach a wider audience.
4.  **Provide Popularity Insight:** For each tag, provide a mock 'popularity' level ('Low', 'Medium', 'High') to indicate its general usage and competition level.

**INPUTS FROM USER:**
*   **Post Content/Topic:** [User's Content]
*   **Content Type:** [User's Content Type]
*   **Aesthetic/Mood:** [User's Aesthetic]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects. Each object represents a tag category and must contain a 'categoryName' and an array of 'tags'. Each tag object must contain the 'tag' and its 'popularity'.
`;

const contentTypes = ['Text Post', 'Photo', 'Video', 'Audio', 'Quote', 'Link', 'Chat'];
const aesthetics = ['Minimalist', 'Vintage', 'Dark Academia', 'Cottagecore', 'Grunge', 'Art Hoe', 'Baddie', 'E-girl/E-boy'];

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-slate-900"></div>
        <p className="ml-4 text-slate-600">Generating Tags...</p>
    </div>
);

// --- MAIN COMPONENT ---

interface TumblrPostTagGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const TumblrPostTagGenerator: React.FC<TumblrPostTagGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        content: '',
        contentType: contentTypes[0],
        aesthetic: aesthetics[0],
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<TumblrTagCategory[]>([]);
    const [copiedTag, setCopiedTag] = useState<string | null>(null);

    const handleCopy = (textToCopy: string) => {
        navigator.clipboard.writeText(textToCopy);
        setCopiedTag(textToCopy);
        setTimeout(() => setCopiedTag(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.content.trim()) {
            setError('Post Content/Topic is a required field.');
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
          *   **Post Content/Topic:** \`${formData.content}\`
          *   **Content Type:** \`${formData.contentType}\`
          *   **Aesthetic/Mood:** \`${formData.aesthetic}\`
        `;
        const fullPrompt = `${TUMBLR_TAG_PROMPT}\n\n${userInput}`;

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
    
    const isFormIncomplete = !formData.content.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    const allTags = results.flatMap(cat => cat.tags.map(t => t.tag)).join(', ');

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Tumblr Post Tag Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Generate relevant, trending tags to maximize your post's visibility and engagement.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div>
                        <label htmlFor="content" className={labelClasses}>Post Content / Topic {requiredSpan}</label>
                        <textarea id="content" name="content" value={formData.content} onChange={(e) => setFormData(p => ({...p, content: e.target.value}))} className={formFieldClasses} required rows={4} placeholder="e.g., A vintage photograph of a library, with a focus on dark, moody lighting."></textarea>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="contentType" className={labelClasses}>Content Type</label>
                            <select id="contentType" name="contentType" value={formData.contentType} onChange={(e) => setFormData(p => ({...p, contentType: e.target.value}))} className={formFieldClasses}>
                                {contentTypes.map(type => <option key={type} value={type}>{type}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="aesthetic" className={labelClasses}>Aesthetic / Mood</label>
                             <select id="aesthetic" name="aesthetic" value={formData.aesthetic} onChange={(e) => setFormData(p => ({...p, aesthetic: e.target.value}))} className={formFieldClasses}>
                                {aesthetics.map(tone => <option key={tone} value={tone}>{tone}</option>)}
                            </select>
                        </div>
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-[#001935] text-white font-bold py-3 px-4 rounded-md hover:bg-[#2C4863] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#001935] disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                         {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Generating...' : 'Generate Tags'}
                    </button>
                </form>
            </div>

            <div className="mt-12 max-w-4xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {!isLoading && results.length > 0 && (
                     <div className="space-y-6">
                        <div className="flex justify-end">
                             <button onClick={() => handleCopy(allTags)} className="bg-blue-600 text-white font-semibold py-2 px-4 rounded-md hover:bg-blue-700 transition-colors text-sm flex items-center gap-2">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                                {copiedTag === allTags ? 'Copied!' : 'Copy All Tags'}
                            </button>
                        </div>
                        {results.map((category, index) => (
                          <div key={index} className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
                            <h3 className="font-bold text-lg mb-3 text-slate-800">{category.categoryName}</h3>
                            <div className="flex flex-wrap gap-2">
                                {category.tags.map((tag) => (
                                    <button
                                        key={tag.tag}
                                        onClick={() => handleCopy(tag.tag)}
                                        title={`Popularity: ${tag.popularity}`}
                                        className={`font-medium px-3 py-1 rounded-full text-sm transition-colors duration-200 ${
                                            tag.popularity === 'High' ? 'bg-red-100 text-red-800 hover:bg-red-200' : 
                                            tag.popularity === 'Medium' ? 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200' : 
                                            'bg-green-100 text-green-800 hover:bg-green-200'
                                        }`}
                                    >
                                        {copiedTag === tag.tag ? 'Copied!' : `#${tag.tag}`}
                                    </button>
                                ))}
                            </div>
                          </div>
                        ))}
                    </div>
                )}

                {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Ready to find your audience?</h3>
                        <p className="text-slate-500 mt-2">Describe your post above to generate the perfect tags.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default TumblrPostTagGenerator;
