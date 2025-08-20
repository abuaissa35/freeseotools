
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { ComparisonArticleContent } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';
import SimpleMarkdownRenderer from '../SimpleMarkdownRenderer';

const COMPARISON_ARTICLE_PROMPT = `
**ROLE AND GOAL:**
You are an expert "A vs B" Comparison Article Generator. Your goal is to create comprehensive, unbiased, and SEO-optimized comparison articles that help users make informed decisions between two options.

**CONTENT STRUCTURE & BEST PRACTICES:**
1.  **SEO Meta Data:**
    -   'metaTitle': 50-60 characters. Format: "[Item A] vs [Item B]: Which is Better for [Use Case]?".
    -   'metaDescription': 140-160 characters. Summarizes the comparison and the verdict.
2.  **Article Content:**
    -   'headline': A clear, compelling H1 headline for the article.
    -   'introduction': An engaging intro that sets up the comparison, introduces both items, and states what the article will cover.
    -   'executiveSummary': A quick summary section with the main verdict for readers in a hurry. Include the names of both items and a clear 'verdict'.
    -   'featureComparison': A detailed, feature-by-feature comparison table. This is the core of the article.
    -   'prosCons': An object containing four arrays: 'itemAPros', 'itemACons', 'itemBPros', 'itemBCons'.
    -   'useCases': 2-3 specific user profiles, recommending the best option for each with reasoning.
    -   'conclusion': A final summary that reiterates the main points and gives a final recommendation.

**TASK INSTRUCTIONS:**
1.  Analyze the user's inputs for both items and the comparison points.
2.  Write all content in a neutral, informative, and helpful tone.
3.  Structure the output to be a complete, ready-to-publish comparison article.

**INPUTS FROM USER:**
*   **Item A Name & Description:** [User's Item A]
*   **Item B Name & Description:** [User's Item B]
*   **Key Comparison Points:** [User's comparison criteria]
*   **Target Audience:** [User's Audience]

**OUTPUT FORMAT:**
You MUST provide your response as a single JSON object that strictly conforms to the specified schema. For 'recommendation' in 'useCases', you must only use one of the three strings: 'Item A', 'Item B', or 'Either'.
`;

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Generating Comparison Article...</p>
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

interface ComparisonArticleGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const ComparisonArticleGenerator: React.FC<ComparisonArticleGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        itemAName: '',
        itemADescription: '',
        itemBName: '',
        itemBDescription: '',
        comparisonPoints: '',
        audience: '',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<ComparisonArticleContent | null>(null);
    const [copied, setCopied] = useState(false);

    const formatArticleForCopy = (article: ComparisonArticleContent): string => {
        let md = `# ${article.headline}\n\n`;
        md += `${article.introduction}\n\n`;
        md += `## TL;DR: The Verdict\n\n${article.executiveSummary.verdict}\n\n`;
        
        md += `## Feature Comparison: ${article.executiveSummary.itemAName} vs. ${article.executiveSummary.itemBName}\n\n`;
        md += `| Feature | ${article.executiveSummary.itemAName} | ${article.executiveSummary.itemBName} |\n`;
        md += `|---|---|---|\n`;
        article.featureComparison.forEach(item => {
            md += `| **${item.feature}** | ${item.itemA} | ${item.itemB} |\n`;
        });
        md += `\n`;

        md += `## Pros and Cons\n\n`;
        md += `### Pros of ${article.executiveSummary.itemAName}\n- ${article.prosCons.itemAPros.join('\n- ')}\n\n`;
        md += `### Cons of ${article.executiveSummary.itemAName}\n- ${article.prosCons.itemACons.join('\n- ')}\n\n`;
        md += `### Pros of ${article.executiveSummary.itemBName}\n- ${article.prosCons.itemBPros.join('\n- ')}\n\n`;
        md += `### Cons of ${article.executiveSummary.itemBName}\n- ${article.prosCons.itemBCons.join('\n- ')}\n\n`;
        
        md += `## Who Should Choose Which?\n\n`;
        article.useCases.forEach(uc => {
            md += `### For the ${uc.userProfile}...\n\n**Recommendation:** ${uc.recommendation}\n\n*Reasoning:* ${uc.reasoning}\n\n`;
        });

        md += `## Conclusion\n\n${article.conclusion}\n\n`;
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
        if (!formData.itemAName || !formData.itemBName || !formData.comparisonPoints) {
            setError('Item names and comparison points are required.');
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
*   **Item A Name & Description:** "${formData.itemAName}" - ${formData.itemADescription}
*   **Item B Name & Description:** "${formData.itemBName}" - ${formData.itemBDescription}
*   **Key Comparison Points:** ${formData.comparisonPoints}
*   **Target Audience:** ${formData.audience || 'General audience'}`;
        
        const fullPrompt = `${COMPARISON_ARTICLE_PROMPT}\n\n${userInput}`;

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
                            executiveSummary: { type: Type.OBJECT, properties: { itemAName: { type: Type.STRING }, itemBName: { type: Type.STRING }, verdict: { type: Type.STRING } } },
                            featureComparison: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { feature: { type: Type.STRING }, itemA: { type: Type.STRING }, itemB: { type: Type.STRING } } } },
                            prosCons: { type: Type.OBJECT, properties: { itemAPros: { type: Type.ARRAY, items: {type: Type.STRING} }, itemACons: { type: Type.ARRAY, items: {type: Type.STRING} }, itemBPros: { type: Type.ARRAY, items: {type: Type.STRING} }, itemBCons: { type: Type.ARRAY, items: {type: Type.STRING} } } },
                            useCases: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { userProfile: { type: Type.STRING }, recommendation: { type: Type.STRING, enum: ['Item A', 'Item B', 'Either'] }, reasoning: { type: Type.STRING } } } },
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
            setError(`Failed to generate article. Please try again. Details: ${errorMessage}`);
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
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">"A vs B" Comparison Article Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Create in-depth comparison articles that help readers make informed decisions.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-1">
                    <form onSubmit={handleSubmit} className="sticky top-24 space-y-4 bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <div className="p-4 bg-blue-50 rounded-lg">
                            <label htmlFor="itemAName" className={labelClasses}>Item A Name {requiredSpan}</label>
                            <input type="text" id="itemAName" name="itemAName" value={formData.itemAName} onChange={e => setFormData(p => ({...p, itemAName: e.target.value}))} className={formFieldClasses} required placeholder="e.g., iPhone 15 Pro" />
                            <label htmlFor="itemADescription" className="block text-sm font-medium text-slate-700 mb-1 mt-2">Description</label>
                            <textarea id="itemADescription" name="itemADescription" value={formData.itemADescription} onChange={e => setFormData(p => ({...p, itemADescription: e.target.value}))} className={formFieldClasses} rows={2} placeholder="e.g., Apple's latest flagship phone"></textarea>
                        </div>
                         <div className="p-4 bg-indigo-50 rounded-lg">
                            <label htmlFor="itemBName" className={labelClasses}>Item B Name {requiredSpan}</label>
                            <input type="text" id="itemBName" name="itemBName" value={formData.itemBName} onChange={e => setFormData(p => ({...p, itemBName: e.target.value}))} className={formFieldClasses} required placeholder="e.g., Samsung Galaxy S24 Ultra" />
                            <label htmlFor="itemBDescription" className="block text-sm font-medium text-slate-700 mb-1 mt-2">Description</label>
                            <textarea id="itemBDescription" name="itemBDescription" value={formData.itemBDescription} onChange={e => setFormData(p => ({...p, itemBDescription: e.target.value}))} className={formFieldClasses} rows={2} placeholder="e.g., Samsung's premium Android phone"></textarea>
                        </div>
                        <div>
                            <label htmlFor="comparisonPoints" className={labelClasses}>Key Comparison Points (one per line) {requiredSpan}</label>
                            <textarea id="comparisonPoints" name="comparisonPoints" value={formData.comparisonPoints} onChange={e => setFormData(p => ({...p, comparisonPoints: e.target.value}))} className={formFieldClasses} required rows={4} placeholder="e.g., Camera quality&#10;Battery life&#10;Price&#10;Performance"></textarea>
                        </div>
                        <div>
                            <label htmlFor="audience" className={labelClasses}>Target Audience</label>
                            <input type="text" id="audience" name="audience" value={formData.audience} onChange={e => setFormData(p => ({...p, audience: e.target.value}))} className={formFieldClasses} placeholder="e.g., Photographers, business users" />
                        </div>
                        <button type="submit" disabled={isLoading} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                             {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                            {isLoading ? 'Generating...' : 'Generate Comparison'}
                        </button>
                    </form>
                </div>

                <div className="lg:col-span-2">
                    {isLoading && <Loader />}
                    {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                    
                    {results && (
                         <div className="space-y-6">
                             <div className="flex justify-between items-center">
                                <h2 className="text-2xl font-bold text-slate-800">Generated Comparison</h2>
                                <button onClick={handleCopy} className="bg-blue-600 text-white font-semibold py-2 px-4 rounded-md hover:bg-blue-700 transition-colors text-sm flex items-center gap-2">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                                    {copied ? 'Copied!' : 'Copy Full Article'}
                                </button>
                            </div>
                            <Section title="SEO Meta Data">
                                <p><strong>Meta Title:</strong> {results.metaTitle}</p>
                                <p><strong>Meta Description:</strong> {results.metaDescription}</p>
                            </Section>

                            <Section title={results.headline}>
                                <SimpleMarkdownRenderer content={results.introduction} />
                            </Section>

                            <Section title="Executive Summary: The Verdict">
                                <p className="italic bg-slate-50 p-4 rounded-md">{results.executiveSummary.verdict}</p>
                            </Section>

                             <Section title="Feature-by-Feature Comparison">
                                <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="bg-slate-100">
                                            <th className="p-2 text-left">Feature</th>
                                            <th className="p-2 text-left">{results.executiveSummary.itemAName}</th>
                                            <th className="p-2 text-left">{results.executiveSummary.itemBName}</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                    {results.featureComparison.map((item, i) => (
                                        <tr key={i} className="border-b">
                                            <td className="p-2 font-semibold">{item.feature}</td>
                                            <td className="p-2">{item.itemA}</td>
                                            <td className="p-2">{item.itemB}</td>
                                        </tr>
                                    ))}
                                    </tbody>
                                </table>
                                </div>
                            </Section>

                            <Section title="Pros and Cons">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <h3 className="font-bold">{results.executiveSummary.itemAName}</h3>
                                        <h4 className="font-semibold text-green-700 mt-2">Pros</h4>
                                        <ul className="list-disc list-inside text-sm">{results.prosCons.itemAPros.map((p, i) => <li key={i}>{p}</li>)}</ul>
                                        <h4 className="font-semibold text-red-700 mt-2">Cons</h4>
                                        <ul className="list-disc list-inside text-sm">{results.prosCons.itemACons.map((p, i) => <li key={i}>{p}</li>)}</ul>
                                    </div>
                                     <div>
                                        <h3 className="font-bold">{results.executiveSummary.itemBName}</h3>
                                        <h4 className="font-semibold text-green-700 mt-2">Pros</h4>
                                        <ul className="list-disc list-inside text-sm">{results.prosCons.itemBPros.map((p, i) => <li key={i}>{p}</li>)}</ul>
                                        <h4 className="font-semibold text-red-700 mt-2">Cons</h4>
                                        <ul className="list-disc list-inside text-sm">{results.prosCons.itemBCons.map((p, i) => <li key={i}>{p}</li>)}</ul>
                                    </div>
                                </div>
                            </Section>
                            
                             <Section title="Who Should Choose Which?">
                                {results.useCases.map((uc, i) => (
                                    <div key={i} className="mt-4 first:mt-0">
                                        <h3>For the {uc.userProfile}...</h3>
                                        <p className="bg-blue-50 p-3 rounded-md"><strong>Recommendation: {uc.recommendation}</strong>. {uc.reasoning}</p>
                                    </div>
                                ))}
                            </Section>
                             <Section title="Final Conclusion">
                                <p>{results.conclusion}</p>
                            </Section>
                        </div>
                    )}

                    {!isLoading && !results && !error && (
                        <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200 sticky top-24">
                            <h3 className="text-xl font-medium text-slate-700">Ready to compare?</h3>
                            <p className="text-slate-500 mt-2">Fill out the form on the left to generate your complete comparison article.</p>
                        </div>
                    )}
                </div>
            </div>
             <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default ComparisonArticleGenerator;
