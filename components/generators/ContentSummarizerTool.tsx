
import React, { useState, useMemo } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { ContentSummaryResult } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const CONTENT_SUMMARIZER_PROMPT = `
**ROLE AND GOAL:**
You are "SummarizePro AI," an expert content analyst. Your primary goal is to transform long-form content into clear, concise, and accurate summaries. You must capture the core essence and key insights of the original text.

**CONTEXT & SUMMARY STYLES:**
- **Executive Summary:** A short, professional paragraph for business contexts.
- **Key Takeaways (Bullets):** A scannable list of the most important points.
- **One-Sentence Summary:** The ultimate distillation of the content's core message.

**TASK INSTRUCTIONS:**
1.  **Analyze the Text:** Read and deeply understand the user's **Original Content**.
2.  **Generate Variations:** Create 3-5 distinct summary variations, each with a different style and length as requested.
3.  **Provide Strategic Details for Each Summary:**
    -   'title': The type of summary generated (e.g., "Executive Summary").
    -   'summary': The summary text itself. Use markdown for bullet points.
    -   'wordCount': The exact word count of the summary.
    -   'readingTimeReduction': An estimated percentage of reading time saved compared to the original text.

**INPUTS FROM USER:**
*   **Original Content:** [User's text block]
*   **Summary Style:** [User's chosen style]
*   **Summary Length:** [User's chosen length]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects, conforming to the specified schema.
`;

const summaryStyles = ['Executive Summary', 'Key Takeaways (Bullets)', 'One-Sentence Summary'];
const summaryLengths = ['Short', 'Medium', 'Detailed'];

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Summarizing Content...</p>
    </div>
);

const SimpleMarkdownRenderer: React.FC<{ content: string }> = ({ content }) => {
    const renderContent = () => {
        const lines = content.split('\n');
        const listItems: JSX.Element[] = [];

        for (const line of lines) {
            const trimmedLine = line.trim();
            if (trimmedLine.startsWith('* ') || trimmedLine.startsWith('- ')) {
                listItems.push(<li key={line}>{trimmedLine.substring(2)}</li>);
            } else if(trimmedLine) {
                 return <p className="whitespace-pre-line leading-relaxed">{content}</p>
            }
        }
        
        if (listItems.length > 0) {
            return <ul className="list-disc list-inside space-y-2">{listItems}</ul>;
        }
        
        return <p className="whitespace-pre-line leading-relaxed">{content}</p>;
    };

    return <div>{renderContent()}</div>;
};


interface ResultCardProps {
    result: ContentSummaryResult;
    onCopy: () => void;
    isCopied: boolean;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, onCopy, isCopied }) => (
    <div className="bg-white border border-slate-200 rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200">
        <div className="p-4">
            <div className="flex justify-between items-center mb-3">
                 <h3 className="text-lg font-bold text-slate-800">{result.title}</h3>
                 <button onClick={onCopy} title="Copy Summary" className="p-2 text-slate-500 hover:text-blue-600 rounded-full hover:bg-slate-100 transition-colors">
                     {isCopied ? (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                     ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                     )}
                </button>
            </div>
             <div className="prose prose-sm prose-slate max-w-none">
                 <SimpleMarkdownRenderer content={result.summary} />
            </div>
        </div>
        <div className="bg-slate-50 p-3 border-t border-slate-200 flex justify-between items-center text-xs">
            <span className="font-semibold text-slate-600">Word Count: <span className="font-bold">{result.wordCount}</span></span>
            <span className="font-semibold text-green-600">~{result.readingTimeReduction}% Time Saved</span>
        </div>
    </div>
);


// --- MAIN COMPONENT ---

interface ContentSummarizerToolProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const ContentSummarizerTool: React.FC<ContentSummarizerToolProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        text: '',
        style: summaryStyles[0],
        length: summaryLengths[1],
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<ContentSummaryResult[]>([]);
    const [copiedList, setCopiedList] = useState<string | null>(null);

    const handleCopy = (summary: ContentSummaryResult) => {
        navigator.clipboard.writeText(summary.summary);
        setCopiedList(summary.title);
        setTimeout(() => setCopiedList(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.text.trim()) {
            setError('Text to Summarize is a required field.');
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
          *   **Original Content:** \`${formData.text}\`
          *   **Summary Style:** \`${formData.style}\`
          *   **Summary Length:** \`${formData.length}\`
        `;
        const fullPrompt = `${CONTENT_SUMMARIZER_PROMPT}\n\n${userInput}`;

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
                                summary: { type: Type.STRING },
                                wordCount: { type: Type.INTEGER },
                                readingTimeReduction: { type: Type.INTEGER },
                            },
                            required: ["title", "summary", "wordCount", "readingTimeReduction"]
                        },
                    },
                },
            });

            const summaryResults = JSON.parse(response.text);
            setResults(summaryResults);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate summary. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.text.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Content Summarizer</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Instantly transform long articles and documents into concise, easy-to-digest summaries.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div>
                    <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 rounded-xl border border-slate-200 shadow-lg sticky top-24">
                        <div>
                            <label htmlFor="text" className={labelClasses}>Text to Summarize {requiredSpan}</label>
                            <textarea id="text" name="text" value={formData.text} onChange={e => setFormData(p => ({...p, text: e.target.value}))} className={formFieldClasses} required rows={12} placeholder="Paste your article, report, or any long text here..."></textarea>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="style" className={labelClasses}>Summary Style</label>
                                <select id="style" name="style" value={formData.style} onChange={e => setFormData(p => ({...p, style: e.target.value}))} className={formFieldClasses}>
                                    {summaryStyles.map(t => <option key={t} value={t}>{t}</option>)}
                                </select>
                            </div>
                             <div>
                                <label htmlFor="length" className={labelClasses}>Summary Length</label>
                                <select id="length" name="length" value={formData.length} onChange={e => setFormData(p => ({...p, length: e.target.value}))} className={formFieldClasses}>
                                    {summaryLengths.map(t => <option key={t} value={t}>{t}</option>)}
                                </select>
                            </div>
                        </div>
                        <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                             {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                            {isLoading ? 'Summarizing...' : 'Generate Summary'}
                        </button>
                    </form>
                </div>

                <div>
                    {isLoading && <Loader />}
                    {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                    
                    {!isLoading && results.length > 0 && (
                        <div className="space-y-4">
                            {results.map((result, index) => (
                                 <ResultCard 
                                    key={index} 
                                    result={result}
                                    onCopy={() => handleCopy(result)}
                                    isCopied={copiedList === result.title}
                                />
                            ))}
                        </div>
                    )}

                    {!isLoading && results.length === 0 && !error && (
                        <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200 sticky top-24">
                            <h3 className="text-xl font-medium text-slate-700">Get the key points, fast.</h3>
                            <p className="text-slate-500 mt-2">Enter your text on the left to get a concise summary.</p>
                        </div>
                    )}
                </div>
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default ContentSummarizerTool;
