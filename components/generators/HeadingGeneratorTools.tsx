import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { GeneratedH2Heading } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const HEADING_GENERATOR_PROMPT = `
**ROLE AND GOAL:**
You are "StructurAI," an expert SEO Content Architect. Your goal is to generate a well-structured, logical, and SEO-optimized heading hierarchy (H2s and H3s) for a given topic. This structure will serve as the backbone for a comprehensive article.

**CONTEXT & BEST PRACTICES:**
- **Hierarchy:** Headings must follow a logical order. H3s should be sub-topics of their parent H2.
- **Keyword Integration:** The primary topic/keyword should feature in some H2s.
- **Clarity & Conciseness:** Headings should be clear, concise, and tell the reader what to expect in the section.
- **User Intent:** Headings should address potential user questions and search intents related to the topic.

**TASK INSTRUCTIONS:**
1.  **Analyze the Topic:** Deeply understand the user's main topic.
2.  **Generate H2s:** Create 4-6 main H2 headings that cover the topic broadly.
3.  **Generate H3s:** For each H2, generate 2-4 relevant H3 subheadings that dive deeper into that specific section.
4.  **Provide SEO Insights:** For each H3, you MUST provide:
    -   'seoScore' (0-100): A rating of the heading's effectiveness based on clarity, keyword relevance, and potential to answer a user's question.
    -   'reasoning': A brief explanation of why this heading is a good choice for SEO and user experience.

**INPUTS FROM USER:**
*   **Primary Topic:** [User's Primary Topic]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects. Each object represents an H2 section and must contain the H2 'heading' and an array of 'subHeadings' (H3s). Each H3 object must contain its 'heading', 'seoScore', and 'reasoning'.
`;

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Generating Headings...</p>
    </div>
);

// --- MAIN COMPONENT ---

interface HeadingGeneratorToolsProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const HeadingGeneratorTools: React.FC<HeadingGeneratorToolsProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [topic, setTopic] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<GeneratedH2Heading[]>([]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!topic.trim()) {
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

        const userInput = `**Primary Topic:** \`${topic}\``;
        const fullPrompt = `${HEADING_GENERATOR_PROMPT}\n\n${userInput}`;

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
                                heading: { type: Type.STRING },
                                subHeadings: {
                                    type: Type.ARRAY,
                                    items: {
                                        type: Type.OBJECT,
                                        properties: {
                                            heading: { type: Type.STRING },
                                            seoScore: { type: Type.INTEGER },
                                            reasoning: { type: Type.STRING },
                                        },
                                        required: ["heading", "seoScore", "reasoning"]
                                    }
                                }
                            },
                            required: ["heading", "subHeadings"]
                        },
                    },
                },
            });

            const headingResults = JSON.parse(response.text);
            setResults(headingResults);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate headings. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !topic.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Heading Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Generate a complete H2 and H3 heading structure for your articles.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div>
                        <label htmlFor="topic" className={labelClasses}>Primary Topic / Keyword {requiredSpan}</label>
                        <input type="text" id="topic" name="topic" value={topic} onChange={e => setTopic(e.target.value)} className={formFieldClasses} required placeholder="e.g., The benefits of container gardening" />
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                         {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Generating...' : 'Generate Headings'}
                    </button>
                </form>
            </div>

            <div className="mt-12 max-w-4xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {!isLoading && results.length > 0 && (
                    <div className="space-y-6">
                        {results.map((h2, index) => (
                            <div key={index} className="bg-white p-5 rounded-xl border border-slate-200 shadow-lg">
                                <h2 className="text-xl font-bold text-slate-900 border-b-2 border-blue-200 pb-2 mb-4">
                                    <span className="font-mono text-lg bg-blue-100 text-blue-700 px-2 py-1 rounded-md mr-3">H2</span>
                                    {h2.heading}
                                </h2>
                                <div className="space-y-4 pl-4">
                                    {h2.subHeadings.map((h3, h3Index) => (
                                        <div key={h3Index} className="border-l-2 border-slate-200 pl-4">
                                            <h3 className="text-lg font-semibold text-slate-800">
                                                 <span className="font-mono text-md bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-md mr-2">H3</span>
                                                {h3.heading}
                                            </h3>
                                             <p className="text-sm text-slate-500 mt-1 bg-slate-50 p-2 rounded-md border border-slate-200">
                                                <strong>Strategy:</strong> {h3.reasoning}
                                            </p>
                                            <div className="mt-2 text-right text-sm font-semibold text-green-600">
                                                SEO Score: {h3.seoScore}/100
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Ready to structure your content?</h3>
                        <p className="text-slate-500 mt-2">Enter your topic above to generate a full heading hierarchy.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default HeadingGeneratorTools;