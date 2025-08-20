import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { BlogOutline, FaqSection, OutlineSection, SubHeading } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const BLOG_OUTLINE_PROMPT = `
**ROLE AND GOAL:**
You are "OutlineArchitect AI," an expert SEO Content Strategist. Your goal is to generate a comprehensive, deeply-structured, and SEO-optimized blog post outline. This outline will serve as a complete blueprint for a writer, ensuring the final article is thorough, well-organized, and positioned to rank well on search engines.

**CONTEXT:**
A great outline is the foundation of a high-performing blog post. It must have a logical flow, cover the topic in-depth, target relevant keywords, and answer user questions.

**TASK INSTRUCTIONS:**
1.  **Analyze Inputs:** Deeply analyze the user's **Topic**, **Target Audience**, **Keywords**, and desired **Tone**.
2.  **Generate SEO Meta Data:** Create an optimized 'seoTitle' (50-60 chars), 'metaDescription' (140-160 chars), and a keyword-rich 'slug'.
3.  **Craft a Compelling Introduction:**
    -   Write a 'hook' to grab the reader's attention.
    -   Write a brief introductory 'body' paragraph.
    -   Write a 'thesis' statement that previews what the article will cover.
4.  **Build a Detailed Main Body Outline:**
    -   Create 3-5 main sections, each with an H2 'heading'.
    -   For each H2 section, provide 2-4 bulleted 'keyPoints' to cover.
    -   For each H2 section, generate 1-3 'subHeadings' (H3s), each with its own 2-3 bulleted 'keyPoints'. This hierarchical structure is crucial.
5.  **Write a Strong Conclusion:**
    -   Provide a 'summary' of the article's key takeaways.
    -   Suggest a 'callToAction' to encourage engagement or the next step.
6.  **Create an FAQ Section:**
    -   Generate 3-4 relevant 'faqSection' questions and provide concise answers.

**INPUTS FROM USER:**
*   **Topic/Title:** [User's Topic]
*   **Target Audience:** [User's Audience]
*   **Keywords (optional):** [User's Keywords]
*   **Tone of Voice:** [User's Tone]

**OUTPUT FORMAT:**
You MUST provide your response as a single JSON object that strictly conforms to the specified schema.
`;

const toneOptions = ['Professional', 'Casual', 'Informative', 'Persuasive', 'Storytelling'];

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Building Your Outline...</p>
    </div>
);

const Section: React.FC<{ title: string; icon: React.ReactNode; children: React.ReactNode; onCopy?: () => void; isCopied?: boolean }> = ({ title, icon, children, onCopy, isCopied }) => (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
        <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-3">
                <span className="flex-shrink-0 bg-blue-100 text-blue-600 rounded-full p-2 w-10 h-10 flex items-center justify-center">
                    {icon}
                </span>
                <span>{title}</span>
            </h2>
            {onCopy && (
                 <button onClick={onCopy} title={`Copy ${title}`} className="text-sm font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1.5 transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                    {isCopied ? 'Copied!' : 'Copy'}
                </button>
            )}
        </div>
        <div className="prose prose-slate max-w-none prose-h3:text-slate-700 prose-h2:text-slate-800">
            {children}
        </div>
    </div>
);


// --- MAIN COMPONENT ---

interface BlogOutlineGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const BlogOutlineGenerator: React.FC<BlogOutlineGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        topic: '',
        audience: '',
        keywords: '',
        tone: 'Informative',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<BlogOutline | null>(null);
    const [copiedSection, setCopiedSection] = useState<string | null>(null);

    const handleCopy = (section: string, content: string) => {
        navigator.clipboard.writeText(content);
        setCopiedSection(section);
        setTimeout(() => setCopiedSection(null), 2000);
    };

    const formatOutlineAsMarkdown = (outline: BlogOutline): string => {
        let md = `# ${outline.metaData.seoTitle}\n\n`;
        
        md += `## Introduction\n\n`;
        md += `${outline.introduction.body}\n\n`;

        outline.mainBody.forEach(h2 => {
            md += `## ${h2.heading.replace(/^H2:\s*/, '')}\n\n`;
            h2.keyPoints.forEach(point => {
                md += `*   ${point}\n`;
            });
            md += '\n';

            h2.subHeadings.forEach(h3 => {
                md += `### ${h3.heading.replace(/^H3:\s*/, '')}\n\n`;
                h3.keyPoints.forEach(point => {
                    md += `*   ${point}\n`;
                });
                md += '\n';
            });
        });
        
        md += `## Conclusion\n\n${outline.conclusion.summary}\n\n`;

        if (outline.faqSection.length > 0) {
            md += `## Frequently Asked Questions (FAQ)\n\n`;
            outline.faqSection.forEach(faq => {
                md += `### ${faq.question}\n\n${faq.answer}\n\n`;
            });
        }
        
        return md;
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.topic.trim()) {
            setError('Topic/Title is a required field.');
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
          *   **Topic/Title:** \`${formData.topic}\`
          *   **Target Audience:** \`${formData.audience || 'General audience'}\`
          *   **Keywords (optional):** \`${formData.keywords}\`
          *   **Tone of Voice:** \`${formData.tone}\`
        `;
        const fullPrompt = `${BLOG_OUTLINE_PROMPT}\n\n${userInput}`;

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
                           metaData: { type: Type.OBJECT, properties: { seoTitle: {type: Type.STRING}, metaDescription: {type: Type.STRING}, slug: {type: Type.STRING}}},
                           introduction: { type: Type.OBJECT, properties: { hook: {type: Type.STRING}, body: {type: Type.STRING}, thesis: {type: Type.STRING}}},
                           mainBody: {
                             type: Type.ARRAY,
                             items: {
                               type: Type.OBJECT,
                               properties: {
                                 heading: {type: Type.STRING},
                                 keyPoints: {type: Type.ARRAY, items: {type: Type.STRING}},
                                 subHeadings: {
                                    type: Type.ARRAY,
                                    items: {
                                        type: Type.OBJECT,
                                        properties: {
                                            heading: {type: Type.STRING},
                                            keyPoints: {type: Type.ARRAY, items: {type: Type.STRING}},
                                        }
                                    }
                                 }
                               }
                             }
                           },
                           conclusion: { type: Type.OBJECT, properties: { summary: {type: Type.STRING}, callToAction: {type: Type.STRING}}},
                           faqSection: {
                             type: Type.ARRAY,
                             items: {
                               type: Type.OBJECT,
                               properties: {
                                 question: {type: Type.STRING},
                                 answer: {type: Type.STRING}
                               }
                             }
                           }
                        },
                    },
                },
            });

            const outlineResult = JSON.parse(response.text);
            setResults(outlineResult);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to create outline. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.topic.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Blog Outline Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Create a detailed, SEO-friendly article structure from a single topic.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-1">
                    <form onSubmit={handleSubmit} className="sticky top-24 space-y-6 bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <div>
                            <label htmlFor="topic" className={labelClasses}>Topic / Main Keyword <span className="text-red-500">*</span></label>
                            <input type="text" id="topic" name="topic" value={formData.topic} onChange={(e) => setFormData(p => ({...p, topic: e.target.value}))} className={formFieldClasses} required placeholder="e.g., The benefits of container gardening" />
                        </div>
                         <div>
                            <label htmlFor="audience" className={labelClasses}>Target Audience (Optional)</label>
                            <input type="text" id="audience" name="audience" value={formData.audience} onChange={(e) => setFormData(p => ({...p, audience: e.target.value}))} className={formFieldClasses} placeholder="e.g., beginner gardeners" />
                        </div>
                        <div>
                            <label htmlFor="keywords" className={labelClasses}>Other Keywords (Optional)</label>
                             <input type="text" id="keywords" name="keywords" value={formData.keywords} onChange={(e) => setFormData(p => ({...p, keywords: e.target.value}))} className={formFieldClasses} placeholder="e.g., small space gardening, urban farming" />
                        </div>
                        <div>
                            <label htmlFor="tone" className={labelClasses}>Tone of Voice</label>
                             <select id="tone" name="tone" value={formData.tone} onChange={(e) => setFormData(p => ({...p, tone: e.target.value}))} className={formFieldClasses}>
                                {toneOptions.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                        <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                             {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                            {isLoading ? 'Generating...' : 'Generate Outline'}
                        </button>
                    </form>
                </div>

                <div className="lg:col-span-2">
                    {isLoading && <Loader />}
                    {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                    
                    {results && (
                         <div className="space-y-6">
                            <Section 
                                title="SEO Meta Data" 
                                icon={<i className="fa-solid fa-tags"></i>}
                                onCopy={() => handleCopy('Meta Data', `Title: ${results.metaData.seoTitle}\nDescription: ${results.metaData.metaDescription}\nSlug: ${results.metaData.slug}`)}
                                isCopied={copiedSection === 'Meta Data'}
                            >
                                <p><strong>Title:</strong> {results.metaData.seoTitle}</p>
                                <p><strong>Meta Description:</strong> {results.metaData.metaDescription}</p>
                                <p><strong>Slug:</strong> /{results.metaData.slug}</p>
                            </Section>

                            <Section title="Introduction" icon={<i className="fa-solid fa-paragraph"></i>}>
                                <p><strong>Hook:</strong> {results.introduction.hook}</p>
                                <p>{results.introduction.body}</p>
                                <p><strong>Thesis:</strong> {results.introduction.thesis}</p>
                            </Section>

                             <Section 
                                title="Main Body Outline" 
                                icon={<i className="fa-solid fa-list-check"></i>}
                                onCopy={() => handleCopy('Outline', formatOutlineAsMarkdown(results))}
                                isCopied={copiedSection === 'Outline'}
                             >
                                {results.mainBody.map((section, i) => (
                                    <div key={i} className="mt-4 first:mt-0">
                                        <h2><span className="text-blue-600 font-bold">H2:</span> {section.heading}</h2>
                                        <ul>
                                            {section.keyPoints.map((point, pi) => <li key={pi}>{point}</li>)}
                                        </ul>
                                        {section.subHeadings?.map((sub, si) => (
                                            <div key={si} className="ml-4">
                                                <h3><span className="text-indigo-600 font-bold">H3:</span> {sub.heading}</h3>
                                                <ul>
                                                     {sub.keyPoints.map((point, spi) => <li key={spi}>{point}</li>)}
                                                </ul>
                                            </div>
                                        ))}
                                    </div>
                                ))}
                            </Section>
                            
                             <Section title="Conclusion" icon={<i className="fa-solid fa-flag-checkered"></i>}>
                                <p>{results.conclusion.summary}</p>
                                <p><strong>Call to Action:</strong> {results.conclusion.callToAction}</p>
                            </Section>

                            <Section title="Frequently Asked Questions (FAQ)" icon={<i className="fa-solid fa-circle-question"></i>}>
                                {results.faqSection.map((faq, i) => (
                                    <div key={i} className="mt-4 first:mt-0">
                                        <h4>{faq.question}</h4>
                                        <p>{faq.answer}</p>
                                    </div>
                                ))}
                            </Section>
                        </div>
                    )}

                    {!isLoading && !results && !error && (
                        <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200 sticky top-24">
                            <h3 className="text-xl font-medium text-slate-700">Your content blueprint awaits.</h3>
                            <p className="text-slate-500 mt-2">Fill out the form on the left to generate a complete content brief.</p>
                        </div>
                    )}
                </div>
            </div>
        </ToolPageLayout>
    );
};

export default BlogOutlineGenerator;