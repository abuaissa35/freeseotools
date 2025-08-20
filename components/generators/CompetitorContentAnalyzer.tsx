
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { CompetitorContentAnalysis } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const COMPETITOR_CONTENT_ANALYZER_PROMPT = `
**ROLE AND GOAL:**
You are "StrategyDeconstruct AI," an expert SEO and Content Strategist. Your goal is to analyze a competitor's article to reverse-engineer their content strategy, providing the user with actionable insights to create superior content.

**CONTEXT:**
By analyzing a single high-performing article, you can infer a competitor's broader strategy regarding keywords, audience targeting, content structure, and unique angles.

**TASK INSTRUCTIONS:**
1.  **Analyze the Competitor's Content:** Read the provided article text with the user's primary topic in mind to understand its purpose and approach.
2.  **Summarize Overall Strategy:** Provide a concise 'overallStrategy' summary. What is their main goal with this piece (e.g., "Attract beginners with a comprehensive guide," "Target experts with data-driven analysis")?
3.  **Identify Key Topics & Keywords:**
    -   List the main 'keyTopics' (subheadings or core ideas) covered in the article.
    -   Extract the most important 'primaryKeywords' the content seems to be targeting.
4.  **Analyze Content Format & Tone:**
    -   Describe the 'contentFormat' (e.g., "Numbered Listicle," "How-To Guide," "Case Study").
    -   Describe the 'toneAndAudience' (e.g., "Professional tone targeting B2B managers," "Casual and humorous tone for a millennial audience").
5.  **Identify Gaps & Opportunities:** List 3-5 specific 'contentGapsAndOpportunities'. These are topics the competitor *didn't* cover deeply or angles the user could take to improve upon the content.
6.  **Provide Actionable Takeaways:** List 3-5 'actionableTakeaways'. These are direct, actionable steps the user should take when creating their own content on this topic.

**INPUTS FROM USER:**
*   **Your Primary Topic/Keywords:** [User's topic for context]
*   **Competitor's Article Text:** [User's pasted text]

**OUTPUT FORMAT:**
You MUST provide your response as a single JSON object that strictly conforms to the specified schema.
`;

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Analyzing Strategy...</p>
    </div>
);

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
        <h2 className="text-xl font-bold text-slate-900 mb-4">{title}</h2>
        {children}
    </div>
);


// --- MAIN COMPONENT ---

interface CompetitorContentAnalyzerProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const CompetitorContentAnalyzer: React.FC<CompetitorContentAnalyzerProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        userTopic: '',
        competitorContent: '',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<CompetitorContentAnalysis | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.userTopic.trim() || !formData.competitorContent.trim()) {
            setError('All fields are required.');
            return;
        }

        if (!apiKey) {
            setError('API Key not found. Please set your Gemini API Key in the settings.');
            return;
        }

        setIsLoading(true);
        setError(null);
        setResults(null);

        const userInput = `
          **Your Primary Topic/Keywords:** \`${formData.userTopic}\`
          **Competitor's Article Text:** \`${formData.competitorContent}\`
        `;
        const fullPrompt = `${COMPETITOR_CONTENT_ANALYZER_PROMPT}\n\n${userInput}`;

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
                           overallStrategy: { type: Type.STRING },
                           keyTopics: { type: Type.ARRAY, items: { type: Type.STRING } },
                           primaryKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
                           contentFormat: { type: Type.STRING },
                           toneAndAudience: { type: Type.STRING },
                           contentGapsAndOpportunities: { type: Type.ARRAY, items: { type: Type.STRING } },
                           actionableTakeaways: { type: Type.ARRAY, items: { type: Type.STRING } },
                        },
                        required: ["overallStrategy", "keyTopics", "primaryKeywords", "contentFormat", "toneAndAudience", "contentGapsAndOpportunities", "actionableTakeaways"]
                    },
                },
            });

            const analysisResult = JSON.parse(response.text);
            setResults(analysisResult);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to analyze content. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.userTopic.trim() || !formData.competitorContent.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400 font-mono text-sm";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Competitor Content Analyzer</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Deconstruct your competitor's content to find strategic advantages and content gaps.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-1">
                    <form onSubmit={handleSubmit} className="sticky top-24 space-y-6 bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <div>
                            <label htmlFor="userTopic" className={labelClasses}>Your Primary Topic/Keywords {requiredSpan}</label>
                            <input type="text" id="userTopic" name="userTopic" value={formData.userTopic} onChange={e => setFormData(p => ({...p, userTopic: e.target.value}))} className={formFieldClasses} required placeholder="e.g., sustainable fashion, ethical clothing" />
                        </div>
                        <div>
                            <label htmlFor="competitorContent" className={labelClasses}>Competitor's Article Text {requiredSpan}</label>
                            <textarea id="competitorContent" name="competitorContent" value={formData.competitorContent} onChange={e => setFormData(p => ({...p, competitorContent: e.target.value}))} className={formFieldClasses} required rows={15} placeholder="Paste your competitor's full article text here..."></textarea>
                        </div>
                        <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                            {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                            {isLoading ? 'Analyzing...' : 'Analyze Competitor'}
                        </button>
                    </form>
                </div>

                <div className="lg:col-span-2">
                    {isLoading && <Loader />}
                    {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                    
                    {apiKey && !isLoading && !results && !error && (
                        <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200 sticky top-24">
                            <h3 className="text-xl font-medium text-slate-700">Ready to uncover your competitor's secrets?</h3>
                            <p className="text-slate-500 mt-2">Enter your topic and their content to get a strategic analysis.</p>
                        </div>
                    )}

                    {results && (
                        <div className="space-y-6">
                            <Section title="Overall Strategy">
                                <p className="text-slate-600">{results.overallStrategy}</p>
                            </Section>

                            <Section title="Key Topics Covered">
                                <ul className="list-disc list-inside space-y-2 text-slate-700 text-sm">
                                    {results.keyTopics.map((topic, i) => <li key={i}>{topic}</li>)}
                                </ul>
                            </Section>

                             <Section title="Primary Keywords Targeted">
                                <div className="flex flex-wrap gap-2">
                                {results.primaryKeywords.map(kw => (
                                    <span key={kw} className="bg-indigo-100 text-indigo-800 font-medium px-2.5 py-1 text-sm rounded-md">{kw}</span>
                                ))}
                                </div>
                            </Section>

                             <Section title="Content Format, Tone & Audience">
                                <p className="text-slate-600"><strong>Format:</strong> {results.contentFormat}</p>
                                <p className="text-slate-600 mt-2"><strong>Tone & Audience:</strong> {results.toneAndAudience}</p>
                            </Section>

                             <Section title="Content Gaps & Opportunities">
                                 <div className="space-y-3">
                                    {results.contentGapsAndOpportunities.map((gap, i) => (
                                        <div key={i} className="border-l-4 border-yellow-500 pl-3 bg-yellow-50 p-3 rounded-r-md text-yellow-800 text-sm">
                                            {gap}
                                        </div>
                                    ))}
                                </div>
                            </Section>

                            <Section title="Actionable Takeaways">
                                <ul className="list-disc list-inside space-y-2 text-green-800 text-sm bg-green-50 p-4 rounded-md">
                                    {results.actionableTakeaways.map((sugg, i) => <li key={i}>{sugg}</li>)}
                                </ul>
                            </Section>
                        </div>
                    )}
                </div>
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default CompetitorContentAnalyzer;
