import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { KeywordCluster } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const KEYWORD_CLUSTERING_PROMPT = `
**ROLE AND GOAL:**
You are an expert SEO and data analyst specializing in keyword research and content strategy. Your primary task is to take a raw list of keywords and group them into tight, semantically related clusters. Each cluster should represent a clear user intent or sub-topic, suitable for planning website architecture or content pillars.

**CONTEXT:**
Keyword clustering helps SEOs understand the topical landscape of their keywords. Instead of targeting individual keywords, they can create a single, comprehensive page that targets an entire cluster, thereby capturing traffic from multiple related queries.

**TASK INSTRUCTIONS:**
1.  **Analyze the List:** Deeply analyze the provided list of keywords to identify underlying topics, shared terms, and user intents (e.g., informational "how-to", commercial "best X", navigational "brand name").
2.  **Form Clusters:** Group the keywords into logical clusters. A keyword should belong to only one cluster.
3.  **Name Clusters:** For each cluster, create a short, descriptive 'clusterName' that accurately summarizes the group's central theme (e.g., "Sourdough Baking for Beginners", "Sourdough Starter Problems", "Best Sourdough Equipment"). The name should be a good potential title for a pillar page.
4.  **Return All Keywords:** Ensure that every single keyword from the input list is assigned to a cluster.

**INPUTS FROM USER:**
*   **Keyword List:** A list of keywords, one per line.

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects. Each object represents a cluster and must contain a 'clusterName' and an array of 'keywords' (strings).
`;

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Clustering Keywords...</p>
    </div>
);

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

interface KeywordClusteringToolProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const KeywordClusteringTool: React.FC<KeywordClusteringToolProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [keywordInput, setKeywordInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<KeywordCluster[]>([]);
    const [copiedCluster, setCopiedCluster] = useState<string | null>(null);

    const handleCopy = (clusterName: string, keywords: string[]) => {
        const textToCopy = keywords.join('\n');
        navigator.clipboard.writeText(textToCopy);
        setCopiedCluster(clusterName);
        setTimeout(() => setCopiedCluster(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const keywords = keywordInput.split('\n').filter(k => k.trim() !== '');
        if (keywords.length < 2) {
            setError('Please provide at least two keywords to form a cluster.');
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
          **Keyword List:** \n${keywords.join('\n')}
        `;
        const fullPrompt = `${KEYWORD_CLUSTERING_PROMPT}\n\n${userInput}`;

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
                                clusterName: { type: Type.STRING },
                                keywords: {
                                    type: Type.ARRAY,
                                    items: { type: Type.STRING }
                                }
                            },
                            required: ["clusterName", "keywords"]
                        },
                    },
                },
            });

            const clusterResults = JSON.parse(response.text);
            setResults(clusterResults);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to cluster keywords. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = keywordInput.split('\n').filter(k => k.trim() !== '').length < 2;
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition font-mono text-sm";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Keyword Clustering Tool</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Automatically group large keyword lists into tight, semantically related clusters.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div>
                        <label htmlFor="keywordInput" className={labelClasses}>Keyword List <span className="text-red-500">*</span></label>
                        <textarea id="keywordInput" name="keywordInput" value={keywordInput} onChange={(e) => setKeywordInput(e.target.value)} className={formFieldClasses} required rows={12} placeholder="Paste keywords, one per line..."></textarea>
                        <p className="text-xs text-slate-500 mt-2">
                           Paste your keyword list here. The more keywords you provide, the better the clusters will be.
                        </p>
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                        {isLoading ? ( <> <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div> Clustering... </> ) : ( 'Cluster Keywords' )}
                    </button>
                </form>
            </div>

            <div className="mt-12 max-w-7xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {!isLoading && results.length > 0 && (
                     <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                        {results.map((cluster, index) => (
                            <div key={index} className="bg-white p-5 rounded-xl border border-slate-200 shadow-lg flex flex-col">
                                <div className="flex justify-between items-center mb-4 border-b-2 border-blue-200 pb-3">
                                    <h3 className="text-lg font-bold text-slate-900">{cluster.clusterName}</h3>
                                    <button onClick={() => handleCopy(cluster.clusterName, cluster.keywords)} className="text-sm font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1.5 transition-colors">
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                        </svg>
                                        {copiedCluster === cluster.clusterName ? 'Copied!' : 'Copy Keywords'}
                                    </button>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {cluster.keywords.map((keyword, kIndex) => (
                                       <span key={kIndex} className="bg-slate-100 text-slate-700 font-medium px-2.5 py-1 rounded-md text-sm">
                                            {keyword}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-50 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Ready to organize your keywords?</h3>
                        <p className="text-slate-500 mt-2">Paste a list of keywords above to automatically group them into content pillars.</p>
                    </div>
                )}
            </div>
            
            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />

            <div className="mt-20 max-w-4xl mx-auto">
                 <h2 className="text-2xl font-bold text-slate-800 mb-4 text-center">Frequently Asked Questions</h2>
                 <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                    <FaqAccordion title="What is keyword clustering?">
                        <p>Keyword clustering is the process of grouping keywords that are semantically related or share a similar search intent. Instead of treating each keyword as a separate target, you group them to create comprehensive content that can rank for multiple queries at once.</p>
                    </FaqAccordion>
                     <FaqAccordion title="How does this tool help my SEO strategy?">
                        <p>This tool transforms messy keyword lists into a clean content plan. It helps you:</p>
                        <ul className="list-disc list-inside mt-2 space-y-1">
                            <li><strong>Build Topical Authority:</strong> By creating in-depth content that covers an entire cluster, you signal to Google that you are an expert on that topic.</li>
                            <li><strong>Improve Site Architecture:</strong> Each cluster can represent a "pillar page" with individual keywords forming the "cluster content" that links back to it.</li>
                            <li><strong>Streamline Content Creation:</strong> Focus on creating one great piece of content per cluster instead of many small, repetitive articles.</li>
                        </ul>
                    </FaqAccordion>
                     <FaqAccordion title="How should I use the cluster names?">
                        <p>The cluster names are AI-generated suggestions for the main topic of the group. They are often excellent starting points for the title of your pillar page or main article that targets all the keywords in that cluster.</p>
                    </FaqAccordion>
                 </div>
            </div>
        </ToolPageLayout>
    );
};

export default KeywordClusteringTool;