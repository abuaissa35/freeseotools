import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { EcommerceProductDescription } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';
import SimpleMarkdownRenderer from '../SimpleMarkdownRenderer';

const ECOMMERCE_PRODUCT_DESCRIPTION_PROMPT = `
**ROLE AND GOAL:**
You are an expert E-commerce Copywriter and SEO specialist. Your mission is to generate a complete set of marketing copy for a specific product, designed to drive clicks and persuade customers to purchase.

**STRICT CONSTRAINTS:**
-   **Meta Title:** MUST be between 50-60 characters. It should be compelling and include the primary keyword and brand name if possible.
-   **Meta Description:** MUST be between 140-160 characters. It must be engaging and include a call-to-action.
-   **Short Description:** A concise, benefit-focused summary (50-100 words).
-   **Bullet Points:** 3-5 key features translated into compelling benefits.
-   **Long Description:** A detailed, persuasive description (200-400 words) for the product page. Use Markdown for formatting (## for H2s, * for lists, **bold**). It should have an engaging opening, detail the benefits, and have a strong closing.

**TASK INSTRUCTIONS:**
1.  **Analyze Inputs:** Deeply understand the user's product, features, benefits, audience, and keywords.
2.  **Adopt Tone:** Write all copy in the specified **Tone of Voice**.
3.  **Translate Features to Benefits:** Don't just list features; explain how they benefit the user.
4.  **Generate All 5 Content Pieces:** Create the 'metaTitle', 'metaDescription', 'shortDescription', 'longDescription', and 'bulletPoints'.

**INPUTS FROM USER:**
*   Product Name: [User's Product Name]
*   Product Category: [User's Product Category]
*   Key Features: [User's Key Features]
*   Target Audience: [User's Target Audience]
*   Target Keywords: [User's Target Keywords]
*   Tone of Voice: [User's Tone Style]

**OUTPUT FORMAT:**
You MUST provide your response as a single JSON object that strictly conforms to the specified schema, including 'metaTitle', 'metaDescription', 'shortDescription', 'longDescription', and 'bulletPoints'.
`;

const categories = ['Electronics', 'Fashion & Apparel', 'Home & Garden', 'Health & Beauty', 'Sports & Outdoors', 'Toys & Games', 'Books & Media'];
const tones = ['Professional', 'Casual', 'Luxury', 'Playful', 'Technical', 'Persuasive'];

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Generating Descriptions...</p>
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
        <div className="prose prose-slate max-w-none prose-h2:text-slate-800 prose-p:text-slate-700 prose-li:text-slate-600">
            {children}
        </div>
    </div>
);

const SeoPreviewCard: React.FC<{ title: string; description: string; domain: string }> = ({ title, description, domain }) => (
    <div className="font-sans">
        <div>
             <span className="text-sm text-[#202124]">{`https://${domain.replace(/https?:\/\//, '').split('/')[0] || 'yourstore.com'}/products/...`}</span>
        </div>
        <h3 className="text-xl text-[#1a0dab] hover:underline cursor-pointer pt-1 truncate">{title}</h3>
        <p className="text-sm text-[#4d5156] pt-1 line-clamp-2">{description}</p>
    </div>
);


interface EcommerceProductDescriptionGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const EcommerceProductDescriptionGenerator: React.FC<EcommerceProductDescriptionGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        productName: '',
        category: categories[0],
        features: '',
        audience: '',
        keywords: '',
        tone: tones[0],
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<EcommerceProductDescription | null>(null);
    const [copiedSection, setCopiedSection] = useState<string | null>(null);

    const handleCopy = (section: string, content: string) => {
        navigator.clipboard.writeText(content);
        setCopiedSection(section);
        setTimeout(() => setCopiedSection(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.productName.trim() || !formData.features.trim()) {
            setError('Product Name and Key Features are required.');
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
*   Product Name: \`${formData.productName}\`
*   Product Category: \`${formData.category}\`
*   Key Features: \`${formData.features}\`
*   Target Audience: \`${formData.audience || 'General consumers'}\`
*   Target Keywords: \`${formData.keywords}\`
*   Tone of Voice: \`${formData.tone}\`
`;
        const fullPrompt = `${ECOMMERCE_PRODUCT_DESCRIPTION_PROMPT}\n\n${userInput}`;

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
                            shortDescription: { type: Type.STRING },
                            longDescription: { type: Type.STRING },
                            bulletPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
                        },
                        required: ["metaTitle", "metaDescription", "shortDescription", "longDescription", "bulletPoints"]
                    },
                },
            });

            const descriptionResult = JSON.parse(response.text);
            setResults(descriptionResult);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate descriptions. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };

    const isFormIncomplete = !formData.productName.trim() || !formData.features.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">E-commerce Product Description Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Create a full suite of SEO and conversion-focused copy for your products.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-1">
                    <form onSubmit={handleSubmit} className="sticky top-24 space-y-4 bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <div>
                            <label htmlFor="productName" className={labelClasses}>Product Name {requiredSpan}</label>
                            <input type="text" id="productName" name="productName" value={formData.productName} onChange={e => setFormData(p => ({...p, productName: e.target.value}))} className={formFieldClasses} required placeholder="e.g., Wireless Noise-Cancelling Headphones" />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                             <div>
                                <label htmlFor="category" className={labelClasses}>Category</label>
                                <select id="category" name="category" value={formData.category} onChange={e => setFormData(p => ({...p, category: e.target.value}))} className={formFieldClasses}>
                                    {categories.map(c => <option key={c} value={c}>{c}</option>)}
                                </select>
                            </div>
                            <div>
                                <label htmlFor="tone" className={labelClasses}>Tone of Voice</label>
                                <select id="tone" name="tone" value={formData.tone} onChange={e => setFormData(p => ({...p, tone: e.target.value}))} className={formFieldClasses}>
                                    {tones.map(t => <option key={t} value={t}>{t}</option>)}
                                </select>
                            </div>
                        </div>
                        <div>
                            <label htmlFor="features" className={labelClasses}>Key Features (one per line) {requiredSpan}</label>
                            <textarea id="features" name="features" value={formData.features} onChange={e => setFormData(p => ({...p, features: e.target.value}))} className={formFieldClasses} required rows={4} placeholder="e.g., 40-hour battery life&#10;Bluetooth 5.2 connectivity&#10;Multi-device pairing"></textarea>
                        </div>
                        <div>
                            <label htmlFor="keywords" className={labelClasses}>Target Keywords (Optional)</label>
                            <input type="text" id="keywords" name="keywords" value={formData.keywords} onChange={e => setFormData(p => ({...p, keywords: e.target.value}))} className={formFieldClasses} placeholder="e.g., best headphones for travel, ANC headset" />
                        </div>
                         <div>
                            <label htmlFor="audience" className={labelClasses}>Target Audience (Optional)</label>
                            <input type="text" id="audience" name="audience" value={formData.audience} onChange={e => setFormData(p => ({...p, audience: e.target.value}))} className={formFieldClasses} placeholder="e.g., Frequent travelers, remote workers" />
                        </div>
                        <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                             {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                            {isLoading ? 'Generating...' : 'Generate Descriptions'}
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
                                onCopy={() => handleCopy('Meta', `Title: ${results.metaTitle}\nDescription: ${results.metaDescription}`)}
                                isCopied={copiedSection === 'Meta'}
                            >
                                <SeoPreviewCard 
                                    title={results.metaTitle}
                                    description={results.metaDescription}
                                    domain={formData.productName}
                                />
                            </Section>
                             <Section
                                title="Short Description"
                                onCopy={() => handleCopy('Short Description', results.shortDescription)}
                                isCopied={copiedSection === 'Short Description'}
                            >
                                <p>{results.shortDescription}</p>
                            </Section>
                            <Section
                                title="Key Feature Bullet Points"
                                onCopy={() => handleCopy('Bullets', results.bulletPoints.join('\n'))}
                                isCopied={copiedSection === 'Bullets'}
                            >
                                <ul className="list-disc list-inside space-y-2">
                                    {results.bulletPoints.map((point, i) => <li key={i}>{point}</li>)}
                                </ul>
                            </Section>
                             <Section
                                title="Long Description"
                                onCopy={() => handleCopy('Long Description', results.longDescription)}
                                isCopied={copiedSection === 'Long Description'}
                            >
                                <SimpleMarkdownRenderer content={results.longDescription} />
                            </Section>
                        </div>
                    )}

                    {!isLoading && !results && !error && (
                        <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200 sticky top-24">
                            <h3 className="text-xl font-medium text-slate-700">Ready to sell more?</h3>
                            <p className="text-slate-500 mt-2">Fill out your product details above to generate all the copy you need.</p>
                        </div>
                    )}
                </div>
            </div>
             <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default EcommerceProductDescriptionGenerator;