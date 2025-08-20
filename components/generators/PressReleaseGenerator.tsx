
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { PressReleaseContent } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';
import SimpleMarkdownRenderer from '../SimpleMarkdownRenderer';

const PRESS_RELEASE_PROMPT = `
**ROLE AND GOAL:**
You are "PressPro AI," an expert Public Relations and SEO copywriter. Your goal is to generate a complete, professional, and newsworthy press release based on a user's inputs. The output must follow the standard press release format and be optimized for both media outlets and search engines.

**CONTEXT & PRESS RELEASE STRUCTURE:**
- **FOR IMMEDIATE RELEASE:** Must appear at the top.
- **Headline:** A compelling, attention-grabbing headline summarizing the key news.
- **Dateline:** CITY, State – Month Day, Year –
- **Introduction (Lead Paragraph):** The first paragraph must concisely cover the "5 Ws" (Who, What, When, Where, Why).
- **Body:** 2-4 paragraphs that elaborate on the news, provide context, and include quotes.
- **Quote:** An impactful quote from a key person (e.g., CEO, Founder).
- **Boilerplate:** A standard "About [Company Name]" paragraph.
- **Media Contact:** A section with contact details.
- **###:** The press release must end with three hash marks (pound symbols) on a new line.

**TASK INSTRUCTIONS:**
1.  **Analyze Inputs:** Deeply understand the user's announcement details.
2.  **Generate SEO Meta Data:** Create an optimized 'metaTitle' (50-60 chars) and 'metaDescription' (140-160 chars).
3.  **Craft the Press Release:** Write all sections of the press release, strictly following the standard format described above.
4.  **Format the Body:** The 'body' of the press release must be in Markdown format.
5.  **Integrate Information:** Seamlessly weave the company name, keywords, and quote into the narrative.

**INPUTS FROM USER:**
*   Company Name: [User's Company Name]
*   Dateline (City, State): [User's Dateline]
*   Headline Subject: [User's Headline Subject]
*   Key Information (The 5 Ws): [User's Key Info]
*   Quote & Attributed Person: [User's Quote]
*   Boilerplate (About the company): [User's Boilerplate]
*   Media Contact Details: [User's Contact Info]
*   Keywords (Optional): [User's Keywords]

**OUTPUT FORMAT:**
You MUST provide your response as a single JSON object that strictly conforms to the specified schema.
`;


const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Generating Press Release...</p>
    </div>
);

const Section: React.FC<{ title: string; children: React.ReactNode; }> = ({ title, children }) => (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
        <h2 className="text-xl font-bold text-slate-900 mb-4">{title}</h2>
        <div className="prose prose-slate max-w-none prose-p:leading-relaxed">
            {children}
        </div>
    </div>
);

interface PressReleaseGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const PressReleaseGenerator: React.FC<PressReleaseGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        companyName: '',
        dateline: '',
        headlineSubject: '',
        keyInfo: '',
        quote: '',
        boilerplate: '',
        mediaContact: '',
        keywords: '',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<PressReleaseContent | null>(null);
    const [copied, setCopied] = useState(false);

    const handleCopy = () => {
        if (!results) return;
        const textToCopy = `FOR IMMEDIATE RELEASE\n\n${results.headline}\n\n${results.dateline}${results.introduction}\n\n${results.body}\n\n###\n\n**About ${formData.companyName}**\n${results.boilerplate}\n\n**Media Contact:**\n${results.mediaContact.name}\n${results.mediaContact.email}\n${results.mediaContact.phone}`;
        navigator.clipboard.writeText(textToCopy);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const requiredFields = ['companyName', 'dateline', 'headlineSubject', 'keyInfo', 'quote', 'boilerplate', 'mediaContact'];
        if (requiredFields.some(field => !formData[field as keyof typeof formData].trim())) {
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
*   Company Name: \`${formData.companyName}\`
*   Dateline (City, State): \`${formData.dateline}\`
*   Headline Subject: \`${formData.headlineSubject}\`
*   Key Information (The 5 Ws): \`${formData.keyInfo}\`
*   Quote & Attributed Person: \`${formData.quote}\`
*   Boilerplate (About the company): \`${formData.boilerplate}\`
*   Media Contact Details: \`${formData.mediaContact}\`
*   Keywords (Optional): \`${formData.keywords}\``;
        
        const fullPrompt = `${PRESS_RELEASE_PROMPT}\n\n${userInput}`;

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
                            dateline: { type: Type.STRING },
                            introduction: { type: Type.STRING },
                            body: { type: Type.STRING },
                            boilerplate: { type: Type.STRING },
                            mediaContact: { type: Type.OBJECT, properties: { name: { type: Type.STRING }, email: { type: Type.STRING }, phone: { type: Type.STRING } } }
                        }
                    }
                }
            });

            const pageContent = JSON.parse(response.text);
            setResults(pageContent);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate content. Please try again. Details: ${errorMessage}`);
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
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Press Release Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Craft a professional, newsworthy press release optimized for media and SEO.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-1">
                    <form onSubmit={handleSubmit} className="sticky top-24 space-y-4 bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <div>
                            <label htmlFor="companyName" className={labelClasses}>Company Name {requiredSpan}</label>
                            <input type="text" id="companyName" name="companyName" value={formData.companyName} onChange={e => setFormData(p => ({...p, companyName: e.target.value}))} className={formFieldClasses} required placeholder="e.g., Innovate Inc." />
                        </div>
                        <div>
                            <label htmlFor="dateline" className={labelClasses}>Dateline (City, State) {requiredSpan}</label>
                            <input type="text" id="dateline" name="dateline" value={formData.dateline} onChange={e => setFormData(p => ({...p, dateline: e.target.value}))} className={formFieldClasses} required placeholder="e.g., New York, NY" />
                        </div>
                        <div>
                            <label htmlFor="headlineSubject" className={labelClasses}>Headline Subject {requiredSpan}</label>
                            <input type="text" id="headlineSubject" name="headlineSubject" value={formData.headlineSubject} onChange={e => setFormData(p => ({...p, headlineSubject: e.target.value}))} className={formFieldClasses} required placeholder="e.g., Launches new AI-powered platform" />
                        </div>
                        <div>
                            <label htmlFor="keyInfo" className={labelClasses}>Key Information (5 W's) {requiredSpan}</label>
                            <textarea id="keyInfo" name="keyInfo" value={formData.keyInfo} onChange={e => setFormData(p => ({...p, keyInfo: e.target.value}))} className={formFieldClasses} required rows={3} placeholder="Who, what, when, where, why of the announcement."></textarea>
                        </div>
                        <div>
                            <label htmlFor="quote" className={labelClasses}>Quote & Attributed Person {requiredSpan}</label>
                            <textarea id="quote" name="quote" value={formData.quote} onChange={e => setFormData(p => ({...p, quote: e.target.value}))} className={formFieldClasses} required rows={3} placeholder='e.g., "This changes everything." - Jane Doe, CEO'></textarea>
                        </div>
                        <div>
                            <label htmlFor="boilerplate" className={labelClasses}>Boilerplate (About Company) {requiredSpan}</label>
                            <textarea id="boilerplate" name="boilerplate" value={formData.boilerplate} onChange={e => setFormData(p => ({...p, boilerplate: e.target.value}))} className={formFieldClasses} required rows={3} placeholder="e.g., Innovate Inc. is a leading provider of..."></textarea>
                        </div>
                        <div>
                            <label htmlFor="mediaContact" className={labelClasses}>Media Contact Info {requiredSpan}</label>
                            <textarea id="mediaContact" name="mediaContact" value={formData.mediaContact} onChange={e => setFormData(p => ({...p, mediaContact: e.target.value}))} className={formFieldClasses} required rows={2} placeholder="e.g., John Smith, pr@innovate.com, 555-123-4567"></textarea>
                        </div>
                        <button type="submit" disabled={isLoading} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                             {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                            {isLoading ? 'Generating...' : 'Generate Press Release'}
                        </button>
                    </form>
                </div>

                <div className="lg:col-span-2">
                    {isLoading && <Loader />}
                    {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                    
                    {results && (
                         <div className="space-y-6">
                             <div className="flex justify-between items-center">
                                <h2 className="text-2xl font-bold text-slate-800">Generated Press Release</h2>
                                <button onClick={handleCopy} className="bg-blue-600 text-white font-semibold py-2 px-4 rounded-md hover:bg-blue-700 transition-colors text-sm flex items-center gap-2">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                                    {copied ? 'Copied!' : 'Copy Full Release'}
                                </button>
                            </div>
                            <Section title="SEO Meta Data">
                                <p><strong>Title:</strong> {results.metaTitle}</p>
                                <p><strong>Description:</strong> {results.metaDescription}</p>
                            </Section>

                            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg font-serif">
                                <p className="text-center font-bold">FOR IMMEDIATE RELEASE</p>
                                <h1 className="text-2xl font-bold text-center my-4">{results.headline}</h1>
                                <p><strong>{results.dateline}</strong>{results.introduction}</p>
                                <div className="prose prose-slate max-w-none mt-4">
                                    <SimpleMarkdownRenderer content={results.body} />
                                </div>
                                <p className="text-center font-bold my-4">###</p>
                                <h2 className="text-lg font-bold">About {formData.companyName}</h2>
                                <p>{results.boilerplate}</p>
                                <h2 className="text-lg font-bold mt-4">Media Contact</h2>
                                <p>{results.mediaContact.name}<br/>{results.mediaContact.email}<br/>{results.mediaContact.phone}</p>
                            </div>
                        </div>
                    )}

                    {!isLoading && !results && !error && (
                        <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200 sticky top-24">
                            <h3 className="text-xl font-medium text-slate-700">Ready to announce your news?</h3>
                            <p className="text-slate-500 mt-2">Fill out the form on the left to generate your professional press release.</p>
                        </div>
                    )}
                </div>
            </div>
             <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default PressReleaseGenerator;
