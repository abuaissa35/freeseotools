
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { ListArticleContent } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';
import SimpleMarkdownRenderer from '../SimpleMarkdownRenderer';

const LIST_ARTICLE_PROMPT = `
**ROLE AND GOAL:**
You are an expert Content Creator and SEO specialist, renowned for writing highly engaging and shareable listicle articles. Your goal is to generate a complete, well-structured, and SEO-optimized listicle based on user inputs.

**CONTENT STRUCTURE & BEST PRACTICES:**
1.  **SEO Meta Data:**
    -   'metaTitle': 50-60 characters, compelling, and includes the primary keyword and number (e.g., "10 Surprising Benefits of...").
    -   'metaDescription': 140-160 characters, summarizes the listicle's value, and includes a hook.
2.  **Article Content:**
    -   'headline': A clear, benefit-driven H1 headline that matches the meta title's theme.
    -   'introduction': An engaging intro that hooks the reader, explains the value of the list, and sets the stage.
    -   'listItems': An array of items, each with a 'title' (the list item heading) and a 'description' (a detailed paragraph for that item). The number of items must match the user's request.
    -   'conclusion': A summary of the list and a final encouraging thought or call-to-action.

**TASK INSTRUCTIONS:**
1.  Analyze the user's inputs to understand the topic, audience, and keywords.
2.  Write all content in the specified **Tone of Voice**.
3.  Structure the output to be a complete, ready-to-publish listicle.

**INPUTS FROM USER:**
*   **Topic/Subject:** [User's Topic]
*   **Number of Items:** [User's chosen number]
*   **Target Audience:** [User's Audience]
*   **Primary Keywords:** [User's Keywords]
*   **Tone of Voice:** [User's Tone]

**OUTPUT FORMAT:**
You MUST provide your response as a single JSON object that strictly conforms to the specified schema.
`;

const toneOptions = ['Informative', 'Casual/Fun', 'Professional', 'Inspirational', 'Humorous'];

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Generating Your Listicle...</p>
    </div>
);

const Section: React.FC<{ title: string; children: React.ReactNode; }> = ({ title, children }) => (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
        <h2 className="text-2xl font-bold text-slate-900 mb-4 border-b-2 border-blue-200 pb-2">{title}</h2>
        <div className="prose prose-slate max-w-none prose-h3:text-slate-700 prose-p:leading-relaxed">
            {children}
        </div>
    </div>
);


interface ListArticleGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const ListArticleGenerator: React.FC<ListArticleGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        topic: '',
        itemCount: '10',
        audience: '',
        keywords: '',
        tone: toneOptions[0],
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<ListArticleContent | null>(null);
    const [copied, setCopied] = useState(false);

    const formatArticleForCopy = (article: ListArticleContent): string => {
        let md = `# ${article.headline}\n\n`;
        md += `${article.introduction}\n\n`;

        article.listItems.forEach((item, i) => {
            md += `## ${i + 1}. ${item.title}\n\n${item.description}\n\n`;
        });

        md += `## Conclusion\n\n${article.conclusion}\n\n`;
        md += `---\n\n`;
        md += `**Meta Title:** ${article.metaTitle}\n`;
        md += `**Meta Description:** ${article.metaDescription}\n`;
        return md;
    };

    const handleCopy = () => {
        if (!results) return;
        const articleText = formatArticleForCopy(results);
        navigator.clipboard.writeText(articleText);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.topic.trim()) {
            setError('Topic is a required field.');
            return;
        }

        if (!apiKey) {
            setError('API Key not found. Please set your Gemini API Key in the settings.');
            return;
        }

        setIsLoading(true);
        setError(null);
        setResults(null);

        const userInput = `**INPUTS FROM USER:**
*   **Topic/Subject:** \`${formData.topic}\`
*   **Number of Items:** \`${formData.itemCount}\`
*   **Target Audience:** \`${formData.audience || 'General audience'}\`
*   **Primary Keywords:** \`${formData.keywords}\`
*   **Tone of Voice:** \`${formData.tone}\``;
        
        const fullPrompt = `${LIST_ARTICLE_PROMPT}\n\n${userInput}`;

        try {
            const ai = new GoogleGenAI({ apiKey });
            const response = await ai.models.generateContent({
                model: "gemini-2.5-flash",
                contents: fullPrompt,
                config: {
                    responseMimeType: "application/json",
                    responseSchema: {
                        type: Type.OBJECT,
                        properties: {
                            metaTitle: { type: Type.STRING },
                            metaDescription: { type: Type.STRING },
                            headline: { type: Type.STRING },
                            introduction: { type: Type.STRING },
                            listItems: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { title: { type: Type.STRING }, description: { type: Type.STRING } } } },
                            conclusion: { type: Type.STRING }
                        }
                    }
                }
            });

            const pageContent = JSON.parse(response.text);
            setResults(pageContent);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate article. Please try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };

    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">List Article Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Create engaging "Top 10" style listicles that are optimized for SEO and readability.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-1">
                    <form onSubmit={handleSubmit} className="sticky top-24 space-y-4 bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <div>
                            <label htmlFor="topic" className={labelClasses}>Topic/Subject {requiredSpan}</label>
                            <input type="text" id="topic" name="topic" value={formData.topic} onChange={e => setFormData(p => ({...p, topic: e.target.value}))} className={formFieldClasses} required placeholder="e.g., Benefits of reading books" />
                        </div>
                        <div>
                            <label htmlFor="itemCount" className={labelClasses}>Number of Items</label>
                            <input type="number" id="itemCount" name="itemCount" value={formData.itemCount} onChange={e => setFormData(p => ({...p, itemCount: e.target.value}))} className={formFieldClasses} min="3" max="50" />
                        </div>
                        <div>
                            <label htmlFor="audience" className={labelClasses}>Target Audience</label>
                            <input type="text" id="audience" name="audience" value={formData.audience} onChange={e => setFormData(p => ({...p, audience: e.target.value}))} className={formFieldClasses} placeholder="e.g., Students, book lovers" />
                        </div>
                         <div>
                            <label htmlFor="keywords" className={labelClasses}>Primary Keywords (Optional)</label>
                            <input type="text" id="keywords" name="keywords" value={formData.keywords} onChange={e => setFormData(p => ({...p, keywords: e.target.value}))} className={formFieldClasses} placeholder="e.g., reading benefits, cognitive skills" />
                        </div>
                         <div>
                            <label htmlFor="tone" className={labelClasses}>Tone of Voice</label>
                            <select id="tone" name="tone" value={formData.tone} onChange={e => setFormData(p => ({...p, tone: e.target.value}))} className={formFieldClasses}>
                                {toneOptions.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                        <button type="submit" disabled={isLoading} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                             {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                            {isLoading ? 'Generating...' : 'Generate Listicle'}
                        </button>
                    </form>
                </div>

                <div className="lg:col-span-2">
                    {isLoading && <Loader />}
                    {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                    
                    {results && (
                         <div className="space-y-6">
                             <div className="flex justify-between items-center">
                                <h2 className="text-2xl font-bold text-slate-800">Generated Article</h2>
                                <button onClick={handleCopy} className="bg-blue-600 text-white font-semibold py-2 px-4 rounded-md hover:bg-blue-700 transition-colors text-sm flex items-center gap-2">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                                    {copied ? 'Copied!' : 'Copy Full Article'}
                                </button>
                            </div>
                            <Section title="SEO Meta Data">
                                <p><strong>Meta Title:</strong> {results.metaTitle}</p>
                                <p><strong>Meta Description:</strong> {results.metaDescription}</p>
                            </Section>

                            <Section title={results.headline}>
                                <SimpleMarkdownRenderer content={results.introduction} />
                            </Section>

                             <Section title={`The ${results.listItems.length} Items`}>
                                <div className="space-y-6">
                                    {results.listItems.map((item, i) => (
                                        <div key={i}>
                                            <h3 className="!mt-0">{`${i + 1}. ${item.title}`}</h3>
                                            <p>{item.description}</p>
                                        </div>
                                    ))}
                                </div>
                            </Section>
                            
                             <Section title="Conclusion">
                                <p>{results.conclusion}</p>
                            </Section>
                        </div>
                    )}

                    {!isLoading && !results && !error && (
                        <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200 sticky top-24">
                            <h3 className="text-xl font-medium text-slate-700">Ready to create an awesome listicle?</h3>
                            <p className="text-slate-500 mt-2">Fill out the form on the left to generate your complete article.</p>
                        </div>
                    )}
                </div>
            </div>
             <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default ListArticleGenerator;
