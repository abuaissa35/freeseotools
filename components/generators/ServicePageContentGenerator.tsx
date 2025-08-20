import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import * as docx from 'docx';
import type { ServicePageContent } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const SERVICE_PAGE_PROMPT_BASE = `
**ROLE AND GOAL:**
You are an expert local business content strategist and SEO specialist. Your task is to generate professional and high-converting service page content based on the user's business details. The content must be optimized for local search and designed to drive conversions.

**CONTENT STRUCTURE & BEST PRACTICES:**
- **Meta Title:** 50-60 characters. Must include primary service and location.
- **Meta Description:** 140-160 characters. Compelling, includes keywords and a call-to-action.
- **Headline:** Engaging and includes the primary service and location.
- **Introduction:** A compelling opening that addresses the customer's pain point and introduces the business as the solution.
- **Service Process:** A simple, step-by-step explanation of how the service works to build trust and manage expectations.
- **Why Choose Us:** Bullet points highlighting the Unique Selling Proposition (USP) and key benefits.
- **Call to Action (CTA):** A strong, clear call-to-action encouraging the user to take the next step.
- **FAQ Section:** 3-4 common questions and answers related to the service.

**TASK INSTRUCTIONS:**
1.  Analyze the user's business details.
2.  Ensure all content is written in the specified tone of voice.
3.  Naturally integrate the primary service and target keywords throughout the content.
`;

const FULL_PAGE_PROMPT = `
${SERVICE_PAGE_PROMPT_BASE}
**YOUR TASK:** Generate ALL sections of the service page as described above.
**OUTPUT FORMAT:** You MUST provide your response as a single JSON object that strictly conforms to the FULL page schema.`;

const REGENERATE_SECTION_PROMPT = `
${SERVICE_PAGE_PROMPT_BASE}
**YOUR TASK:** The user wants to regenerate ONLY a specific section of the page content.
**SECTION TO REGENERATE:** {section_name}
**OUTPUT FORMAT:** You MUST provide your response as a JSON object containing ONLY the key(s) for the requested section.
`;


const toneOptions = ['Professional', 'Friendly', 'Trustworthy', 'Authoritative', 'Casual'];

// --- UI COMPONENTS ---

const Loader: React.FC<{ text?: string }> = ({ text = "Generating..." }) => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">{text}</p>
    </div>
);

const ActionButton: React.FC<{ onClick: () => void; text: string; isCopied: boolean; icon: React.ReactNode; copyIcon: React.ReactNode; }> = ({ onClick, text, isCopied, icon, copyIcon }) => (
    <button onClick={onClick} title={`Copy ${text}`} className="text-sm font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1.5 transition-colors">
        {isCopied ? copyIcon : icon}
        {isCopied ? 'Copied!' : text}
    </button>
);


const Section: React.FC<{ title: string; children: React.ReactNode; onCopy?: () => void; isCopied?: boolean; onRegenerate?: () => void; isRegenerating?: boolean; }> = ({ title, children, onCopy, isCopied, onRegenerate, isRegenerating }) => {
    const copyIcon = <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>;
    const defaultCopyIcon = <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>;
    
    return (
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-slate-900">{title}</h2>
                <div className="flex items-center gap-4">
                    {onRegenerate && (
                        <button onClick={onRegenerate} disabled={isRegenerating} className="text-sm font-semibold text-slate-500 hover:text-blue-600 flex items-center gap-1.5 transition-colors disabled:cursor-not-allowed">
                            {isRegenerating ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-slate-500"></div> : <i className="fa-solid fa-arrows-rotate"></i>}
                            {isRegenerating ? 'Generating...' : 'Regenerate'}
                        </button>
                    )}
                    {onCopy && <ActionButton onClick={onCopy} text="Copy" isCopied={isCopied || false} icon={defaultCopyIcon} copyIcon={copyIcon} />}
                </div>
            </div>
            <div className="prose prose-slate max-w-none prose-h3:text-slate-700 prose-h2:text-slate-800 prose-p:leading-relaxed">
                {children}
            </div>
        </div>
    );
};

const ExportMenu: React.FC<{ onExport: (format: 'txt' | 'docx') => void }> = ({ onExport }) => {
    const [isOpen, setIsOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    return (
        <div className="relative" ref={menuRef}>
            <button onClick={() => setIsOpen(!isOpen)} className="bg-blue-600 text-white font-semibold py-2 px-4 rounded-md hover:bg-blue-700 transition-colors text-sm flex items-center gap-2">
                <i className="fa-solid fa-download"></i>
                Export
                <i className={`fa-solid fa-chevron-down fa-xs transition-transform ${isOpen ? 'rotate-180' : ''}`}></i>
            </button>
            {isOpen && (
                <div className="absolute right-0 mt-2 w-40 bg-white rounded-md shadow-lg border border-slate-200 z-10 animate-fade-in-down">
                    <button onClick={() => { onExport('txt'); setIsOpen(false); }} className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-100 rounded-t-md">Export as .txt</button>
                    <button onClick={() => { onExport('docx'); setIsOpen(false); }} className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-100 rounded-b-md">Export as .docx</button>
                </div>
            )}
        </div>
    );
};


// --- MAIN COMPONENT ---

interface ServicePageContentGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const ServicePageContentGenerator: React.FC<ServicePageContentGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        businessName: '',
        location: '',
        primaryService: '',
        targetKeywords: '',
        usp: '',
        targetAudience: '',
        tone: toneOptions[0],
    });
    const [isLoading, setIsLoading] = useState(false);
    const [regeneratingSection, setRegeneratingSection] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<ServicePageContent | null>(null);
    const [copiedSection, setCopiedSection] = useState<string | null>(null);

    const handleCopy = (section: string, content: string) => {
        navigator.clipboard.writeText(content);
        setCopiedSection(section);
        setTimeout(() => setCopiedSection(null), 2000);
    };
    
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const callGeminiAPI = async (prompt: string, schema: any) => {
        const ai = new GoogleGenAI({ apiKey });
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: schema
            },
        });
        return JSON.parse(response.text);
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.businessName || !formData.location || !formData.primaryService || !formData.usp) {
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
*   Business Name: \`${formData.businessName}\`
*   Location (City, State): \`${formData.location}\`
*   Primary Service: \`${formData.primaryService}\`
*   Target Keywords: \`${formData.targetKeywords || 'Not provided'}\`
*   Unique Selling Proposition (USP): \`${formData.usp}\`
*   Target Audience: \`${formData.targetAudience || 'Local residents'}\`
*   Tone of Voice: \`${formData.tone}\``;
        
        const fullPrompt = `${FULL_PAGE_PROMPT}\n\n${userInput}`;
        
        try {
            const schema = {
                type: Type.OBJECT,
                properties: {
                    metaTitle: { type: Type.STRING },
                    metaDescription: { type: Type.STRING },
                    headline: { type: Type.STRING },
                    introduction: { type: Type.STRING },
                    serviceProcess: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { step: { type: Type.STRING }, description: { type: Type.STRING } } } },
                    whyChooseUs: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { point: { type: Type.STRING }, explanation: { type: Type.STRING } } } },
                    callToAction: { type: Type.STRING },
                    faqs: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { question: { type: Type.STRING }, answer: { type: Type.STRING } } } }
                }
            };
            const pageContent = await callGeminiAPI(fullPrompt, schema);
            setResults(pageContent);
        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate content. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };

    const handleRegenerate = async (section: string) => {
        setRegeneratingSection(section);
        setError(null);

        const userInput = `**INPUTS FROM USER:**
*   Business Name: \`${formData.businessName}\`
*   Location (City, State): \`${formData.location}\`
*   Primary Service: \`${formData.primaryService}\`
*   Target Keywords: \`${formData.targetKeywords || 'Not provided'}\`
*   Unique Selling Proposition (USP): \`${formData.usp}\`
*   Target Audience: \`${formData.targetAudience || 'Local residents'}\`
*   Tone of Voice: \`${formData.tone}\``;
        
        const prompt = `${REGENERATE_SECTION_PROMPT.replace('{section_name}', section)}\n\n${userInput}`;

        let schema;
        switch(section) {
            case 'meta':
                schema = { type: Type.OBJECT, properties: { metaTitle: { type: Type.STRING }, metaDescription: { type: Type.STRING } } };
                break;
            case 'headlineAndIntro':
                schema = { type: Type.OBJECT, properties: { headline: { type: Type.STRING }, introduction: { type: Type.STRING } } };
                break;
            case 'serviceProcess':
                 schema = { type: Type.OBJECT, properties: { serviceProcess: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { step: { type: Type.STRING }, description: { type: Type.STRING } } } } } };
                break;
            case 'whyChooseUs':
                schema = { type: Type.OBJECT, properties: { whyChooseUs: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { point: { type: Type.STRING }, explanation: { type: Type.STRING } } } } } };
                break;
            case 'faqs':
                 schema = { type: Type.OBJECT, properties: { faqs: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { question: { type: Type.STRING }, answer: { type: Type.STRING } } } } } };
                break;
            default:
                setError("Invalid section to regenerate.");
                setRegeneratingSection(null);
                return;
        }

        try {
            const newContent = await callGeminiAPI(prompt, schema);
            setResults(prev => ({...prev, ...newContent} as ServicePageContent));
        } catch(err) {
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to regenerate section. Details: ${errorMessage}`);
        } finally {
            setRegeneratingSection(null);
        }
    };

    const formatAsMarkdown = (data: ServicePageContent): string => {
        let md = `# ${data.headline}\n\n`;
        md += `${data.introduction}\n\n`;
        md += `## Our Simple Process\n\n`;
        data.serviceProcess.forEach((item, i) => {
            md += `### ${i + 1}. ${item.step}\n${item.description}\n\n`;
        });
        md += `## Why Choose Us?\n\n`;
        data.whyChooseUs.forEach(item => {
            md += `*   **${item.point}:** ${item.explanation}\n`;
        });
        md += `\n## ${data.callToAction}\n\n`;
        md += `## Frequently Asked Questions\n\n`;
        data.faqs.forEach(item => {
            md += `### ${item.question}\n${item.answer}\n\n`;
        });
        md += `---\n\n`;
        md += `**Meta Title:** ${data.metaTitle}\n`;
        md += `**Meta Description:** ${data.metaDescription}\n`;
        return md;
    };
    
    const handleExport = async (format: 'txt' | 'docx') => {
        if (!results) return;
        const markdown = formatAsMarkdown(results);
        const slug = results.metaTitle.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-').substring(0, 50);

        if (format === 'txt') {
            const blob = new Blob([markdown], { type: 'text/plain;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${slug}.md`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        } else if (format === 'docx') {
             const doc = new docx.Document({
                sections: [{
                    children: [
                        new docx.Paragraph({ text: results.headline, heading: docx.HeadingLevel.HEADING_1 }),
                        new docx.Paragraph({ text: results.introduction }),
                        new docx.Paragraph({ text: "Our Simple Process", heading: docx.HeadingLevel.HEADING_2 }),
                        ...results.serviceProcess.flatMap((item, i) => [
                            new docx.Paragraph({ text: `${i + 1}. ${item.step}`, heading: docx.HeadingLevel.HEADING_3 }),
                            new docx.Paragraph({ text: item.description }),
                        ]),
                         new docx.Paragraph({ text: "Why Choose Us?", heading: docx.HeadingLevel.HEADING_2 }),
                        ...results.whyChooseUs.map(item => new docx.Paragraph({ text: `${item.point}: ${item.explanation}`, bullet: { level: 0 }})),
                        new docx.Paragraph({ text: results.callToAction, heading: docx.HeadingLevel.HEADING_2, alignment: docx.AlignmentType.CENTER }),
                        new docx.Paragraph({ text: "Frequently Asked Questions", heading: docx.HeadingLevel.HEADING_2 }),
                         ...results.faqs.flatMap(item => [
                            new docx.Paragraph({ text: item.question, heading: docx.HeadingLevel.HEADING_3 }),
                            new docx.Paragraph({ text: item.answer }),
                        ]),
                    ],
                }],
            });

            const blob = await docx.Packer.toBlob(doc);
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${slug}.docx`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }
    };
    
    const isFormIncomplete = !formData.businessName || !formData.location || !formData.primaryService || !formData.usp;
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Service Page Content Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Generate a complete, high-converting webpage for your local business service.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-1">
                    <form onSubmit={handleSubmit} className="sticky top-24 space-y-4 bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <div>
                            <label htmlFor="businessName" className={labelClasses}>Business Name {requiredSpan}</label>
                            <input type="text" id="businessName" name="businessName" value={formData.businessName} onChange={handleInputChange} className={formFieldClasses} required placeholder="e.g., Apex Plumbing" />
                        </div>
                        <div>
                            <label htmlFor="location" className={labelClasses}>Location (City, State) {requiredSpan}</label>
                            <input type="text" id="location" name="location" value={formData.location} onChange={handleInputChange} className={formFieldClasses} required placeholder="e.g., Denver, CO" />
                        </div>
                        <div>
                            <label htmlFor="primaryService" className={labelClasses}>Primary Service {requiredSpan}</label>
                            <input type="text" id="primaryService" name="primaryService" value={formData.primaryService} onChange={handleInputChange} className={formFieldClasses} required placeholder="e.g., Emergency Leak Repair" />
                        </div>
                        <div>
                            <label htmlFor="usp" className={labelClasses}>Unique Selling Proposition {requiredSpan}</label>
                            <textarea id="usp" name="usp" value={formData.usp} onChange={handleInputChange} className={formFieldClasses} required rows={3} placeholder="e.g., 24/7 availability, 5-year warranty on all repairs, family-owned for 20 years"></textarea>
                        </div>
                        <div>
                            <label htmlFor="targetKeywords" className={labelClasses}>Target Keywords (Optional)</label>
                            <input type="text" id="targetKeywords" name="targetKeywords" value={formData.targetKeywords} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., plumber near me, denver leak repair" />
                        </div>
                        <div>
                            <label htmlFor="targetAudience" className={labelClasses}>Target Audience (Optional)</label>
                            <input type="text" id="targetAudience" name="targetAudience" value={formData.targetAudience} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., Homeowners" />
                        </div>
                        <div>
                            <label htmlFor="tone" className={labelClasses}>Tone of Voice</label>
                            <select id="tone" name="tone" value={formData.tone} onChange={handleInputChange} className={formFieldClasses}>
                                {toneOptions.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                        <button type="submit" disabled={isLoading} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                             {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                            {isLoading ? 'Generating...' : 'Generate Page Content'}
                        </button>
                    </form>
                </div>

                <div className="lg:col-span-2">
                    {isLoading && <Loader />}
                    {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                    
                    {results && (
                         <div className="space-y-6">
                            <div className="flex justify-between items-center">
                                <h2 className="text-2xl font-bold text-slate-800">Generated Content</h2>
                                <ExportMenu onExport={handleExport} />
                            </div>

                            <Section title="SEO Meta Data">
                                <div className="space-y-4">
                                    <div className="flex justify-between items-start gap-4">
                                        <p className="flex-grow"><strong>Title:</strong> {results.metaTitle}</p>
                                        <ActionButton 
                                            onClick={() => handleCopy('Meta Title', results.metaTitle)}
                                            isCopied={copiedSection === 'Meta Title'} text="Copy"
                                            icon={<i className="fa-solid fa-copy fa-sm"></i>} copyIcon={<i className="fa-solid fa-check fa-sm text-green-500"></i>} />
                                    </div>
                                    <div className="flex justify-between items-start gap-4">
                                        <p className="flex-grow"><strong>Description:</strong> {results.metaDescription}</p>
                                         <ActionButton 
                                            onClick={() => handleCopy('Meta Description', results.metaDescription)}
                                            isCopied={copiedSection === 'Meta Description'} text="Copy"
                                            icon={<i className="fa-solid fa-copy fa-sm"></i>} copyIcon={<i className="fa-solid fa-check fa-sm text-green-500"></i>} />
                                    </div>
                                </div>
                            </Section>

                             <Section title="Page Content" onRegenerate={() => handleRegenerate('headlineAndIntro')} isRegenerating={regeneratingSection === 'headlineAndIntro'}>
                                <h2>{results.headline}</h2>
                                <p>{results.introduction}</p>
                            </Section>

                            <Section title="Our Simple Process" onRegenerate={() => handleRegenerate('serviceProcess')} isRegenerating={regeneratingSection === 'serviceProcess'}>
                                <div className="space-y-4">
                                    {results.serviceProcess.map((item, i) => (
                                        <div key={i}>
                                            <h3>{i + 1}. {item.step}</h3>
                                            <p>{item.description}</p>
                                        </div>
                                    ))}
                                </div>
                            </Section>

                             <Section title="Why Choose Us?" onRegenerate={() => handleRegenerate('whyChooseUs')} isRegenerating={regeneratingSection === 'whyChooseUs'}>
                                <ul className="list-disc list-inside space-y-2">
                                    {results.whyChooseUs.map((item, i) => (
                                        <li key={i}><strong>{item.point}:</strong> {item.explanation}</li>
                                    ))}
                                </ul>
                            </Section>

                            <Section title="Call to Action">
                                 <div className="bg-blue-100 text-center p-6 rounded-lg">
                                    <h3 className="text-2xl font-bold text-blue-800">{results.callToAction}</h3>
                                 </div>
                            </Section>

                            <Section title="Frequently Asked Questions" onRegenerate={() => handleRegenerate('faqs')} isRegenerating={regeneratingSection === 'faqs'}>
                                {results.faqs.map((faq, i) => (
                                    <div key={i} className="mt-4 first:mt-0">
                                        <h3>{faq.question}</h3>
                                        <p>{faq.answer}</p>
                                    </div>
                                ))}
                            </Section>
                        </div>
                    )}

                    {!isLoading && !results && !error && (
                        <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200 sticky top-24">
                            <h3 className="text-xl font-medium text-slate-700">Your professional service page is just a click away.</h3>
                            <p className="text-slate-500 mt-2">Fill out the form on the left to generate your content.</p>
                        </div>
                    )}
                </div>
            </div>
             <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default ServicePageContentGenerator;