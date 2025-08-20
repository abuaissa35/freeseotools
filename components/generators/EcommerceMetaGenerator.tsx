import React, { useState, useMemo } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { EcommerceProductDescription } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';
import SimpleMarkdownRenderer from '../SimpleMarkdownRenderer';

const ECOMMERCE_META_PROMPT = `
**ROLE AND GOAL:**
You are an expert E-commerce Copywriter and SEO specialist. Your mission is to generate a complete set of marketing copy for a specific product, designed to drive clicks and persuade customers to purchase.

**STRICT CONSTRAINTS:**
-   **Meta Title:** MUST be between 50-60 characters.
-   **Meta Description:** MUST be between 140-160 characters.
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

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 dark:border-blue-400"></div>
        <p className="ml-4 text-slate-600 dark:text-slate-400">Generating E-commerce Content...</p>
    </div>
);

interface ResultCardProps {
    title: string;
    content: string;
    onCopy: () => void;
    isCopied: boolean;
}

const MetaContentCard: React.FC<ResultCardProps> = ({ title, content, onCopy, isCopied }) => {
    const charCount = content.length;
    
    let countColor = 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300';
    if (title === 'Meta Description') {
        if (charCount > 160 || charCount < 140) countColor = 'bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300';
        else countColor = 'bg-green-100 dark:bg-green-900/50 text-green-700 dark:text-green-300';
    } else if (title === 'Meta Title') {
         if (charCount > 60 || charCount < 50) countColor = 'bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300';
        else countColor = 'bg-green-100 dark:bg-green-900/50 text-green-700 dark:text-green-300';
    }

    return (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow duration-200">
            <div className="flex justify-between items-center mb-3">
                <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">{title}</h3>
                 <button onClick={onCopy} title={`Copy ${title}`} className="flex-shrink-0 p-2 text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
                     {isCopied ? (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                     ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                     )}
                </button>
            </div>
            <p className="text-slate-700 dark:text-slate-300">{content}</p>
             <div className="mt-3 text-right">
                 <span className={`text-xs font-bold px-2 py-1 rounded-full ${countColor}`}>
                    {charCount} chars
                </span>
            </div>
        </div>
    );
};

const ProductDescriptionCard: React.FC<ResultCardProps> = ({ title, content, onCopy, isCopied }) => {
    const wordCount = content.split(/\s+/).filter(Boolean).length;

    return (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow duration-200">
            <div className="flex justify-between items-center mb-3">
                <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">{title}</h3>
                <button onClick={onCopy} title={`Copy ${title}`} className="flex-shrink-0 p-2 text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
                    {isCopied ? (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                    ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                    )}
                </button>
            </div>
            <div className="prose prose-slate max-w-none prose-p:text-slate-700 dark:prose-p:text-slate-300 prose-headings:text-slate-800 dark:prose-headings:text-slate-100 prose-strong:text-slate-800 dark:prose-strong:text-slate-100">
                <SimpleMarkdownRenderer content={content} />
            </div>
            <div className="mt-3 text-right">
                <span className="text-xs font-bold px-2 py-1 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                    ~{wordCount} words
                </span>
            </div>
        </div>
    );
};

const Section: React.FC<{ title: string; children: React.ReactNode; onCopy?: () => void; isCopied?: boolean; }> = ({ title, children, onCopy, isCopied }) => (
    <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
        <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">{title}</h2>
            {onCopy && (
                 <button onClick={onCopy} title={`Copy ${title}`} className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 flex items-center gap-1.5 transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                    {isCopied ? 'Copied!' : 'Copy'}
                </button>
            )}
        </div>
        <div className="prose prose-slate max-w-none prose-h2:text-slate-800 dark:prose-h2:text-slate-100 prose-p:text-slate-700 dark:prose-p:text-slate-300 prose-li:text-slate-600 dark:prose-li:text-slate-300">
            {children}
        </div>
    </div>
);


const FaqAccordion: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => {
    const [isOpen, setIsOpen] = useState(false);
    return (
        <div className="border-b border-slate-200 dark:border-slate-700">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full text-left py-4 flex justify-between items-center text-slate-800 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 focus:outline-none"
            >
                <span className="font-medium">{title}</span>
                <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
            </button>
            {isOpen && <div className="pb-4 text-slate-600 dark:text-slate-400">{children}</div>}
        </div>
    );
};

// --- MAIN COMPONENT ---

interface EcommerceMetaGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const EcommerceMetaGenerator: React.FC<EcommerceMetaGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        productName: '',
        productCategory: 'Electronics',
        keyFeatures: '',
        productBenefits: '',
        brandName: '',
        targetKeywords: '',
        targetAudience: 'General',
        toneStyle: 'Professional',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<EcommerceProductDescription | null>(null);
    const [copiedContent, setCopiedContent] = useState<string | null>(null);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleCopy = (content: string, title: string) => {
        navigator.clipboard.writeText(content);
        setCopiedContent(title);
        setTimeout(() => setCopiedContent(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.productName.trim() || !formData.keyFeatures.trim() || !formData.productBenefits.trim()) {
            setError('Product Name, Key Features, and Product Benefits are required fields.');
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
          *   Product Category: \`${formData.productCategory}\`
          *   Key Features: \`${formData.keyFeatures}\`
          *   Product Benefits: \`${formData.productBenefits}\`
          *   Brand Name: \`${formData.brandName || 'Not specified'}\`
          *   Target Keywords: \`${formData.targetKeywords || 'Not specified'}\`
          *   Target Audience: \`${formData.targetAudience}\`
          *   Tone Style: \`${formData.toneStyle}\`
        `;
        const fullPrompt = `${ECOMMERCE_META_PROMPT}\n\n${userInput}`;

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

            const generatedContent = JSON.parse(response.text);
            setResults(generatedContent);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate content. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.productName.trim() || !formData.keyFeatures.trim() || !formData.productBenefits.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500";
    const labelClasses = "block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1";

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">E-commerce Meta & Product Description Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600 dark:text-slate-400">Generate a full suite of SEO and conversion-focused copy for your products in seconds.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white dark:bg-slate-800 p-6 md:p-8 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
                     <div>
                        <label htmlFor="productName" className={labelClasses}>Product Name <span className="text-red-500">*</span></label>
                        <input type="text" id="productName" name="productName" value={formData.productName} onChange={handleInputChange} className={formFieldClasses} required placeholder="e.g., Ultra-Quiet Smart Humidifier" />
                    </div>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="productCategory" className={labelClasses}>Product Category</label>
                            <select id="productCategory" name="productCategory" value={formData.productCategory} onChange={handleInputChange} className={formFieldClasses}>
                                <option>Electronics</option>
                                <option>Fashion</option>
                                <option>Home & Garden</option>
                                <option>Sports</option>
                                <option>Beauty</option>
                                <option>Books</option>
                                <option>Toys & Games</option>
                                <option>Other</option>
                            </select>
                        </div>
                         <div>
                            <label htmlFor="brandName" className={labelClasses}>Brand Name (Optional)</label>
                            <input type="text" id="brandName" name="brandName" value={formData.brandName} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., AquaPure" />
                        </div>
                    </div>
                     <div>
                        <label htmlFor="keyFeatures" className={labelClasses}>Key Features (one per line) <span className="text-red-500">*</span></label>
                        <textarea id="keyFeatures" name="keyFeatures" value={formData.keyFeatures} onChange={handleInputChange} className={formFieldClasses} required rows={3} placeholder="e.g., 4L water tank&#10;Auto-shutoff safety feature&#10;Whisper-quiet operation (<30dB)"></textarea>
                    </div>
                     <div>
                        <label htmlFor="productBenefits" className={labelClasses}>Product Benefits (one per line) <span className="text-red-500">*</span></label>
                        <textarea id="productBenefits" name="productBenefits" value={formData.productBenefits} onChange={handleInputChange} className={formFieldClasses} required rows={3} placeholder="e.g., Sleep better in comfortable humidity&#10;Relieves dry skin and allergies&#10;Saves energy with smart mode"></textarea>
                    </div>
                     <div>
                        <label htmlFor="targetKeywords" className={labelClasses}>Target Keywords (Optional)</label>
                        <input type="text" id="targetKeywords" name="targetKeywords" value={formData.targetKeywords} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., quiet humidifier for bedroom, smart humidifier" />
                    </div>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="targetAudience" className={labelClasses}>Target Audience</label>
                            <select id="targetAudience" name="targetAudience" value={formData.targetAudience} onChange={handleInputChange} className={formFieldClasses}>
                                <option>General</option>
                                <option>Men</option>
                                <option>Women</option>
                                <option>Kids</option>
                                <option>Professionals</option>
                                <option>Tech Enthusiasts</option>
                            </select>
                        </div>
                        <div>
                            <label htmlFor="toneStyle" className={labelClasses}>Tone Style</label>
                            <select id="toneStyle" name="toneStyle" value={formData.toneStyle} onChange={handleInputChange} className={formFieldClasses}>
                                <option>Professional</option>
                                <option>Fun</option>
                                <option>Luxury</option>
                                <option>Technical</option>
                                <option>Casual</option>
                            </select>
                        </div>
                    </div>

                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 dark:disabled:bg-slate-600 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                        {isLoading ? (
                            <>
                                <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>
                                Generating...
                            </>
                        ) : (
                            'Generate E-commerce Copy'
                        )}
                    </button>
                </form>
            </div>

            <div className="mt-12 max-w-4xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {results && (
                     <div className="space-y-6">
                        <MetaContentCard
                            title="Meta Title"
                            content={results.metaTitle}
                            onCopy={() => handleCopy(results.metaTitle, 'Meta Title')}
                            isCopied={copiedContent === 'Meta Title'}
                        />
                         <MetaContentCard
                            title="Meta Description"
                            content={results.metaDescription}
                            onCopy={() => handleCopy(results.metaDescription, 'Meta Description')}
                            isCopied={copiedContent === 'Meta Description'}
                        />
                         <ProductDescriptionCard
                            title="Short Product Description"
                            content={results.shortDescription}
                            onCopy={() => handleCopy(results.shortDescription, 'Short Product Description')}
                            isCopied={copiedContent === 'Short Product Description'}
                        />
                        <Section
                            title="Key Feature Bullet Points"
                            onCopy={() => handleCopy(results.bulletPoints.join('\n'), 'Bullet Points')}
                            isCopied={copiedContent === 'Bullet Points'}
                        >
                            <ul className="list-disc list-inside space-y-2">
                                {results.bulletPoints.map((point, i) => <li key={i}>{point}</li>)}
                            </ul>
                        </Section>
                         <ProductDescriptionCard
                            title="Long Product Description"
                            content={results.longDescription}
                            onCopy={() => handleCopy(results.longDescription, 'Long Product Description')}
                            isCopied={copiedContent === 'Long Product Description'}
                        />
                    </div>
                )}

                {!isLoading && !results && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 dark:bg-slate-800/50 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700">
                        <h3 className="text-xl font-medium text-slate-700 dark:text-slate-200">Ready to sell more?</h3>
                        <p className="text-slate-500 dark:text-slate-400 mt-2">Fill out your product details above to generate all the copy you need.</p>
                    </div>
                )}
            </div>
            
            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />

            <div className="mt-20 max-w-4xl mx-auto">
                 <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-4 text-center">Frequently Asked Questions</h2>
                 <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
                    <FaqAccordion title="What is the purpose of each generated content type?">
                        <ul className="list-disc list-inside space-y-2">
                            <li><strong>Meta Title:</strong> The most important element for SEO. It's the clickable headline in search results and tells Google what your page is about.</li>
                            <li><strong>Meta Description:</strong> The short text under the title in search results. It doesn't directly affect ranking, but a compelling description increases clicks.</li>
                            <li><strong>Short Product Description:</strong> A quick, punchy summary used on category pages or in "quick view" popups to give customers the main benefit at a glance.</li>
                            <li><strong>Long Product Description:</strong> The detailed copy on the product page itself. This is where you persuade the customer by detailing features and translating them into benefits.</li>
                        </ul>
                    </FaqAccordion>
                    <FaqAccordion title="Why is it important to separate features and benefits?">
                        <p>A feature is what a product *is* or *has* (e.g., "a 4L water tank"). A benefit is what the product *does* for the customer (e.g., "enjoy uninterrupted humidification all night long"). Customers buy based on benefits. This tool helps you list the features and then generates copy that focuses on the benefits, which is much more persuasive.</p>
                    </FaqAccordion>
                    <FaqAccordion title="How should I choose the Tone Style?">
                        <p>Your tone should match your brand and your target audience. A 'Luxury' tone works for high-end jewelry but would feel out of place for children's toys. A 'Fun' tone is great for a quirky gadget but not for medical equipment. Choose the tone that best reflects your brand's personality.</p>
                    </FaqAccordion>
                 </div>
            </div>
        </ToolPageLayout>
    );
};

export default EcommerceMetaGenerator;