
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { MarketResearchReport } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const MARKET_RESEARCH_PROMPT = `
**ROLE AND GOAL:**
You are "MarketMind AI," an expert Market Research Analyst and Content Strategist. Your goal is to generate a comprehensive, data-driven market research report for a specific industry, providing actionable insights that can be used to create highly relevant and effective content.

**CONTEXT & REPORT STRUCTURE:**
You will generate a complete report with four key sections:
1.  **Market Overview:** A summary of the industry's current state, including size, key trends, and future outlook.
2.  **SWOT Analysis:** A classic analysis of the industry's Strengths, Weaknesses, Opportunities, and Threats.
3.  **Target Audience Personas:** Detailed profiles of 2-3 key customer segments within the industry.
4.  **Content Opportunities:** Specific, creative content ideas designed to capitalize on the market insights.

**TASK INSTRUCTIONS:**
1.  **Analyze Inputs:** Deeply understand the user's **Industry** and **Geographic Region**.
2.  **Generate the Full Report:** Based on your knowledge, simulate a market analysis and generate content for all four sections.
3.  **Provide Detailed & Structured Data:**
    -   'marketOverview': A concise paragraph.
    -   'swotAnalysis': An object with four arrays of strings ('strengths', 'weaknesses', 'opportunities', 'threats').
    -   'targetAudience': An array of 2-3 persona objects. Each must include a 'name', 'demographics', 'painPoints' (array of strings), and 'goals' (array of strings).
    -   'contentOpportunities': An array of 3-5 opportunity objects. Each must include a 'topic', 'format', 'angle', and 'rationale'.

**INPUTS FROM USER:**
*   **Industry:** [User's Industry]
*   **Geographic Region (Optional):** [User's Region]

**OUTPUT FORMAT:**
You MUST provide your response as a single JSON object that strictly conforms to the specified schema.
`;

const regions = ['Global', 'North America', 'Europe', 'Asia', 'South America', 'Africa', 'Australia', 'Middle East'];

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Generating Market Research...</p>
    </div>
);

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
        <h2 className="text-2xl font-bold text-slate-900 mb-4 border-b-2 border-blue-200 pb-2">{title}</h2>
        {children}
    </div>
);


// --- MAIN COMPONENT ---

interface MarketResearchGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const MarketResearchGenerator: React.FC<MarketResearchGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        industry: '',
        region: regions[0],
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<MarketResearchReport | null>(null);
    const [copied, setCopied] = useState(false);

    const formatReportForCopy = (report: MarketResearchReport): string => {
        let text = `## Market Research Report for ${formData.industry}\n\n`;
        
        text += `### Market Overview\n`;
        text += `${report.marketOverview || 'N/A'}\n\n`;
    
        text += `### SWOT Analysis\n`;
        text += `**Strengths:**\n- ${report.swotAnalysis?.strengths?.join('\n- ') ?? 'N/A'}\n\n`;
        text += `**Weaknesses:**\n- ${report.swotAnalysis?.weaknesses?.join('\n- ') ?? 'N/A'}\n\n`;
        text += `**Opportunities:**\n- ${report.swotAnalysis?.opportunities?.join('\n- ') ?? 'N/A'}\n\n`;
        text += `**Threats:**\n- ${report.swotAnalysis?.threats?.join('\n- ') ?? 'N/A'}\n\n`;
    
        text += `### Target Audience Personas\n`;
        report.targetAudience?.forEach(persona => {
            text += `**${persona.name}**\n`;
            text += `*Demographics:* ${persona.demographics}\n`;
            text += `*Pain Points:*\n- ${persona.painPoints?.join('\n- ') ?? 'N/A'}\n`;
            text += `*Goals:*\n- ${persona.goals?.join('\n- ') ?? 'N/A'}\n\n`;
        });
    
        text += `### Content Opportunities\n`;
        report.contentOpportunities?.forEach(opp => {
            text += `**${opp.topic}**\n`;
            text += `*Format:* ${opp.format}\n`;
            text += `*Angle:* ${opp.angle}\n`;
            text += `*Rationale:* ${opp.rationale}\n\n`;
        });
    
        return text;
    };

    const handleCopy = () => {
        if (!results) return;
        const reportText = formatReportForCopy(results);
        navigator.clipboard.writeText(reportText);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.industry.trim()) {
            setError('Industry is a required field.');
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
          **INPUTS FROM USER:**
          *   **Industry:** \`${formData.industry}\`
          *   **Geographic Region (Optional):** \`${formData.region}\`
        `;
        const fullPrompt = `${MARKET_RESEARCH_PROMPT}\n\n${userInput}`;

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
                            marketOverview: { type: Type.STRING },
                            swotAnalysis: {
                                type: Type.OBJECT,
                                properties: {
                                    strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
                                    weaknesses: { type: Type.ARRAY, items: { type: Type.STRING } },
                                    opportunities: { type: Type.ARRAY, items: { type: Type.STRING } },
                                    threats: { type: Type.ARRAY, items: { type: Type.STRING } },
                                },
                                required: ["strengths", "weaknesses", "opportunities", "threats"]
                            },
                            targetAudience: {
                                type: Type.ARRAY,
                                items: {
                                    type: Type.OBJECT,
                                    properties: {
                                        name: { type: Type.STRING },
                                        demographics: { type: Type.STRING },
                                        painPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
                                        goals: { type: Type.ARRAY, items: { type: Type.STRING } },
                                    },
                                    required: ["name", "demographics", "painPoints", "goals"]
                                }
                            },
                            contentOpportunities: {
                                type: Type.ARRAY,
                                items: {
                                    type: Type.OBJECT,
                                    properties: {
                                        topic: { type: Type.STRING },
                                        format: { type: Type.STRING },
                                        angle: { type: Type.STRING },
                                        rationale: { type: Type.STRING },
                                    },
                                     required: ["topic", "format", "angle", "rationale"]
                                }
                            }
                        },
                        required: ["marketOverview", "swotAnalysis", "targetAudience", "contentOpportunities"]
                    },
                },
            });

            const analysisResult = JSON.parse(response.text);
            setResults(analysisResult);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate report. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.industry.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Market Research Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Generate actionable industry insights for your content strategy.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="industry" className={labelClasses}>Industry {requiredSpan}</label>
                            <input type="text" id="industry" name="industry" value={formData.industry} onChange={e => setFormData(p => ({...p, industry: e.target.value}))} className={formFieldClasses} required placeholder="e.g., Sustainable Fashion, B2B SaaS" />
                        </div>
                        <div>
                            <label htmlFor="region" className={labelClasses}>Geographic Region</label>
                            <select id="region" name="region" value={formData.region} onChange={e => setFormData(p => ({...p, region: e.target.value}))} className={formFieldClasses}>
                                {regions.map(r => <option key={r} value={r}>{r}</option>)}
                            </select>
                        </div>
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                        {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Generating Report...' : 'Generate Market Research'}
                    </button>
                </form>
            </div>

            <div className="mt-12 max-w-5xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {apiKey && !isLoading && !results && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Ready to uncover market insights?</h3>
                        <p className="text-slate-500 mt-2">Enter an industry to generate your comprehensive report.</p>
                    </div>
                )}

                {results && (
                    <div className="space-y-8">
                        <div className="flex justify-between items-center">
                            <h2 className="text-3xl font-bold text-slate-800">Your Research Report</h2>
                            <button 
                                onClick={handleCopy}
                                className="bg-blue-600 text-white font-semibold py-2 px-4 rounded-md hover:bg-blue-700 transition-colors text-sm flex items-center gap-2"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                                </svg>
                                {copied ? 'Copied!' : 'Copy Full Report'}
                            </button>
                        </div>
                        <Section title="Market Overview">
                            <p className="text-slate-600 leading-relaxed">{results.marketOverview}</p>
                        </Section>

                        <Section title="SWOT Analysis">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                                <div className="bg-green-50 p-4 rounded-lg">
                                    <h4 className="font-bold text-green-800 mb-2">Strengths</h4>
                                    <ul className="list-disc list-inside text-green-700 space-y-1">
                                        {results.swotAnalysis?.strengths?.map((s, i) => <li key={i}>{s}</li>)}
                                    </ul>
                                </div>
                                <div className="bg-red-50 p-4 rounded-lg">
                                    <h4 className="font-bold text-red-800 mb-2">Weaknesses</h4>
                                    <ul className="list-disc list-inside text-red-700 space-y-1">
                                        {results.swotAnalysis?.weaknesses?.map((s, i) => <li key={i}>{s}</li>)}
                                    </ul>
                                </div>
                                 <div className="bg-blue-50 p-4 rounded-lg">
                                    <h4 className="font-bold text-blue-800 mb-2">Opportunities</h4>
                                    <ul className="list-disc list-inside text-blue-700 space-y-1">
                                        {results.swotAnalysis?.opportunities?.map((s, i) => <li key={i}>{s}</li>)}
                                    </ul>
                                </div>
                                <div className="bg-yellow-50 p-4 rounded-lg">
                                    <h4 className="font-bold text-yellow-800 mb-2">Threats</h4>
                                    <ul className="list-disc list-inside text-yellow-700 space-y-1">
                                        {results.swotAnalysis?.threats?.map((s, i) => <li key={i}>{s}</li>)}
                                    </ul>
                                </div>
                            </div>
                        </Section>
                        
                        <Section title="Target Audience Personas">
                             <div className="space-y-6">
                                {results.targetAudience?.map((persona, i) => (
                                    <div key={i} className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                                        <h4 className="text-lg font-bold text-slate-800">{persona.name}</h4>
                                        <p className="text-sm font-medium text-slate-500 mb-3">{persona.demographics}</p>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                                            <div>
                                                <h5 className="font-semibold text-slate-700 mb-1">Pain Points</h5>
                                                <ul className="list-disc list-inside text-slate-600">
                                                    {persona.painPoints?.map((p, j) => <li key={j}>{p}</li>)}
                                                </ul>
                                            </div>
                                             <div>
                                                <h5 className="font-semibold text-slate-700 mb-1">Goals</h5>
                                                <ul className="list-disc list-inside text-slate-600">
                                                    {persona.goals?.map((g, j) => <li key={j}>{g}</li>)}
                                                </ul>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </Section>

                         <Section title="Content Opportunities">
                            <div className="space-y-4">
                            {results.contentOpportunities?.map((idea, index) => (
                                <div key={index} className="bg-slate-50 p-4 rounded-lg border-l-4 border-blue-500">
                                    <h4 className="font-bold text-slate-800">{idea.topic}</h4>
                                    <p className="text-sm text-slate-600 mt-1">{idea.angle}</p>
                                    <div className="mt-2 flex items-center gap-4 text-xs">
                                        <span className="font-semibold bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                                            Format: {idea.format}
                                        </span>
                                        <p className="text-slate-500 flex-1">{idea.rationale}</p>
                                    </div>
                                </div>
                            ))}
                            </div>
                        </Section>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default MarketResearchGenerator;
