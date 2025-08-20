
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { AboutPageContent, TeamMember, CompanyValue } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const ABOUT_PAGE_PROMPT = `
**ROLE AND GOAL:**
You are "StoryBrand AI," an expert brand strategist and SEO copywriter. Your goal is to generate a comprehensive, authentic, and SEO-optimized "About Us" page content based on the user's company details. The content should build trust, tell a compelling story, and connect with the target audience.

**CONTENT STRUCTURE & BEST PRACTICES:**
- **Meta Title:** 50-60 characters. Should include "About [Company Name]".
- **Meta Description:** 140-160 characters. Summarize the company's mission and purpose.
- **Company Story:** An engaging narrative about the company's origin, mission, and journey. It should be authentic and connect emotionally with the reader.
- **Mission/Vision Statements:** Clear, concise statements defining the company's purpose and future aspirations.
- **Core Values:** 3-5 key values that define the company culture, each with a brief description.
- **Team Bios:** Short, professional yet personable biographies for key team members.
- **Call to Action (CTA):** A concluding statement that encourages the user to take the next step (e.g., "Work with us," "Learn more about our services," "Join our community").

**TASK INSTRUCTIONS:**
1.  Analyze the user's business details to deeply understand their brand identity.
2.  Write all content in the specified **Tone of Voice**.
3.  Naturally integrate the company name, industry, and keywords throughout the content.
4.  For team bios, use the provided names and roles to craft compelling short descriptions.
5.  Generate a complete set of content for all sections as described above.

**INPUTS FROM USER:**
*   Company Name: [User's Company Name]
*   Industry: [User's Industry]
*   Location: [User's Location]
*   Founding Story/Date: [User's Story]
*   Services/Products: [User's Services]
*   Unique Selling Proposition (USP): [User's USP]
*   Target Audience: [User's Audience]
*   Team Member Info (Names/Roles): [User's Team Info]
*   Keywords: [User's Keywords]
*   Tone of Voice: [User's Tone]

**OUTPUT FORMAT:**
You MUST provide your response as a single JSON object that strictly conforms to the specified schema.
`;

const toneOptions = ['Professional', 'Casual', 'Inspirational', 'Innovative', 'Traditional', 'Friendly'];

// --- UI COMPONENTS ---
const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Generating Your About Page...</p>
    </div>
);

const Section: React.FC<{ title: string; children: React.ReactNode; onCopy?: () => void; isCopied?: boolean; }> = ({ title, children, onCopy, isCopied }) => (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
        <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold text-slate-900">{title}</h2>
            {onCopy && (
                 <button onClick={onCopy} title={`Copy ${title}`} className="text-sm font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1.5 transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                    {isCopied ? 'Copied!' : 'Copy'}
                </button>
            )}
        </div>
        <div className="prose prose-slate max-w-none prose-h3:text-slate-700 prose-h2:text-slate-800 prose-p:leading-relaxed">
            {children}
        </div>
    </div>
);

// --- MAIN COMPONENT ---
interface AboutPageGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const AboutPageGenerator: React.FC<AboutPageGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        companyName: '',
        industry: '',
        location: '',
        foundingStory: '',
        services: '',
        usp: '',
        audience: '',
        teamInfo: '',
        keywords: '',
        tone: toneOptions[0],
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<AboutPageContent | null>(null);
    const [copiedSection, setCopiedSection] = useState<string | null>(null);

    const handleCopy = (section: string, content: string) => {
        navigator.clipboard.writeText(content);
        setCopiedSection(section);
        setTimeout(() => setCopiedSection(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.companyName || !formData.industry || !formData.services || !formData.usp) {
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
*   Industry: \`${formData.industry}\`
*   Location: \`${formData.location}\`
*   Founding Story/Date: \`${formData.foundingStory}\`
*   Services/Products: \`${formData.services}\`
*   Unique Selling Proposition (USP): \`${formData.usp}\`
*   Target Audience: \`${formData.audience}\`
*   Team Member Info (Names/Roles): \`${formData.teamInfo}\`
*   Keywords: \`${formData.keywords}\`
*   Tone of Voice: \`${formData.tone}\``;
        
        const fullPrompt = `${ABOUT_PAGE_PROMPT}\n\n${userInput}`;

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
                            companyStory: { type: Type.OBJECT, properties: { heading: { type: Type.STRING }, body: { type: Type.STRING } } },
                            missionStatement: { type: Type.STRING },
                            visionStatement: { type: Type.STRING },
                            coreValues: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { value: { type: Type.STRING }, description: { type: Type.STRING } } } },
                            teamMembers: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { name: { type: Type.STRING }, role: { type: Type.STRING }, bio: { type: Type.STRING } } } },
                            callToAction: { type: Type.STRING }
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
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">About Page Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Craft a compelling company description and "About Us" page that builds trust and tells your story.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-1">
                    <form onSubmit={handleSubmit} className="sticky top-24 space-y-4 bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <div>
                            <label htmlFor="companyName" className={labelClasses}>Company Name {requiredSpan}</label>
                            <input type="text" id="companyName" name="companyName" value={formData.companyName} onChange={e => setFormData(p => ({...p, companyName: e.target.value}))} className={formFieldClasses} required placeholder="e.g., Acme Innovations" />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="industry" className={labelClasses}>Industry {requiredSpan}</label>
                                <input type="text" id="industry" name="industry" value={formData.industry} onChange={e => setFormData(p => ({...p, industry: e.target.value}))} className={formFieldClasses} required placeholder="e.g., Tech Startup" />
                            </div>
                             <div>
                                <label htmlFor="location" className={labelClasses}>Location</label>
                                <input type="text" id="location" name="location" value={formData.location} onChange={e => setFormData(p => ({...p, location: e.target.value}))} className={formFieldClasses} placeholder="e.g., San Francisco, CA" />
                            </div>
                        </div>
                        <div>
                            <label htmlFor="services" className={labelClasses}>Key Services/Products {requiredSpan}</label>
                            <textarea id="services" name="services" value={formData.services} onChange={e => setFormData(p => ({...p, services: e.target.value}))} className={formFieldClasses} required rows={2} placeholder="e.g., AI-powered analytics, custom software solutions"></textarea>
                        </div>
                        <div>
                            <label htmlFor="usp" className={labelClasses}>Unique Selling Proposition {requiredSpan}</label>
                            <textarea id="usp" name="usp" value={formData.usp} onChange={e => setFormData(p => ({...p, usp: e.target.value}))} className={formFieldClasses} required rows={3} placeholder="e.g., We help businesses automate tasks with 99% accuracy."></textarea>
                        </div>
                        <div>
                            <label htmlFor="teamInfo" className={labelClasses}>Team Members (Names/Roles)</label>
                            <textarea id="teamInfo" name="teamInfo" value={formData.teamInfo} onChange={e => setFormData(p => ({...p, teamInfo: e.target.value}))} className={formFieldClasses} rows={2} placeholder="e.g., Jane Doe - CEO, John Smith - CTO"></textarea>
                        </div>
                         <div>
                            <label htmlFor="tone" className={labelClasses}>Tone of Voice</label>
                            <select id="tone" name="tone" value={formData.tone} onChange={e => setFormData(p => ({...p, tone: e.target.value}))} className={formFieldClasses}>
                                {toneOptions.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                        <button type="submit" disabled={isLoading} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                             {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                            {isLoading ? 'Generating...' : 'Generate About Page'}
                        </button>
                    </form>
                </div>

                <div className="lg:col-span-2">
                    {isLoading && <Loader />}
                    {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                    
                    {results && (
                         <div className="space-y-6">
                            <Section title="SEO Meta Data">
                                <p><strong>Title:</strong> {results.metaTitle}</p>
                                <p><strong>Description:</strong> {results.metaDescription}</p>
                            </Section>

                            <Section title="Our Story">
                                <h3>{results.companyStory.heading}</h3>
                                <p>{results.companyStory.body}</p>
                            </Section>

                            <Section title="Mission & Vision">
                                <h3>Our Mission</h3>
                                <p className="italic border-l-4 border-blue-300 pl-4">{results.missionStatement}</p>
                                <h3 className="mt-4">Our Vision</h3>
                                <p className="italic border-l-4 border-blue-300 pl-4">{results.visionStatement}</p>
                            </Section>

                            <Section title="Our Core Values">
                                <div className="space-y-4">
                                    {results.coreValues.map((item, i) => (
                                        <div key={i}>
                                            <h3>{item.value}</h3>
                                            <p>{item.description}</p>
                                        </div>
                                    ))}
                                </div>
                            </Section>
                            
                            {results.teamMembers.length > 0 && (
                                <Section title="Meet the Team">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        {results.teamMembers.map((member, i) => (
                                            <div key={i} className="bg-slate-50 p-4 rounded-lg">
                                                <h3 className="text-lg font-bold">{member.name}</h3>
                                                <p className="text-sm font-semibold text-blue-600">{member.role}</p>
                                                <p className="text-sm mt-2">{member.bio}</p>
                                            </div>
                                        ))}
                                    </div>
                                </Section>
                            )}

                             <Section title="Call to Action">
                                 <div className="bg-blue-100 text-center p-6 rounded-lg">
                                    <h3 className="text-2xl font-bold text-blue-800">{results.callToAction}</h3>
                                 </div>
                            </Section>
                        </div>
                    )}

                    {!isLoading && !results && !error && (
                        <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200 sticky top-24">
                            <h3 className="text-xl font-medium text-slate-700">Tell your company's story.</h3>
                            <p className="text-slate-500 mt-2">Fill out the form on the left to generate your complete "About Us" page content.</p>
                        </div>
                    )}
                </div>
            </div>
             <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default AboutPageGenerator;
