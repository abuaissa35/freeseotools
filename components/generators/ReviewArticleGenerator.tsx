
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { ReviewArticleContent } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';
import SimpleMarkdownRenderer from '../SimpleMarkdownRenderer';

const REVIEW_ARTICLE_PROMPT = `
**ROLE AND GOAL:**
You are an expert product and service reviewer, known for creating authentic, SEO-optimized, and comprehensive review articles. Your goal is to generate a complete review that helps consumers make informed purchasing decisions.

**CONTENT STRUCTURE & BEST PRACTICES:**
1.  **SEO Meta Data:**
    -   'metaTitle': 50-60 characters, must include "[Product Name] Review" and a key benefit.
    -   'metaDescription': 140-160 characters, summarizes the review's verdict and includes a hook.
2.  **Article Content:**
    -   'headline': A clear, engaging H1 headline (e.g., "[Product Name] Review: Is It Worth the Hype in [Current Year]?").
    -   'introduction': An engaging intro that introduces the product, states the purpose of the review, and gives a brief initial impression.
    -   'featureAnalysis': A detailed breakdown of 2-4 key features, explaining what each feature is and analyzing its performance or benefit.
    -   'pros': A list of 3-5 key strengths of the product/service.
    -   'cons': A list of 3-5 key weaknesses or drawbacks.
    -   'verdict': A final summary paragraph that gives a clear recommendation and a 'starRating' from 1 to 5.
    -   'faqSection': 2-3 frequently asked questions with concise answers.

**TASK INSTRUCTIONS:**
1.  Analyze the user's inputs to understand the product, its features, and the target audience.
2.  Write all content in the specified **Tone of Voice**.
3.  Structure the output to be a complete, ready-to-publish review article.

**INPUTS FROM USER:**
*   **Product/Service Name:** [User's Product Name]
*   **Category/Industry:** [User's Category]
*   **Key Features (one per line):** [User's Key Features]
*   **Pros (one per line):** [User's Pros]
*   **Cons (one per line):** [User's Cons]
*   **Overall Star Rating (1-5):** [User's desired rating]
*   **Target Audience:** [User's Audience]
*   **Tone of Voice:** [User's Tone]

**OUTPUT FORMAT:**
You MUST provide your response as a single JSON object that strictly conforms to the specified schema.
`;

const toneOptions = ['Honest & Balanced', 'Enthusiastic & Positive', 'Critical & Analytical', 'Casual & Relatable', 'Professional & Technical'];

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Generating Your Review...</p>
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

const StarRating: React.FC<{ rating: number }> = ({ rating }) => (
    <div className="flex items-center">
        {[...Array(5)].map((_, i) => (
            <svg key={i} className={`w-8 h-8 ${i < rating ? 'text-yellow-400' : 'text-slate-300'}`} fill="currentColor" viewBox="0 0 20 20">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
        ))}
    </div>
);


interface ReviewArticleGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const ReviewArticleGenerator: React.FC<ReviewArticleGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        productName: '',
        category: '',
        features: '',
        pros: '',
        cons: '',
        rating: 5,
        audience: '',
        tone: toneOptions[0],
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<ReviewArticleContent | null>(null);
    const [copied, setCopied] = useState(false);

     const formatArticleForCopy = (article: ReviewArticleContent): string => {
        let md = `# ${article.headline}\n\n`;
        md += `${article.introduction}\n\n`;

        md += `## Key Features Analysis\n`;
        article.featureAnalysis.forEach(f => {
            md += `### ${f.feature}\n${f.analysis}\n\n`;
        });

        md += `## What We Liked (Pros)\n- ${article.pros.join('\n- ')}\n\n`;
        md += `## What Could Be Better (Cons)\n- ${article.cons.join('\n- ')}\n\n`;
        
        md += `## The Verdict: ${article.verdict.starRating}/5 Stars\n\n${article.verdict.summary}\n\n`;

        md += `## Frequently Asked Questions\n`;
        article.faqSection.forEach(f => {
            md += `### ${f.question}\n${f.answer}\n\n`;
        });
        
        md += `---\n\n`;
        md += `**Meta Title:** ${article.metaTitle}\n`;
        md += `**Meta Description:** ${article.metaDescription}\n`;
        return md;
    };

    const handleCopy = () => {
        if (!results) return;
        const articleText = formatArticleForCopy(results);
        navigator.clipboard.writeText(articleText);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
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

        const userInput = `**INPUTS FROM USER:**
*   **Product/Service Name:** \`${formData.productName}\`
*   **Category/Industry:** \`${formData.category}\`
*   **Key Features (one per line):** \`${formData.features}\`
*   **Pros (one per line):** \`${formData.pros}\`
*   **Cons (one per line):** \`${formData.cons}\`
*   **Overall Star Rating (1-5):** \`${formData.rating}\`
*   **Target Audience:** \`${formData.audience || 'General consumers'}\`
*   **Tone of Voice:** \`${formData.tone}\``;
        
        const fullPrompt = `${REVIEW_ARTICLE_PROMPT}\n\n${userInput}`;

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
                            featureAnalysis: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { feature: { type: Type.STRING }, analysis: { type: Type.STRING } } } },
                            pros: { type: Type.ARRAY, items: { type: Type.STRING } },
                            cons: { type: Type.ARRAY, items: { type: Type.STRING } },
                            verdict: { type: Type.OBJECT, properties: { summary: { type: Type.STRING }, starRating: { type: Type.INTEGER } } },
                            faqSection: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { question: { type: Type.STRING }, answer: { type: Type.STRING } } } }
                        }
                    }
                }
            });

            const pageContent = JSON.parse(response.text);
            setResults(pageContent);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate review. Please try again. Details: ${errorMessage}`);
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
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Review Article Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Generate a complete, authentic-sounding review for any product or service.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-1">
                    <form onSubmit={handleSubmit} className="sticky top-24 space-y-4 bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <div>
                            <label htmlFor="productName" className={labelClasses}>Product/Service Name {requiredSpan}</label>
                            <input type="text" id="productName" name="productName" value={formData.productName} onChange={e => setFormData(p => ({...p, productName: e.target.value}))} className={formFieldClasses} required placeholder="e.g., AeroPress Coffee Maker" />
                        </div>
                        <div>
                            <label htmlFor="features" className={labelClasses}>Key Features (one per line) {requiredSpan}</label>
                            <textarea id="features" name="features" value={formData.features} onChange={e => setFormData(p => ({...p, features: e.target.value}))} className={formFieldClasses} required rows={3} placeholder="e.g., Rapid brewing process&#10;Portable and durable&#10;Makes espresso-style coffee"></textarea>
                        </div>
                         <div>
                            <label htmlFor="pros" className={labelClasses}>Pros (one per line)</label>
                            <textarea id="pros" name="pros" value={formData.pros} onChange={e => setFormData(p => ({...p, pros: e.target.value}))} className={formFieldClasses} rows={3} placeholder="e.g., Easy to clean&#10;Affordable price&#10;Versatile brewing methods"></textarea>
                        </div>
                         <div>
                            <label htmlFor="cons" className={labelClasses}>Cons (one per line)</label>
                            <textarea id="cons" name="cons" value={formData.cons} onChange={e => setFormData(p => ({...p, cons: e.target.value}))} className={formFieldClasses} rows={3} placeholder="e.g., Small serving size&#10;Requires paper filters"></textarea>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="rating" className={labelClasses}>Overall Star Rating</label>
                                <select id="rating" name="rating" value={formData.rating} onChange={e => setFormData(p => ({...p, rating: parseInt(e.target.value)}))} className={formFieldClasses}>
                                    <option value="5">5 Stars (Excellent)</option>
                                    <option value="4">4 Stars (Great)</option>
                                    <option value="3">3 Stars (Good)</option>
                                    <option value="2">2 Stars (Fair)</option>
                                    <option value="1">1 Star (Poor)</option>
                                </select>
                            </div>
                            <div>
                                <label htmlFor="tone" className={labelClasses}>Tone of Voice</label>
                                <select id="tone" name="tone" value={formData.tone} onChange={e => setFormData(p => ({...p, tone: e.target.value}))} className={formFieldClasses}>
                                    {toneOptions.map(t => <option key={t} value={t}>{t}</option>)}
                                </select>
                            </div>
                        </div>
                        <button type="submit" disabled={isLoading} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                             {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                            {isLoading ? 'Generating...' : 'Generate Review Article'}
                        </button>
                    </form>
                </div>

                <div className="lg:col-span-2">
                    {isLoading && <Loader />}
                    {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                    
                    {results && (
                         <div className="space-y-6">
                             <div className="flex justify-between items-center">
                                <h2 className="text-2xl font-bold text-slate-800">Generated Review</h2>
                                <button onClick={handleCopy} className="bg-blue-600 text-white font-semibold py-2 px-4 rounded-md hover:bg-blue-700 transition-colors text-sm flex items-center gap-2">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                                    {copied ? 'Copied!' : 'Copy Full Article'}
                                </button>
                            </div>
                            <Section title="SEO Meta Data">
                                <p><strong>Meta Title:</strong> {results.metaTitle}</p>
                                <p><strong>Meta Description:</strong> {results.metaDescription}</p>
                            </Section>

                            <Section title="Article Content">
                                <h1 className="text-3xl font-extrabold !mb-4">{results.headline}</h1>
                                <p>{results.introduction}</p>
                            </Section>
                            
                             <Section title="Key Features Analysis">
                                <div className="space-y-4">
                                    {results.featureAnalysis.map((item, i) => (
                                        <div key={i}>
                                            <h3>{item.feature}</h3>
                                            <p>{item.analysis}</p>
                                        </div>
                                    ))}
                                </div>
                            </Section>

                            <Section title="Pros & Cons">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <h3 className="text-green-600">What We Liked (Pros)</h3>
                                        <ul className="list-disc list-inside text-sm">{results.pros.map((p, i) => <li key={i}>{p}</li>)}</ul>
                                    </div>
                                     <div>
                                        <h3 className="text-red-600">What Could Be Better (Cons)</h3>
                                        <ul className="list-disc list-inside text-sm">{results.cons.map((p, i) => <li key={i}>{p}</li>)}</ul>
                                    </div>
                                </div>
                            </Section>
                            
                            <Section title="The Verdict">
                                <div className="bg-slate-50 p-6 rounded-lg text-center">
                                    <StarRating rating={results.verdict.starRating} />
                                    <p className="mt-4">{results.verdict.summary}</p>
                                </div>
                            </Section>

                            <Section title="Frequently Asked Questions">
                                {results.faqSection.map((faq, i) => (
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
                            <h3 className="text-xl font-medium text-slate-700">Ready to write a 5-star review?</h3>
                            <p className="text-slate-500 mt-2">Fill out the form on the left to generate your complete review article.</p>
                        </div>
                    )}
                </div>
            </div>
             <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default ReviewArticleGenerator;
