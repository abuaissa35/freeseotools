
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { PostPreviewSnippet } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const SNIPPET_GENERATOR_PROMPT = `
**ROLE AND GOAL:**
You are "SnippetCraft AI," an expert social media copywriter specializing in creating high-CTR link preview snippets (Open Graph & Twitter Cards). Your mission is to distill a piece of content into a compelling title and description that makes users want to click.

**CONTEXT & BEST PRACTICES:**
- **Title (og:title):** Should be short, punchy, and attention-grabbing. Optimal length is 40-60 characters.
- **Description (og:description):** A concise, enticing summary. Optimal length is 125-155 characters. It should complement the title and create a curiosity gap.
- **Goal:** The snippet is an ad for the content. It needs to be irresistible.

**TASK INSTRUCTIONS:**
1.  **Analyze the Content:** Read the provided **Content/Article Body** to understand its core message, value, and key takeaways.
2.  **Generate Variations:** Create 5-7 distinct snippet variations.
3.  **Provide Strategic Details:** For each variation, you MUST provide:
    -   'title': A compelling headline for the link preview.
    -   'description': A concise and engaging summary.
    -   'seoScore' (0-100): A rating based on its potential CTR, clarity, and keyword relevance.
    -   'reasoning': A brief explanation of the strategy used (e.g., "Uses a surprising statistic to create a hook," "Asks a relatable question to draw the user in.").

**INPUTS FROM USER:**
*   **Content/Article Body:** [User's Content]
*   **Website Domain:** [User's Domain]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects, conforming to the specified schema.
`;

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Generating Snippets...</p>
    </div>
);

interface ResultCardProps {
    result: PostPreviewSnippet;
    domain: string;
    onCopy: () => void;
    isCopied: boolean;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, domain, onCopy, isCopied }) => (
    <div className="bg-white border border-slate-200 rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200 p-4">
        <div className="flex justify-between items-center mb-4">
            <h4 className="font-bold text-slate-800">Preview &amp; Strategy</h4>
             <button onClick={onCopy} title="Copy Title & Description" className="text-sm font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1.5 transition-colors">
                {isCopied ? 'Copied!' : 'Copy Snippet'}
            </button>
        </div>

        {/* Preview Card */}
        <div className="border border-slate-300 rounded-lg overflow-hidden my-2">
            <div className="bg-slate-200 h-40 flex items-center justify-center">
                 <svg className="w-10 h-10 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
            </div>
            <div className="p-3 bg-slate-50">
                <p className="text-xs uppercase text-slate-500 font-semibold">{domain || 'yourwebsite.com'}</p>
                <p className="font-bold text-slate-800 mt-1">{result.title}</p>
                <p className="text-sm text-slate-600 mt-1">{result.description}</p>
            </div>
        </div>

        <div className="mt-4">
            <p className="text-sm text-slate-600 bg-slate-100 p-2 rounded-md border border-slate-200">
                <strong>Strategy:</strong> {result.reasoning}
            </p>
            <div className="text-right text-sm font-semibold mt-2 text-green-600">
                CTR Score: {result.seoScore}/100
            </div>
        </div>
    </div>
);


// --- MAIN COMPONENT ---

interface PostPreviewSnippetGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const PostPreviewSnippetGenerator: React.FC<PostPreviewSnippetGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        content: '',
        domain: '',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<PostPreviewSnippet[]>([]);
    const [copiedSnippet, setCopiedSnippet] = useState<string | null>(null);

    const handleCopy = (snippet: PostPreviewSnippet) => {
        const textToCopy = `Title: ${snippet.title}\nDescription: ${snippet.description}`;
        navigator.clipboard.writeText(textToCopy);
        setCopiedSnippet(snippet.title);
        setTimeout(() => setCopiedSnippet(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.content.trim()) {
            setError('Content/Article Body is a required field.');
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
          *   **Content/Article Body:** \`${formData.content}\`
          *   **Website Domain:** \`${formData.domain || 'yourwebsite.com'}\`
        `;
        const fullPrompt = `${SNIPPET_GENERATOR_PROMPT}\n\n${userInput}`;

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
                                description: { type: Type.STRING },
                                seoScore: { type: Type.INTEGER },
                                reasoning: { type: Type.STRING },
                            },
                            required: ["title", "description", "seoScore", "reasoning"]
                        },
                    },
                },
            });

            const snippetResults = JSON.parse(response.text);
            setResults(snippetResults);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate snippets. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.content.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Post Preview Snippet Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Optimize how your links appear on social media to get more clicks and engagement.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div>
                        <label htmlFor="content" className={labelClasses}>Content / Article Body {requiredSpan}</label>
                        <textarea id="content" name="content" value={formData.content} onChange={(e) => setFormData(p => ({...p, content: e.target.value}))} className={formFieldClasses} required rows={8} placeholder="Paste your full article text or a detailed summary here..."></textarea>
                    </div>
                    <div>
                        <label htmlFor="domain" className={labelClasses}>Website Domain (for preview)</label>
                        <input type="text" id="domain" name="domain" value={formData.domain} onChange={(e) => setFormData(p => ({...p, domain: e.target.value}))} className={formFieldClasses} placeholder="e.g., yourblog.com" />
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                         {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Generating...' : 'Generate Snippets'}
                    </button>
                </form>
            </div>

            <div className="mt-12 max-w-4xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {!isLoading && results.length > 0 && (
                     <div className="space-y-6">
                      {results.map((result, index) => (
                          <ResultCard 
                            key={index} 
                            result={result}
                            domain={formData.domain}
                            onCopy={() => handleCopy(result)}
                            isCopied={copiedSnippet === result.title}
                          />
                        ))}
                    </div>
                )}

                {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Ready to make your links stand out?</h3>
                        <p className="text-slate-500 mt-2">Paste your content above to generate optimized link previews.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default PostPreviewSnippetGenerator;
