
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { HowToGuideArticle } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';
import SimpleMarkdownRenderer from '../SimpleMarkdownRenderer';

const HOW_TO_GUIDE_PROMPT = `
**ROLE AND GOAL:**
You are an expert Content Strategist and Subject Matter Expert specializing in creating comprehensive, SEO-optimized, step-by-step instructional content. Your goal is to generate a complete "How-to" guide article based on user inputs.

**CONTENT STRUCTURE & BEST PRACTICES:**
1.  **SEO Meta Data:**
    -   'metaTitle': 50-60 characters, compelling, and includes the primary keyword.
    -   'metaDescription': 140-160 characters, summarizes the guide, and includes a hook.
2.  **Article Content:**
    -   'headline': A clear, benefit-driven H1 headline.
    -   'introduction': An engaging intro that hooks the reader, explains what they will learn, and states the final outcome.
    -   'prerequisites': A list of necessary tools, materials, or skills.
    -   'steps': A numbered list of clear, actionable steps with detailed descriptions.
    -   'troubleshooting': A section covering common problems and their solutions.
    -   'faqs': 3-4 frequently asked questions with concise answers.
    -   'conclusion': A summary of the guide and a final encouraging thought or next step.

**TASK INSTRUCTIONS:**
1.  Analyze the user's inputs to understand the topic, audience, and keywords.
2.  Write all content in the specified **Tone of Voice**.
3.  Structure the output to be a complete, ready-to-publish guide.

**INPUTS FROM USER:**
*   **Topic/Subject:** [User's Topic]
*   **Target Audience:** [User's Audience]
*   **Primary Keywords:** [User's Keywords]
*   **Tone of Voice:** [User's Tone]

**OUTPUT FORMAT:**
You MUST provide your response as a single JSON object that strictly conforms to the specified schema.
`;

const toneOptions = ['Beginner-Friendly', 'Expert/Technical', 'Casual/DIY', 'Professional', 'Inspirational'];

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Generating Your Guide...</p>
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


interface HowToGuideArticlesGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const HowToGuideArticlesGenerator: React.FC<HowToGuideArticlesGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        topic: '',
        audience: '',
        keywords: '',
        tone: toneOptions[0],
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<HowToGuideArticle | null>(null);
    const [copied, setCopied] = useState(false);

    const formatGuideForCopy = (guide: HowToGuideArticle): string => {
        let md = `# ${guide.headline}\n\n`;
        md += `${guide.introduction}\n\n`;

        md += `## Prerequisites\n`;
        guide.prerequisites.forEach(p => {
            md += `*   **[${p.type}]** ${p.item}\n`;
        });
        md += `\n`;

        md += `## Step-by-Step Instructions\n`;
        guide.steps.forEach(s => {
            md += `### Step ${s.step}: ${s.title}\n${s.description}\n\n`;
        });

        md += `## Troubleshooting Common Issues\n`;
        guide.troubleshooting.forEach(t => {
            md += `### ${t.problem}\n${t.solution}\n\n`;
        });
        
        md += `## Frequently Asked Questions\n`;
        guide.faqs.forEach(f => {
            md += `### ${f.question}\n${f.answer}\n\n`;
        });

        md += `## Conclusion\n${guide.conclusion}\n\n`;
        md += `---\n\n`;
        md += `**Meta Title:** ${guide.metaTitle}\n`;
        md += `**Meta Description:** ${guide.metaDescription}\n`;
        return md;
    };

    const handleCopy = () => {
        if (!results) return;
        const guideText = formatGuideForCopy(results);
        navigator.clipboard.writeText(guideText);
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
*   **Target Audience:** \`${formData.audience || 'General audience'}\`
*   **Primary Keywords:** \`${formData.keywords}\`
*   **Tone of Voice:** \`${formData.tone}\``;
        
        const fullPrompt = `${HOW_TO_GUIDE_PROMPT}\n\n${userInput}`;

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
                            prerequisites: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { item: { type: Type.STRING }, type: { type: Type.STRING } } } },
                            steps: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { step: { type: Type.INTEGER }, title: { type: Type.STRING }, description: { type: Type.STRING } } } },
                            troubleshooting: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { problem: { type: Type.STRING }, solution: { type: Type.STRING } } } },
                            faqs: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { question: { type: Type.STRING }, answer: { type: Type.STRING } } } },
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
            setError(`Failed to generate guide. Please try again. Details: ${errorMessage}`);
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
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">How-to Guide Articles Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Generate a complete, SEO-optimized guide with step-by-step instructions, FAQs, and more.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-1">
                    <form onSubmit={handleSubmit} className="sticky top-24 space-y-4 bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <div>
                            <label htmlFor="topic" className={labelClasses}>Topic/Subject {requiredSpan}</label>
                            <input type="text" id="topic" name="topic" value={formData.topic} onChange={e => setFormData(p => ({...p, topic: e.target.value}))} className={formFieldClasses} required placeholder="e.g., How to build a raised garden bed" />
                        </div>
                        <div>
                            <label htmlFor="audience" className={labelClasses}>Target Audience</label>
                            <input type="text" id="audience" name="audience" value={formData.audience} onChange={e => setFormData(p => ({...p, audience: e.target.value}))} className={formFieldClasses} placeholder="e.g., Beginner gardeners" />
                        </div>
                         <div>
                            <label htmlFor="keywords" className={labelClasses}>Primary Keywords (Optional)</label>
                            <input type="text" id="keywords" name="keywords" value={formData.keywords} onChange={e => setFormData(p => ({...p, keywords: e.target.value}))} className={formFieldClasses} placeholder="e.g., DIY garden bed, raised planter box" />
                        </div>
                         <div>
                            <label htmlFor="tone" className={labelClasses}>Tone of Voice</label>
                            <select id="tone" name="tone" value={formData.tone} onChange={e => setFormData(p => ({...p, tone: e.target.value}))} className={formFieldClasses}>
                                {toneOptions.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                        <button type="submit" disabled={isLoading} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                             {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                            {isLoading ? 'Generating...' : 'Generate How-to Guide'}
                        </button>
                    </form>
                </div>

                <div className="lg:col-span-2">
                    {isLoading && <Loader />}
                    {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                    
                    {results && (
                         <div className="space-y-6">
                             <div className="flex justify-between items-center">
                                <h2 className="text-2xl font-bold text-slate-800">Generated Guide</h2>
                                <button onClick={handleCopy} className="bg-blue-600 text-white font-semibold py-2 px-4 rounded-md hover:bg-blue-700 transition-colors text-sm flex items-center gap-2">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                                    {copied ? 'Copied!' : 'Copy Full Guide'}
                                </button>
                            </div>
                            <Section title="SEO Meta Data">
                                <p><strong>Meta Title:</strong> {results.metaTitle}</p>
                                <p><strong>Meta Description:</strong> {results.metaDescription}</p>
                            </Section>

                            <Section title="Introduction">
                                <h1 className="text-3xl font-extrabold !mb-4">{results.headline}</h1>
                                <p>{results.introduction}</p>
                            </Section>

                            <Section title="Prerequisites">
                                <ul className="list-none p-0 grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {results.prerequisites.map((item, i) => (
                                        <li key={i} className="flex items-start gap-3 bg-slate-50 p-3 rounded-md">
                                            <span className="font-bold text-blue-600 text-xs bg-blue-100 px-2 py-1 rounded-full mt-1">{item.type}</span>
                                            <span>{item.item}</span>
                                        </li>
                                    ))}
                                </ul>
                            </Section>

                             <Section title="Step-by-Step Instructions">
                                <div className="space-y-6">
                                    {results.steps.map((item) => (
                                        <div key={item.step} className="flex gap-4">
                                            <div className="flex-shrink-0 text-4xl font-bold text-slate-300">
                                                {item.step.toString().padStart(2, '0')}
                                            </div>
                                            <div className="border-l border-slate-200 pl-4">
                                                <h3 className="!mt-0">{item.title}</h3>
                                                <p>{item.description}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </Section>

                             <Section title="Troubleshooting Common Issues">
                                <div className="space-y-4">
                                    {results.troubleshooting.map((item, i) => (
                                        <div key={i}>
                                            <h3>{item.problem}</h3>
                                            <p>{item.solution}</p>
                                        </div>
                                    ))}
                                </div>
                            </Section>

                            <Section title="Frequently Asked Questions">
                                {results.faqs.map((faq, i) => (
                                    <div key={i} className="mt-4 first:mt-0">
                                        <h3>{faq.question}</h3>
                                        <p>{faq.answer}</p>
                                    </div>
                                ))}
                            </Section>
                            
                             <Section title="Conclusion">
                                <p>{results.conclusion}</p>
                            </Section>
                        </div>
                    )}

                    {!isLoading && !results && !error && (
                        <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200 sticky top-24">
                            <h3 className="text-xl font-medium text-slate-700">Ready to create the ultimate guide?</h3>
                            <p className="text-slate-500 mt-2">Fill out the form on the left to generate your complete how-to article.</p>
                        </div>
                    )}
                </div>
            </div>
             <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default HowToGuideArticlesGenerator;
