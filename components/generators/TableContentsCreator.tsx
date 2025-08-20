import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { TocItem } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const TOC_CREATOR_PROMPT = `
**ROLE AND GOAL:**
You are "TOC-Bot 9000," an expert content parser and structure analyst. Your task is to analyze a block of text, identify its hierarchical heading structure (H1, H2, H3, etc.), and generate a clean, nested Table of Contents (TOC).

**CONTEXT:**
A Table of Contents is essential for long-form content, improving user experience by making the content navigable. It also helps search engines understand the structure of the document.

**TASK INSTRUCTIONS:**
1.  **Analyze the Text:** Scan the provided article text. Identify lines that serve as headings (e.g., lines with title case, short phrases, or explicit H-tags if present).
2.  **Determine Hierarchy:** Infer the heading levels (e.g., H2, H3) to create a nested structure. H3s should be children of H2s.
3.  **Clean Heading Text:** Extract the clean text from the headings, removing any markdown or numbering.
4.  **Generate TOC:** Create a TOC based on this hierarchy.

**INPUTS FROM USER:**
*   **Article Text:** [Full text of the article]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects representing a nested table of contents. Each object must have a 'level' (integer, e.g., 2 for H2), 'text' (the heading title), and 'children' (an array of nested heading objects, which can also have children).
`;

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Generating Table of Contents...</p>
    </div>
);


const TocListRenderer: React.FC<{ items: TocItem[] }> = ({ items }) => {
    const renderItem = (item: TocItem, index: number) => (
        <li key={`${item.level}-${item.text}-${index}`} style={{ paddingLeft: `${(item.level > 1 ? item.level - 1 : 0) * 1.5}rem` }}>
            <a href={`#${item.text.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-')}`} className="hover:underline text-blue-600">
                {item.text}
            </a>
            {item.children && item.children.length > 0 && (
                <ol className="list-decimal list-inside mt-1">
                    {item.children.map(renderItem)}
                </ol>
            )}
        </li>
    );

    return <ol className="list-decimal list-inside space-y-2">{items.map(renderItem)}</ol>;
};

// --- MAIN COMPONENT ---

interface TableOfContentsCreatorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const TableOfContentsCreator: React.FC<TableOfContentsCreatorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [articleText, setArticleText] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<TocItem[]>([]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!articleText.trim()) {
            setError('Article Text is a required field.');
            return;
        }

        if (!apiKey) {
            setError('API Key not found. Please set your Gemini API Key in the settings.');
            return;
        }

        setIsLoading(true);
        setError(null);
        setResults([]);

        const userInput = `**Article Text:** \n\`\`\`\n${articleText}\n\`\`\``;
        const fullPrompt = `${TOC_CREATOR_PROMPT}\n\n${userInput}`;

        try {
            const ai = new GoogleGenAI({ apiKey });
            // Gemini doesn't officially support fully recursive schemas for infinite nesting.
            // By not providing a strict response schema, we allow for flexible nesting,
            // but we must carefully parse the resulting JSON string.
            const response = await ai.models.generateContent({
                model: "gemini-2.5-flash",
                contents: fullPrompt,
                config: {
                    responseMimeType: "application/json",
                },
            });

            let jsonString = response.text.trim();
            if (jsonString.startsWith('```json')) {
                jsonString = jsonString.replace(/^```json\n/, '').replace(/```$/, '');
            }
            const tocResults = JSON.parse(jsonString);
            setResults(tocResults);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate TOC. The response might not be valid JSON. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !articleText.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition font-mono text-sm";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Table of Contents Creator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Automatically generate a nested Table of Contents from your article text.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div>
                    <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 rounded-xl border border-slate-200 shadow-lg sticky top-24">
                        <div>
                            <label htmlFor="articleText" className={labelClasses}>Full Article Text {requiredSpan}</label>
                            <textarea id="articleText" name="articleText" value={articleText} onChange={e => setArticleText(e.target.value)} className={formFieldClasses} required rows={20} placeholder="Paste your full article content here, including headings..."></textarea>
                        </div>
                        <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                             {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                            {isLoading ? 'Generating...' : 'Generate TOC'}
                        </button>
                    </form>
                </div>

                <div>
                    {isLoading && <Loader />}
                    {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                    
                    {!isLoading && results.length > 0 && (
                        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg sticky top-24">
                            <h2 className="text-xl font-bold text-slate-900 mb-4">Generated Table of Contents</h2>
                            <div className="prose prose-slate max-w-none">
                                <TocListRenderer items={results} />
                            </div>
                        </div>
                    )}

                    {!isLoading && results.length === 0 && !error && (
                        <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200 sticky top-24">
                            <h3 className="text-xl font-medium text-slate-700">Ready to organize your content?</h3>
                            <p className="text-slate-500 mt-2">Enter your article text on the left to create a TOC.</p>
                        </div>
                    )}
                </div>
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default TableOfContentsCreator;
