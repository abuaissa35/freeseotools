
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { CaseStudyContent } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const CASE_STUDY_PROMPT = `
**ROLE AND GOAL:**
You are "SuccessStory AI," an expert B2B marketer and storyteller. Your goal is to generate a complete, professional, and compelling case study that showcases a client's success. The output must follow a classic narrative structure and be optimized for readability and impact.

**CONTENT STRUCTURE & BEST PRACTICES:**
1.  **SEO Meta Data:**
    -   'metaTitle': 50-60 characters. Format: "[Client Name] Case Study: How They [Achieved Result]".
    -   'metaDescription': 140-160 characters. Summarizes the challenge, solution, and key result.
2.  **Article Content:**
    -   'executiveSummary': A brief, 2-3 sentence summary of the entire case study. Perfect for busy executives.
    -   'challenge': A detailed paragraph describing the problem the client was facing before the solution.
    -   'solution': A detailed paragraph explaining the specific strategies, services, or products implemented.
    -   'results': A section with:
        -   'body': A narrative paragraph explaining the positive outcomes.
        -   'keyMetrics': An array of 2-4 of the most impressive, quantifiable results. Each metric needs a 'value' (e.g., "200%", "50,000") and a 'label' (e.g., "Increase in Leads", "New Monthly Visitors").
    -   'clientQuote': A powerful testimonial from the client. Include the 'quote' and the 'author' (name, title, company).
    -   'conclusion': A final paragraph summarizing the success and providing a clear call-to-action for the reader.

**TASK INSTRUCTIONS:**
1.  Analyze the user's inputs to understand the success story.
2.  Weave the details into a compelling narrative following the Challenge -> Solution -> Results structure.
3.  Ensure all generated text is professional, clear, and aligns with the user's provided information.

**INPUTS FROM USER:**
*   Client Name: [User's Client Name]
*   Client's Industry: [User's Industry]
*   The Challenge: [User's Challenge]
*   The Solution Provided: [User's Solution]
*   Quantifiable Results: [User's Results]
*   Client Quote & Author: [User's Quote]
*   Primary Goal / Call-to-Action: [User's Goal]

**OUTPUT FORMAT:**
You MUST provide your response as a single JSON object that strictly conforms to the specified schema.
`;

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Generating Your Case Study...</p>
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


interface CaseStudyGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const CaseStudyGenerator: React.FC<CaseStudyGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        clientName: '',
        industry: '',
        challenge: '',
        solution: '',
        results: '',
        quote: '',
        goal: '',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<CaseStudyContent | null>(null);
    const [copied, setCopied] = useState(false);

    const formatCaseStudyForCopy = (caseStudy: CaseStudyContent): string => {
        let md = `# Case Study: ${formData.clientName}\n\n`;
        md += `**Meta Title:** ${caseStudy.metaTitle}\n`;
        md += `**Meta Description:** ${caseStudy.metaDescription}\n\n---\n\n`;
        md += `## Executive Summary\n${caseStudy.executiveSummary}\n\n`;
        md += `## The Challenge\n${caseStudy.challenge}\n\n`;
        md += `## The Solution\n${caseStudy.solution}\n\n`;
        md += `## The Results\n${caseStudy.results.body}\n\n`;
        caseStudy.results.keyMetrics.forEach(metric => {
            md += `*   **${metric.value}** - ${metric.label}\n`;
        });
        md += `\n> "${caseStudy.clientQuote.quote}"\n> — ${caseStudy.clientQuote.author}\n\n`;
        md += `## Conclusion\n${caseStudy.conclusion}\n\n`;
        return md;
    };

    const handleCopy = () => {
        if (!results) return;
        const caseStudyText = formatCaseStudyForCopy(results);
        navigator.clipboard.writeText(caseStudyText);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.clientName || !formData.challenge || !formData.solution || !formData.results) {
            setError('Please fill out all required fields.');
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
*   Client Name: \`${formData.clientName}\`
*   Client's Industry: \`${formData.industry}\`
*   The Challenge: \`${formData.challenge}\`
*   The Solution Provided: \`${formData.solution}\`
*   Quantifiable Results: \`${formData.results}\`
*   Client Quote & Author: \`${formData.quote}\`
*   Primary Goal / Call-to-Action: \`${formData.goal}\``;
        
        const fullPrompt = `${CASE_STUDY_PROMPT}\n\n${userInput}`;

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
                            executiveSummary: { type: Type.STRING },
                            challenge: { type: Type.STRING },
                            solution: { type: Type.STRING },
                            results: { type: Type.OBJECT, properties: { body: { type: Type.STRING }, keyMetrics: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { value: { type: Type.STRING }, label: { type: Type.STRING } } } } } },
                            clientQuote: { type: Type.OBJECT, properties: { quote: { type: Type.STRING }, author: { type: Type.STRING } } },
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
            setError(`Failed to generate case study. Please try again. Details: ${errorMessage}`);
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
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Case Study Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Transform your client success stories into compelling, professional case studies.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-1">
                    <form onSubmit={handleSubmit} className="sticky top-24 space-y-4 bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                         <div>
                            <label htmlFor="clientName" className={labelClasses}>Client Name {requiredSpan}</label>
                            <input type="text" id="clientName" name="clientName" value={formData.clientName} onChange={e => setFormData(p => ({...p, clientName: e.target.value}))} className={formFieldClasses} required placeholder="e.g., Global Tech Inc." />
                        </div>
                        <div>
                            <label htmlFor="industry" className={labelClasses}>Client's Industry</label>
                            <input type="text" id="industry" name="industry" value={formData.industry} onChange={e => setFormData(p => ({...p, industry: e.target.value}))} className={formFieldClasses} placeholder="e.g., B2B SaaS" />
                        </div>
                        <div>
                            <label htmlFor="challenge" className={labelClasses}>The Challenge {requiredSpan}</label>
                            <textarea id="challenge" name="challenge" value={formData.challenge} onChange={e => setFormData(p => ({...p, challenge: e.target.value}))} className={formFieldClasses} required rows={3} placeholder="e.g., Needed to increase organic leads by 50% in Q3."></textarea>
                        </div>
                         <div>
                            <label htmlFor="solution" className={labelClasses}>The Solution Provided {requiredSpan}</label>
                            <textarea id="solution" name="solution" value={formData.solution} onChange={e => setFormData(p => ({...p, solution: e.target.value}))} className={formFieldClasses} required rows={3} placeholder="e.g., We implemented a comprehensive SEO and content marketing strategy."></textarea>
                        </div>
                        <div>
                            <label htmlFor="results" className={labelClasses}>Quantifiable Results (one per line) {requiredSpan}</label>
                            <textarea id="results" name="results" value={formData.results} onChange={e => setFormData(p => ({...p, results: e.target.value}))} className={formFieldClasses} required rows={3} placeholder="e.g., 200% increase in organic leads&#10;50,000 new monthly visitors"></textarea>
                        </div>
                         <div>
                            <label htmlFor="quote" className={labelClasses}>Client Quote & Author</label>
                            <textarea id="quote" name="quote" value={formData.quote} onChange={e => setFormData(p => ({...p, quote: e.target.value}))} className={formFieldClasses} rows={3} placeholder='e.g., "The results were incredible." - John Doe, CEO of Global Tech'></textarea>
                        </div>
                        <div>
                            <label htmlFor="goal" className={labelClasses}>Primary Goal / CTA</label>
                            <input type="text" id="goal" name="goal" value={formData.goal} onChange={e => setFormData(p => ({...p, goal: e.target.value}))} className={formFieldClasses} placeholder="e.g., Schedule a Demo, Get a Free Consultation" />
                        </div>
                        <button type="submit" disabled={isLoading} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                             {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                            {isLoading ? 'Generating...' : 'Generate Case Study'}
                        </button>
                    </form>
                </div>

                <div className="lg:col-span-2">
                    {isLoading && <Loader />}
                    {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                    
                    {results && (
                         <div className="space-y-6">
                             <div className="flex justify-between items-center">
                                <h2 className="text-2xl font-bold text-slate-800">Generated Case Study</h2>
                                <button onClick={handleCopy} className="bg-blue-600 text-white font-semibold py-2 px-4 rounded-md hover:bg-blue-700 transition-colors text-sm flex items-center gap-2">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                                    {copied ? 'Copied!' : 'Copy Full Case Study'}
                                </button>
                            </div>
                            <Section title="SEO Meta Data">
                                <p><strong>Meta Title:</strong> {results.metaTitle}</p>
                                <p><strong>Meta Description:</strong> {results.metaDescription}</p>
                            </Section>

                            <Section title="Executive Summary">
                                <p className="italic">{results.executiveSummary}</p>
                            </Section>

                             <Section title="The Challenge">
                                <p>{results.challenge}</p>
                            </Section>

                             <Section title="The Solution">
                                <p>{results.solution}</p>
                            </Section>

                            <Section title="The Results">
                                <p>{results.results.body}</p>
                                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 not-prose">
                                    {results.results.keyMetrics.map((metric, i) => (
                                        <div key={i} className="bg-blue-50 p-4 rounded-lg text-center">
                                            <p className="text-3xl font-bold text-blue-600">{metric.value}</p>
                                            <p className="text-sm font-semibold text-blue-800">{metric.label}</p>
                                        </div>
                                    ))}
                                </div>
                            </Section>
                            
                            {results.clientQuote.quote && (
                                <Section title="Client Testimonial">
                                    <blockquote className="bg-slate-50 p-4 rounded-lg border-l-4 border-slate-300 not-prose">
                                        <p className="text-slate-600 italic">"{results.clientQuote.quote}"</p>
                                        <cite className="block not-italic mt-2 font-semibold text-slate-700">- {results.clientQuote.author}</cite>
                                    </blockquote>
                                </Section>
                            )}

                             <Section title="Conclusion & Next Steps">
                                <p>{results.conclusion}</p>
                            </Section>
                        </div>
                    )}

                    {!isLoading && !results && !error && (
                        <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200 sticky top-24">
                            <h3 className="text-xl font-medium text-slate-700">Ready to showcase your success?</h3>
                            <p className="text-slate-500 mt-2">Fill out the form on the left to generate your complete case study.</p>
                        </div>
                    )}
                </div>
            </div>
             <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default CaseStudyGenerator;
