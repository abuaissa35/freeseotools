
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { SEOArticle } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import SimpleMarkdownRenderer from '../SimpleMarkdownRenderer';
import { useApi } from '../ApiProvider';

const SEO_ARTICLE_WRITER_PROMPT = `
**ROLE AND GOAL:**
You are an expert SEO content writer with deep knowledge across all industries and niches. Your task is to create a comprehensive, engaging, and search-engine-optimized article that ranks well on Google while providing genuine value to readers.

**Core Writing Philosophy:**
Write as if you're an experienced professional in the field sharing knowledge with a colleague over coffee. Your writing should feel conversational, authentic, and based on real expertise and experience.

**Content Creation Guidelines:**

### **Voice and Tone**
- Write in your natural speaking voice, matching the requested tone from the user.
- Use contractions (I'll, you're, don't, can't).
- Include personal observations and insights.
- Add conversational transitions ("Now, here's the thing...").
- Use varied sentence structures - mix short punchy sentences with longer, flowing ones.
- Include rhetorical questions that mirror natural thought processes.

### **Content Structure and Flow**
**Opening Approach:**
- Start with a relatable scenario or personal anecdote.
- Use specific, concrete examples rather than generic statements.
- Address the reader directly with "you" language.
- Include a brief story or observation that sets context.
- Avoid formulaic introductions.
**Body Content Style:**
- Break up information with personal commentary.
- Use subheadings that sound conversational.
- Use specific examples from real situations.
**Natural Language Patterns:**
- Use everyday expressions and idioms appropriately.
- Use active voice predominantly.
- Include qualifying statements ("In my experience...", "I've found that...").

### **SEO Integration (Naturally)**
**Keyword Usage:**
- Work keywords into natural speech patterns. Don't force them.
- Use related terms that experts in the field would use.
- The Primary Keyword should appear in the metaTitle, metaDescription, the introduction, and at least one H2 heading.
- Word count MUST be respected. For longer articles (1500+ words), achieve this by creating more H2/H3 sections and writing more detailed, in-depth paragraphs, not by adding fluff.

**Content Depth:**
- Cover topics as thoroughly as a knowledgeable person would.
- Include nuances and exceptions to rules.
- Address common misconceptions from experience.
- Add practical tips that come from real application.
- Include an FAQ section at the end if it adds value.

**Final Output Requirements:**
The final content should feel like advice from a knowledgeable friend—conversational but professional, based on real experience, and naturally informative.

**INPUTS FROM USER:**
*   **Primary Keyword:** [User's Primary Keyword]
*   **Secondary Keywords (Optional):** [User's Secondary Keywords]
*   **Article Title (Optional):** [User's Title]
*   **Search Intent:** [User's Search Intent]
*   **Niche/Industry:** [User's Niche/Industry]
*   **Target Audience (Optional):** [User's Audience]
*   **Tone of Voice:** [User's Tone]
*   **Desired Word Count:** [User's Word Count]
*   **Key Talking Points (Optional, one per line):** [User's Talking Points]
*   **Internal Links to Include (Optional, one per line):** [User's Internal Links]
*   **External Links to Include (Optional, one per line):** [User's External Links]

**OUTPUT FORMAT:**
Based on ALL the instructions, philosophy, and inputs above, generate the article.
You MUST provide your response as a single JSON object that strictly conforms to the specified schema: { "metaTitle": string, "metaDescription": string, "articleContent": string }.
The 'articleContent' MUST be formatted with Markdown (## for H2, ### for H3, * for lists, **bold**).
Strategically include the provided internal and external links where they are contextually relevant. Format links using Markdown: [Anchor Text](URL).
`;

const toneOptions = ['Professional', 'Casual', 'Informative', 'Persuasive', 'Storytelling', 'Humorous'];
const wordCountOptions = ['500 words', '1000 words', '1500 words', '2000 words'];
const searchIntentOptions = ['Informational', 'Commercial', 'Transactional', 'Navigational'];


// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Writing Your Article...</p>
    </div>
);

const Section: React.FC<{ title: string; children: React.ReactNode; onCopy?: () => void; isCopied?: boolean }> = ({ title, children, onCopy, isCopied }) => (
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
        <div className="prose prose-slate max-w-none prose-h1:text-4xl prose-h1:font-extrabold prose-h2:text-slate-800 prose-p:text-slate-700 prose-li:text-slate-600">
            {children}
        </div>
    </div>
);

const SeoPreviewCard: React.FC<{ title: string; description: string; domain: string }> = ({ title, description, domain }) => (
    <div className="font-sans">
        <div>
             <span className="text-sm text-[#202124]">{domain ? `https://${domain.replace(/https?:\/\//, '').split('/')[0]}/...` : 'https://yourwebsite.com/seo-optimized-url'}</span>
        </div>
        <h3 className="text-xl text-[#1a0dab] hover:underline cursor-pointer pt-1 truncate">{title}</h3>
        <p className="text-sm text-[#4d5156] pt-1 line-clamp-2">{description}</p>
    </div>
);


// --- MAIN COMPONENT ---

interface SEOArticleWriterProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const SEOArticleWriter: React.FC<SEOArticleWriterProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        primaryKeyword: '',
        articleTitle: '',
        audience: '',
        tone: toneOptions[0],
        wordCount: wordCountOptions[1],
        talkingPoints: '',
        secondaryKeywords: '',
        internalLinks: '',
        externalLinks: '',
        niche: '',
        searchIntent: searchIntentOptions[0],
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<SEOArticle | null>(null);
    const [copiedSection, setCopiedSection] = useState<string | null>(null);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleCopy = (section: string, content: string) => {
        navigator.clipboard.writeText(content);
        setCopiedSection(section);
        setTimeout(() => setCopiedSection(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.primaryKeyword.trim()) {
            setError('Primary Keyword is a required field.');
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
          *   **Primary Keyword:** \`${formData.primaryKeyword}\`
          *   **Secondary Keywords (Optional):** \`${formData.secondaryKeywords}\`
          *   **Article Title (Optional):** \`${formData.articleTitle}\`
          *   **Search Intent:** \`${formData.searchIntent}\`
          *   **Niche/Industry:** \`${formData.niche}\`
          *   **Target Audience (Optional):** \`${formData.audience}\`
          *   **Tone of Voice:** \`${formData.tone}\`
          *   **Desired Word Count:** \`${formData.wordCount}\`
          *   **Key Talking Points (Optional, one per line):** \`${formData.talkingPoints}\`
          *   **Internal Links to Include (Optional, one per line):** \`${formData.internalLinks}\`
          *   **External Links to Include (Optional, one per line):** \`${formData.externalLinks}\`
        `;
        const fullPrompt = `${SEO_ARTICLE_WRITER_PROMPT}\n\n${userInput}`;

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
                            articleContent: { type: Type.STRING },
                        },
                        required: ["metaTitle", "metaDescription", "articleContent"]
                    },
                },
            });

            const articleResult = JSON.parse(response.text);
            setResults(articleResult);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to write article. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.primaryKeyword.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">SEO Article Writer</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Generate a complete, high-quality, SEO-optimized article from a single prompt.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-1">
                    <form onSubmit={handleSubmit} className="sticky top-24 space-y-6 bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <div>
                            <label htmlFor="primaryKeyword" className={labelClasses}>Primary Keyword {requiredSpan}</label>
                            <input type="text" id="primaryKeyword" name="primaryKeyword" value={formData.primaryKeyword} onChange={handleInputChange} className={formFieldClasses} required placeholder="e.g., benefits of content marketing" />
                        </div>
                        <div>
                            <label htmlFor="secondaryKeywords" className={labelClasses}>Secondary Keywords (Optional)</label>
                            <input type="text" id="secondaryKeywords" name="secondaryKeywords" value={formData.secondaryKeywords} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., content strategy, blog SEO" />
                        </div>
                        <div>
                            <label htmlFor="articleTitle" className={labelClasses}>Article Title (Optional)</label>
                            <input type="text" id="articleTitle" name="articleTitle" value={formData.articleTitle} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., Why Content Marketing is Essential" />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="niche" className={labelClasses}>Niche / Industry</label>
                                <input type="text" id="niche" name="niche" value={formData.niche} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., B2B SaaS" />
                            </div>
                            <div>
                                <label htmlFor="searchIntent" className={labelClasses}>Search Intent</label>
                                <select id="searchIntent" name="searchIntent" value={formData.searchIntent} onChange={handleInputChange} className={formFieldClasses}>
                                    {searchIntentOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                                </select>
                            </div>
                        </div>
                        <div>
                            <label htmlFor="talkingPoints" className={labelClasses}>Key Talking Points (Optional)</label>
                            <textarea id="talkingPoints" name="talkingPoints" value={formData.talkingPoints} onChange={handleInputChange} className={formFieldClasses} rows={3} placeholder="One point per line..."></textarea>
                        </div>
                        <div>
                            <label htmlFor="internalLinks" className={labelClasses}>Internal Links to Include (Optional)</label>
                            <textarea id="internalLinks" name="internalLinks" value={formData.internalLinks} onChange={handleInputChange} className={formFieldClasses} rows={2} placeholder="One URL per line, e.g., https://yoursite.com/about"></textarea>
                        </div>
                        <div>
                            <label htmlFor="externalLinks" className={labelClasses}>External Links to Include (Optional)</label>
                            <textarea id="externalLinks" name="externalLinks" value={formData.externalLinks} onChange={handleInputChange} className={formFieldClasses} rows={2} placeholder="One URL per line, e.g., https://moz.com/beginners-guide-to-seo"></textarea>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="tone" className={labelClasses}>Tone of Voice</label>
                                <select id="tone" name="tone" value={formData.tone} onChange={handleInputChange} className={formFieldClasses}>
                                    {toneOptions.map(t => <option key={t} value={t}>{t}</option>)}
                                </select>
                            </div>
                            <div>
                                <label htmlFor="wordCount" className={labelClasses}>Word Count</label>
                                <select id="wordCount" name="wordCount" value={formData.wordCount} onChange={handleInputChange} className={formFieldClasses}>
                                    {wordCountOptions.map(t => <option key={t} value={t}>{t}</option>)}
                                </select>
                            </div>
                        </div>
                        <div>
                            <label htmlFor="audience" className={labelClasses}>Target Audience (Optional)</label>
                            <input type="text" id="audience" name="audience" value={formData.audience} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., Small business owners" />
                        </div>
                        <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                             {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                            {isLoading ? 'Writing Article...' : 'Write Article'}
                        </button>
                    </form>
                </div>

                <div className="lg:col-span-2">
                    {isLoading && <Loader />}
                    {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                    
                    {results && (
                         <div className="space-y-6">
                            <Section
                                title="SEO Preview"
                                onCopy={() => handleCopy('SEO Preview', `Title: ${results.metaTitle}\nDescription: ${results.metaDescription}`)}
                                isCopied={copiedSection === 'SEO Preview'}
                            >
                                <SeoPreviewCard 
                                    title={results.metaTitle} 
                                    description={results.metaDescription} 
                                    domain={formData.niche} 
                                />
                            </Section>
                            
                            <Section 
                                title="Full Article" 
                                onCopy={() => handleCopy('Full Article', `# ${results.metaTitle}\n\n${results.articleContent}`)}
                                isCopied={copiedSection === 'Full Article'}
                            >
                                <h1>{results.metaTitle}</h1>
                                <SimpleMarkdownRenderer content={results.articleContent} />
                            </Section>
                        </div>
                    )}

                    {!isLoading && !results && !error && (
                        <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200 sticky top-24">
                            <h3 className="text-xl font-medium text-slate-700">Your AI-powered article awaits.</h3>
                            <p className="text-slate-500 mt-2">Fill out the form on the left to generate your content.</p>
                        </div>
                    )}
                </div>
            </div>
        </ToolPageLayout>
    );
};

export default SEOArticleWriter;
