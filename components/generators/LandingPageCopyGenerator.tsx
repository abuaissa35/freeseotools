
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { LandingPageContent, ValuePropositionPoint, FeaturePoint, Testimonial } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const LANDING_PAGE_PROMPT = `
**ROLE AND GOAL:**
You are "ConversionCraft AI," an expert direct response copywriter and landing page strategist. Your goal is to generate a complete set of high-converting, SEO-optimized landing page copy based on user inputs. The copy must be persuasive, clear, and laser-focused on driving a single conversion goal.

**CONTENT STRUCTURE & BEST PRACTICES:**
- **Meta Title:** 50-60 characters. Benefit-driven and includes the primary keyword.
- **Meta Description:** 140-160 characters. Expands on the title's promise and includes a CTA.
- **Hero Section (Headline, Subheadline, Body):** The most critical part. The headline must grab attention and state the main benefit. The subheadline should elaborate. The body text should quickly explain the offer and build interest.
- **Value Propositions:** 3-4 clear, concise points explaining the primary benefits of the offer, each with a brief explanation.
- **Features & Benefits:** 3-5 key features, each translated into a tangible benefit for the user.
- **Social Proof:** A section heading and 2-3 sample testimonials to build trust and credibility.
- **Call to Action (CTA):** A final, powerful section with a compelling heading and a clear, action-oriented button text.

**TASK INSTRUCTIONS:**
1.  Analyze the user's inputs to deeply understand their product, audience, and conversion goal.
2.  Write all content in the specified **Tone of Voice**.
3.  Focus relentlessly on benefits over features. Answer "What's in it for me?" for the user in every section.
4.  Generate a complete set of content for all sections as described above.

**INPUTS FROM USER:**
*   Product/Service Name: [User's Product Name]
*   Target Audience: [User's Target Audience]
*   Unique Selling Proposition (USP): [User's USP]
*   Primary Goal of the Page: [User's Goal]
*   Keywords: [User's Keywords]
*   Tone of Voice: [User's Tone]

**OUTPUT FORMAT:**
You MUST provide your response as a single JSON object that strictly conforms to the specified schema.
`;

const toneOptions = ['Professional', 'Casual', 'Urgent', 'Inspirational', 'Playful', 'Authoritative'];
const goalOptions = ['Lead Generation (e.g., eBook download)', 'Product Sale', 'Service Inquiry', 'Event Sign-up'];

// --- UI COMPONENTS ---
const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Generating Landing Page Copy...</p>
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
interface LandingPageCopyGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const LandingPageCopyGenerator: React.FC<LandingPageCopyGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        productName: '',
        audience: '',
        usp: '',
        goal: goalOptions[0],
        keywords: '',
        tone: toneOptions[0],
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<LandingPageContent | null>(null);
    const [copiedSection, setCopiedSection] = useState<string | null>(null);

    const handleCopy = (section: string, content: string) => {
        navigator.clipboard.writeText(content);
        setCopiedSection(section);
        setTimeout(() => setCopiedSection(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.productName || !formData.usp) {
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
*   Product/Service Name: \`${formData.productName}\`
*   Target Audience: \`${formData.audience}\`
*   Unique Selling Proposition (USP): \`${formData.usp}\`
*   Primary Goal of the Page: \`${formData.goal}\`
*   Keywords: \`${formData.keywords}\`
*   Tone of Voice: \`${formData.tone}\``;
        
        const fullPrompt = `${LANDING_PAGE_PROMPT}\n\n${userInput}`;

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
                            subheadline: { type: Type.STRING },
                            heroBody: { type: Type.STRING },
                            valuePropositions: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { point: { type: Type.STRING }, explanation: { type: Type.STRING } } } },
                            features: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { feature: { type: Type.STRING }, benefit: { type: Type.STRING } } } },
                            socialProof: { type: Type.OBJECT, properties: { heading: { type: Type.STRING }, testimonials: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { quote: { type: Type.STRING }, author: { type: Type.STRING } } } } } },
                            callToAction: { type: Type.OBJECT, properties: { heading: { type: Type.STRING }, buttonText: { type: Type.STRING } } }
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
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Landing Page Copy Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Generate a complete set of conversion-focused copy for your landing pages.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-1">
                    <form onSubmit={handleSubmit} className="sticky top-24 space-y-4 bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <div>
                            <label htmlFor="productName" className={labelClasses}>Product/Service Name {requiredSpan}</label>
                            <input type="text" id="productName" name="productName" value={formData.productName} onChange={e => setFormData(p => ({...p, productName: e.target.value}))} className={formFieldClasses} required placeholder="e.g., 'ProActive' CRM Software" />
                        </div>
                        <div>
                            <label htmlFor="usp" className={labelClasses}>Unique Selling Proposition {requiredSpan}</label>
                            <textarea id="usp" name="usp" value={formData.usp} onChange={e => setFormData(p => ({...p, usp: e.target.value}))} className={formFieldClasses} required rows={3} placeholder="e.g., The only CRM that automates follow-ups using AI."></textarea>
                        </div>
                        <div>
                            <label htmlFor="audience" className={labelClasses}>Target Audience</label>
                            <input type="text" id="audience" name="audience" value={formData.audience} onChange={e => setFormData(p => ({...p, audience: e.target.value}))} className={formFieldClasses} placeholder="e.g., Small sales teams" />
                        </div>
                        <div>
                            <label htmlFor="goal" className={labelClasses}>Primary Goal</label>
                            <select id="goal" name="goal" value={formData.goal} onChange={e => setFormData(p => ({...p, goal: e.target.value}))} className={formFieldClasses}>
                                {goalOptions.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                         <div>
                            <label htmlFor="tone" className={labelClasses}>Tone of Voice</label>
                            <select id="tone" name="tone" value={formData.tone} onChange={e => setFormData(p => ({...p, tone: e.target.value}))} className={formFieldClasses}>
                                {toneOptions.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                        <button type="submit" disabled={isLoading} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                             {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                            {isLoading ? 'Generating...' : 'Generate Landing Page Copy'}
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
                                onCopy={() => handleCopy('Meta Data', `Title: ${results.metaTitle}\nDescription: ${results.metaDescription}`)}
                                isCopied={copiedSection === 'Meta Data'}
                            >
                                <p><strong>Title:</strong> {results.metaTitle}</p>
                                <p><strong>Description:</strong> {results.metaDescription}</p>
                            </Section>

                            <Section
                                title="Hero Section"
                                onCopy={() => handleCopy('Hero Section', `# ${results.headline}\n\n## ${results.subheadline}\n\n${results.heroBody}`)}
                                isCopied={copiedSection === 'Hero Section'}
                            >
                                <h1>{results.headline}</h1>
                                <p className="text-xl !mt-2 text-slate-600">{results.subheadline}</p>
                                <p>{results.heroBody}</p>
                            </Section>

                            <Section
                                title="Value Propositions"
                                onCopy={() => handleCopy('Value Propositions', results.valuePropositions.map(item => `### ${item.point}\n${item.explanation}`).join('\n\n'))}
                                isCopied={copiedSection === 'Value Propositions'}
                            >
                                <div className="space-y-4">
                                    {results.valuePropositions.map((item, i) => (
                                        <div key={i}>
                                            <h3>{item.point}</h3>
                                            <p>{item.explanation}</p>
                                        </div>
                                    ))}
                                </div>
                            </Section>

                             <Section
                                title="Features & Benefits"
                                onCopy={() => handleCopy('Features & Benefits', results.features.map(item => `* **${item.feature}:** ${item.benefit}`).join('\n'))}
                                isCopied={copiedSection === 'Features & Benefits'}
                            >
                                <ul className="list-disc list-inside space-y-2">
                                    {results.features.map((item, i) => (
                                        <li key={i}><strong>{item.feature}:</strong> {item.benefit}</li>
                                    ))}
                                </ul>
                            </Section>

                            <Section
                                title="Social Proof"
                                onCopy={() => handleCopy('Social Proof', `## ${results.socialProof.heading}\n\n${results.socialProof.testimonials.map(t => `> "${t.quote}"\n> — ${t.author}`).join('\n\n')}`)}
                                isCopied={copiedSection === 'Social Proof'}
                            >
                                 <div className="bg-slate-50 text-center p-6 rounded-lg">
                                    <h3 className="text-2xl font-bold text-slate-800">{results.socialProof.heading}</h3>
                                     <div className="mt-4 space-y-4">
                                        {results.socialProof.testimonials.map((item, i) => (
                                            <blockquote key={i} className="text-slate-600 italic">
                                                "{item.quote}"
                                                <cite className="block not-italic mt-2 font-semibold text-slate-700">- {item.author}</cite>
                                            </blockquote>
                                        ))}
                                     </div>
                                 </div>
                            </Section>

                             <Section
                                title="Call to Action"
                                onCopy={() => handleCopy('CTA', `${results.callToAction.heading}\nButton: ${results.callToAction.buttonText}`)}
                                isCopied={copiedSection === 'CTA'}
                            >
                                 <div className="bg-blue-600 text-white text-center p-8 rounded-lg">
                                    <h3 className="text-3xl font-extrabold">{results.callToAction.heading}</h3>
                                    <button className="mt-4 bg-white text-blue-600 font-bold py-3 px-8 rounded-lg text-lg hover:bg-slate-100 transition-colors">
                                        {results.callToAction.buttonText}
                                    </button>
                                 </div>
                            </Section>
                        </div>
                    )}

                    {!isLoading && !results && !error && (
                        <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200 sticky top-24">
                            <h3 className="text-xl font-medium text-slate-700">Ready to convert visitors into customers?</h3>
                            <p className="text-slate-500 mt-2">Fill out the form on the left to generate your landing page copy.</p>
                        </div>
                    )}
                </div>
            </div>
             <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default LandingPageCopyGenerator;