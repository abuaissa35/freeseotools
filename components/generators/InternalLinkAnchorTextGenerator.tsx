
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { InternalLinkAnchorText } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const ANCHOR_TEXT_PROMPT = `
**ROLE AND GOAL:**
You are "LinkMaster AI," an expert SEO specialist with a deep understanding of internal linking and information architecture. Your goal is to generate contextual, SEO-optimized anchor text suggestions for linking one piece of content to another.

**CONTEXT & BEST PRACTICES:**
- **Relevance is Key:** The anchor text must be highly relevant to the content of the **target** page.
- **Natural Language:** The anchor text must fit naturally within the context of the **source** content.
- **Variety:** A healthy link profile uses a mix of anchor text types. Avoid over-optimizing with only exact-match keywords.
- **User Experience:** The anchor text should accurately set the user's expectation of what they will find when they click the link.

**ANCHOR TEXT TYPES TO GENERATE:**
- **Exact Match:** Uses the primary keyword of the target page.
- **Partial Match:** A variation or longer phrase containing the primary keyword.
- **Branded:** Uses the provided brand name.
- **Descriptive:** Describes what the linked page is about (e.g., "our complete guide to...").
- **Generic:** An engaging alternative to "click here" (e.g., "read the full study here").
- **Naked URL:** The URL itself used as the anchor text.

**TASK INSTRUCTIONS:**
1.  **Analyze Inputs:** Read the **Source Content** to find the best place to insert a link. Read the **Target Page Description** to understand what it's about.
2.  **Generate Variations:** Create 5-7 anchor text variations, ensuring you provide a mix of the types listed above.
3.  **Provide Strategic Details for Each Suggestion:**
    -   'anchorText': The suggested text for the link. For 'Naked URL' type, this should be the target URL.
    -   'type': The anchor text type.
    -   'relevanceScore' (0-100): A score rating how relevant and effective the anchor text is.
    -   'reasoning': A brief explanation of why this is a good choice.
    -   'placementContext': A 1-2 sentence snippet from the **Source Content** showing EXACTLY where this link would fit naturally. Highlight the suggested anchor text within this context using **markdown bold**.
    -   'htmlCode': The full HTML link tag, e.g., \`<a href="[Target Page URL]">[Anchor Text]</a>\`.

**INPUTS FROM USER:**
*   **Source Content:** [The paragraph/text where the link will be placed]
*   **Target Page Description / Keywords:** [A description of the page being linked to, including its main keywords]
*   **Target Page URL:** [The URL of the page being linked to]
*   **Brand Name (for branded anchors):** [The user's brand name]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects, strictly conforming to the specified schema.
`;

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Generating Anchor Text...</p>
    </div>
);

const CodeBlock: React.FC<{ code: string; onCopy: () => void; isCopied: boolean }> = ({ code, onCopy, isCopied }) => (
    <div className="relative group mt-2">
        <pre className="bg-slate-800 text-white p-2 rounded-md overflow-x-auto text-xs font-mono">
            <code>{code}</code>
        </pre>
        <button
            onClick={onCopy}
            className="absolute top-1 right-1 bg-slate-600 hover:bg-slate-500 text-white text-xs font-bold py-1 px-2 rounded-md opacity-0 group-hover:opacity-100 transition-opacity"
        >
            {isCopied ? 'Copied!' : 'Copy'}
        </button>
    </div>
);

interface ResultCardProps {
    result: InternalLinkAnchorText;
    onCopy: (text: string) => void;
    copiedText: string | null;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, onCopy, copiedText }) => {
    const contextHtml = result.placementContext?.replace(/\*\*(.*?)\*\*/g, '<strong class="bg-yellow-200 px-1 rounded-sm">$1</strong>');
    
    return (
        <div className="bg-white border border-slate-200 rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200 p-4">
            <div className="flex justify-between items-start gap-3">
                <div className="flex-grow">
                    <span className="text-xs font-bold bg-blue-100 text-blue-800 px-2 py-1 rounded-full">{result.type}</span>
                    <h3 className="text-lg font-semibold text-slate-800 mt-2 hover:text-blue-600 cursor-pointer underline decoration-dotted decoration-blue-500">
                        {result.anchorText}
                    </h3>
                </div>
                <div className="flex-shrink-0 text-center">
                     <div className="text-3xl font-bold text-green-600">{result.relevanceScore}</div>
                     <div className="text-xs font-semibold text-slate-500">Relevance</div>
                </div>
            </div>
            <div className="mt-3 space-y-3">
                {result.placementContext && (
                     <div>
                        <h4 className="text-sm font-semibold text-slate-600">Suggested Placement:</h4>
                        <p className="text-sm text-slate-500 mt-1 p-2 bg-slate-50 rounded-md italic" dangerouslySetInnerHTML={{ __html: contextHtml || ''}} />
                    </div>
                )}
                 <div>
                    <h4 className="text-sm font-semibold text-slate-600">Reasoning:</h4>
                    <p className="text-sm text-slate-500 mt-1">{result.reasoning}</p>
                </div>
                 {result.htmlCode && (
                     <div>
                        <h4 className="text-sm font-semibold text-slate-600">HTML Code:</h4>
                        <CodeBlock code={result.htmlCode} onCopy={() => onCopy(result.htmlCode || '')} isCopied={copiedText === result.htmlCode} />
                    </div>
                 )}
            </div>
        </div>
    );
};


interface InternalLinkAnchorTextGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const InternalLinkAnchorTextGenerator: React.FC<InternalLinkAnchorTextGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        sourceContent: '',
        targetDescription: '',
        targetUrl: '',
        brandName: '',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<InternalLinkAnchorText[]>([]);
    const [copiedText, setCopiedText] = useState<string | null>(null);

    const handleCopy = (text: string) => {
        navigator.clipboard.writeText(text);
        setCopiedText(text);
        setTimeout(() => setCopiedText(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.sourceContent.trim() || !formData.targetDescription.trim() || !formData.targetUrl.trim()) {
            setError('Source Content, Target Description, and Target URL are required.');
            return;
        }

        if (!apiKey) {
            setError('API Key not found. Please set your Gemini API Key in the settings.');
            return;
        }

        setIsLoading(true);
        setError(null);
        setResults([]);

        const userInput = `**INPUTS FROM USER:**
*   **Source Content:** \`${formData.sourceContent}\`
*   **Target Page Description / Keywords:** \`${formData.targetDescription}\`
*   **Target Page URL:** \`${formData.targetUrl}\`
*   **Brand Name (for branded anchors):** \`${formData.brandName || 'Not provided'}\``;

        const fullPrompt = `${ANCHOR_TEXT_PROMPT}\n\n${userInput}`;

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
                                anchorText: { type: Type.STRING },
                                type: { type: Type.STRING },
                                relevanceScore: { type: Type.INTEGER },
                                reasoning: { type: Type.STRING },
                                placementContext: { type: Type.STRING },
                                htmlCode: { type: Type.STRING },
                            },
                        },
                    },
                },
            });

            const suggestions = JSON.parse(response.text);
            setResults(suggestions);

        } catch (err) {
            console.error(err);
            setError(`Failed to generate suggestions. Please check your API key and try again. Details: ${err instanceof Error ? err.message : 'Unknown error'}`);
        } finally {
            setIsLoading(false);
        }
    };

    const isFormIncomplete = !formData.sourceContent.trim() || !formData.targetDescription.trim() || !formData.targetUrl.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Internal Link Anchor Text Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Generate contextual, SEO-optimized anchor text to improve your site's link structure.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-1">
                    <form onSubmit={handleSubmit} className="space-y-4 bg-white p-6 rounded-xl border border-slate-200 shadow-lg sticky top-24">
                        <h2 className="text-xl font-bold text-slate-800">Link Details</h2>
                        <div>
                            <label htmlFor="sourceContent" className={labelClasses}>Source Content <span className="text-red-500">*</span></label>
                            <textarea id="sourceContent" name="sourceContent" value={formData.sourceContent} onChange={e => setFormData(p => ({ ...p, sourceContent: e.target.value }))} className={formFieldClasses} required rows={6} placeholder="Paste the paragraph where you want to add the link..."></textarea>
                            <p className="text-xs text-slate-500 mt-1">The text you're linking FROM.</p>
                        </div>
                        <div>
                            <label htmlFor="targetUrl" className={labelClasses}>Target Page URL <span className="text-red-500">*</span></label>
                            <input type="url" id="targetUrl" name="targetUrl" value={formData.targetUrl} onChange={e => setFormData(p => ({ ...p, targetUrl: e.target.value }))} className={formFieldClasses} required placeholder="https://example.com/target-page" />
                        </div>
                        <div>
                            <label htmlFor="targetDescription" className={labelClasses}>Target Page Description / Keywords <span className="text-red-500">*</span></label>
                            <textarea id="targetDescription" name="targetDescription" value={formData.targetDescription} onChange={e => setFormData(p => ({ ...p, targetDescription: e.target.value }))} className={formFieldClasses} required rows={3} placeholder="Briefly describe the page you're linking TO..."></textarea>
                        </div>
                         <div>
                            <label htmlFor="brandName" className={labelClasses}>Brand Name (Optional)</label>
                            <input type="text" id="brandName" name="brandName" value={formData.brandName} onChange={e => setFormData(p => ({ ...p, brandName: e.target.value }))} className={formFieldClasses} placeholder="e.g., Acme Inc." />
                        </div>
                        <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all">
                            {isLoading ? 'Generating...' : 'Generate Anchor Text'}
                        </button>
                    </form>
                </div>
                
                <div className="lg:col-span-2">
                    {isLoading && <Loader />}
                    {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                    
                    {!isLoading && results.length > 0 && (
                        <div className="space-y-4">
                            {results.map((result, i) => (
                                 <ResultCard 
                                    key={`${result.anchorText}-${i}`}
                                    result={result}
                                    onCopy={handleCopy}
                                    copiedText={copiedText}
                                />
                            ))}
                        </div>
                    )}

                    {!isLoading && results.length === 0 && !error && (
                        <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200 sticky top-24">
                            <h3 className="text-xl font-medium text-slate-700">Ready to build better links?</h3>
                            <p className="text-slate-500 mt-2">Fill out the form to get contextual anchor text suggestions.</p>
                        </div>
                    )}
                </div>
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default InternalLinkAnchorTextGenerator;
