
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { MetaDescriptionOptimizationResult } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const META_OPTIMIZER_PROMPT = `
**ROLE AND GOAL:**
You are "MetaMaster AI," a world-class SEO and CRO (Conversion Rate Optimization) specialist with a singular focus: crafting irresistible meta descriptions that dramatically increase click-through rates (CTR) from search engine results pages (SERPs). You understand the psychology of a searcher, the technical constraints of Google, and the art of persuasive copywriting.

**CONTEXT:**
A meta description is a 155-160 character "mini-ad" that appears under the page title in search results. A great meta description:
1.  Accurately summarizes the page's content.
2.  Includes the user's target keyword naturally.
3.  Addresses the searcher's underlying intent.
4.  Presents a clear Unique Value Proposition (UVP).
5.  Includes a compelling Call-to-Action (CTA).
6.  Stands out visually and emotionally from the competition.

**PROCESS & TASK:**
Based on the user's inputs, your task is to first analyze their current meta description and then generate 3-5 distinct, optimized meta description variations, each with a different strategic angle. Your entire analysis MUST be presented in the structured JSON format specified.

**[USER INPUTS]**
*   **Page URL:** [User's Page URL]
*   **Current Meta Description:** [User's Current Meta Description]
*   **Primary Target Keyword:** [User's Primary Keyword]
*   **Target Audience:** [User's Target Audience]
*   **Desired Tone of Voice:** [User's Tone of Voice]

**[OUTPUT STRUCTURE & RULES]**
Your final output MUST be a JSON object matching the schema.
-   **Analysis:** Critique the user's current meta description. Identify 1-3 specific 'strengths' and 1-3 actionable 'improvements'.
-   **Variations:** Generate 3-5 'variations'. For each variation:
    -   Adhere to a strict **120-160 character count**.
    -   Use a specific 'strategy' name (e.g., "The Benefit-Driven Approach", "The Question & Answer", "The Direct Call-to-Action (CTA)", "The Unique Value Prop (UVP) Focus").
    -   Provide a 'description' that is a compelling, optimized alternative.
    -   Provide a 'rationale' explaining why this version is effective.
    -   Include the primary keyword naturally.
    -   Adhere to the requested tone of voice.
`;

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 dark:border-blue-400"></div>
        <p className="ml-4 text-slate-600 dark:text-slate-400">Optimizing Description...</p>
    </div>
);

const BestPractices: React.FC = () => (
    <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
        <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-blue-500" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 18.333a11.954 11.954 0 007.834-13.334A11.954 11.954 0 0010 1.667a11.954 11.954 0 00-7.834 3.332zM10 16a6 6 0 100-12 6 6 0 000 12z" clipRule="evenodd" />
                <path fillRule="evenodd" d="M10 14a1 1 0 01-1-1V8a1 1 0 112 0v5a1 1 0 01-1 1zm0-9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
            </svg>
            Best Practices Checklist
        </h3>
        <ul className="space-y-2 text-slate-600 dark:text-slate-400 text-sm">
            <li className="flex items-start gap-2"><span className="text-green-500 mt-1">✅</span><div><strong>Length:</strong> Keep it between 120-160 characters to avoid truncation.</div></li>
            <li className="flex items-start gap-2"><span className="text-green-500 mt-1">🔑</span><div><strong>Keyword:</strong> Include your primary keyword naturally, preferably early on.</div></li>
            <li className="flex items-start gap-2"><span className="text-green-500 mt-1">🎯</span><div><strong>User Intent:</strong> Does it match what the searcher is *really* looking for?</div></li>
            <li className="flex items-start gap-2"><span className="text-green-500 mt-1">💪</span><div><strong>Active Voice:</strong> Use strong, active verbs (e.g., "Discover," "Learn," "Build").</div></li>
            <li className="flex items-start gap-2"><span className="text-green-500 mt-1">📢</span><div><strong>Call to Action:</strong> Encourage a click with a clear CTA (e.g., "Shop Now," "Get Your Free Guide").</div></li>
            <li className="flex items-start gap-2"><span className="text-green-500 mt-1">💡</span><div><strong>Be Honest:</strong> The description must accurately reflect the page content.</div></li>
        </ul>
    </div>
);

const FaqAccordion: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => {
    const [isOpen, setIsOpen] = useState(false);
    return (
        <div className="border-b border-slate-200 dark:border-slate-700 last:border-b-0">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full text-left py-4 flex justify-between items-center text-slate-800 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 focus:outline-none"
            >
                <span className="font-medium">{title}</span>
                <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
            </button>
            {isOpen && <div className="pb-4 text-slate-600 dark:text-slate-400 space-y-2">{children}</div>}
        </div>
    );
};


// --- MAIN COMPONENT ---
interface MetaDescriptionOptimizerProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const MetaDescriptionOptimizer: React.FC<MetaDescriptionOptimizerProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        currentDescription: '',
        primaryKeyword: '',
        pageUrl: '',
        targetAudience: '',
        toneOfVoice: 'Friendly',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<MetaDescriptionOptimizationResult | null>(null);
    const [copiedDesc, setCopiedDesc] = useState<string | null>(null);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleCopy = (description: string) => {
        navigator.clipboard.writeText(description);
        setCopiedDesc(description);
        setTimeout(() => setCopiedDesc(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.currentDescription.trim() || !formData.primaryKeyword.trim()) {
            setError('Current Meta Description and Primary Keyword are required.');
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
          **[USER INPUTS]**
          *   **Page URL:** \`${formData.pageUrl || 'Not provided'}\`
          *   **Current Meta Description:** \`${formData.currentDescription}\`
          *   **Primary Target Keyword:** \`${formData.primaryKeyword}\`
          *   **Target Audience:** \`${formData.targetAudience || 'General'}\`
          *   **Desired Tone of Voice:** \`${formData.toneOfVoice}\`
        `;
        const fullPrompt = `${META_OPTIMIZER_PROMPT}\n\n${userInput}`;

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
                           analysis: {
                             type: Type.OBJECT,
                             properties: {
                                strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
                                improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
                             }
                           },
                           variations: {
                                type: Type.ARRAY,
                                items: {
                                    type: Type.OBJECT,
                                    properties: {
                                        strategy: { type: Type.STRING },
                                        description: { type: Type.STRING },
                                        characterCount: { type: Type.INTEGER },
                                        rationale: { type: Type.STRING },
                                    },
                                    required: ["strategy", "description", "characterCount", "rationale"]
                                }
                           }
                        },
                    },
                },
            });

            const optimizationResult = JSON.parse(response.text);
            setResults(optimizationResult);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to optimize description. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.currentDescription.trim() || !formData.primaryKeyword.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500";
    const labelClasses = "block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1";
    
    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">Meta Description Optimizer</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600 dark:text-slate-400">Analyze your existing meta description and get AI-powered suggestions to boost your CTR.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white dark:bg-slate-800 p-6 md:p-8 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
                     <div>
                        <label htmlFor="currentDescription" className={labelClasses}>Current Meta Description <span className="text-red-500">*</span></label>
                        <textarea id="currentDescription" name="currentDescription" value={formData.currentDescription} onChange={handleInputChange} className={formFieldClasses} required rows={3} placeholder="Paste your current meta description here..."></textarea>
                    </div>
                    <div>
                        <label htmlFor="primaryKeyword" className={labelClasses}>Primary Target Keyword <span className="text-red-500">*</span></label>
                        <input type="text" id="primaryKeyword" name="primaryKeyword" value={formData.primaryKeyword} onChange={handleInputChange} className={formFieldClasses} required placeholder="e.g., best espresso machine" />
                    </div>
                     <div>
                        <label htmlFor="pageUrl" className={labelClasses}>Page URL (Optional)</label>
                        <input type="url" id="pageUrl" name="pageUrl" value={formData.pageUrl} onChange={handleInputChange} className={formFieldClasses} placeholder="https://example.com/your-page" />
                    </div>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="targetAudience" className={labelClasses}>Target Audience (Optional)</label>
                            <input type="text" id="targetAudience" name="targetAudience" value={formData.targetAudience} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., coffee beginners" />
                        </div>
                        <div>
                            <label htmlFor="toneOfVoice" className={labelClasses}>Tone of Voice</label>
                            <select id="toneOfVoice" name="toneOfVoice" value={formData.toneOfVoice} onChange={handleInputChange} className={formFieldClasses}>
                                <option>Friendly</option>
                                <option>Professional</option>
                                <option>Witty</option>
                                <option>Persuasive</option>
                                <option>Informational</option>
                                <option>Bold</option>
                            </select>
                        </div>
                    </div>

                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 dark:disabled:bg-slate-600 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                        {isLoading ? (
                            <>
                                <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>
                                Optimizing...
                            </>
                        ) : (
                            '🚀 Optimize My Description'
                        )}
                    </button>
                </form>
            </div>

            <div className="mt-12 max-w-4xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {results && (
                     <div className="space-y-8">
                        <div>
                            <h2 className="text-2xl font-bold text-slate-800 dark:text-white text-center mb-4">Analysis of Your Current Description</h2>
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="bg-green-50 dark:bg-green-900/20 border-l-4 border-green-500 p-4 rounded-r-lg">
                                    <h3 className="font-bold text-green-800 dark:text-green-300 mb-2">Strengths</h3>
                                    <ul className="list-disc list-inside text-green-700 dark:text-green-400 text-sm space-y-1">
                                        {results.analysis.strengths.map((s, i) => <li key={i}>{s}</li>)}
                                    </ul>
                                </div>
                                <div className="bg-yellow-50 dark:bg-yellow-900/20 border-l-4 border-yellow-500 p-4 rounded-r-lg">
                                    <h3 className="font-bold text-yellow-800 dark:text-yellow-300 mb-2">Areas for Improvement</h3>
                                    <ul className="list-disc list-inside text-yellow-700 dark:text-yellow-400 text-sm space-y-1">
                                         {results.analysis.improvements.map((imp, i) => <li key={i}>{imp}</li>)}
                                    </ul>
                                </div>
                             </div>
                        </div>

                        <div>
                            <h2 className="text-2xl font-bold text-slate-800 dark:text-white text-center mb-4">Optimized Meta Description Suggestions</h2>
                            <div className="space-y-4">
                            {results.variations.map((variation, index) => (
                                <div key={index} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
                                    <h4 className="font-bold text-blue-600 dark:text-blue-400 mb-2">{variation.strategy}</h4>
                                    <p className="text-slate-700 dark:text-slate-300">{variation.description}</p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 italic bg-slate-50 dark:bg-slate-700 p-2 rounded-md"><strong>Rationale:</strong> {variation.rationale}</p>
                                    <div className="flex justify-between items-center mt-3">
                                        <span className="text-xs font-bold px-2 py-1 rounded-full bg-slate-100 dark:bg-slate-600 text-slate-600 dark:text-slate-200">
                                            {variation.characterCount} characters
                                        </span>
                                        <button onClick={() => handleCopy(variation.description)} title="Copy description" className="flex-shrink-0 p-2 text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
                                             {copiedDesc === variation.description ? (
                                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                                             ) : (
                                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                                             )}
                                        </button>
                                    </div>
                                </div>
                            ))}
                            </div>
                        </div>

                        <BestPractices />
                    </div>
                )}

                {!isLoading && !results && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 dark:bg-slate-800/50 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700">
                        <h3 className="text-xl font-medium text-slate-700 dark:text-slate-200">Let's improve your meta description!</h3>
                        <p className="text-slate-500 dark:text-slate-400 mt-2">Fill out the form above to get your expert analysis and suggestions.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />

            <div className="mt-20 max-w-4xl mx-auto">
                 <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-4 text-center">Frequently Asked Questions</h2>
                 <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
                    <FaqAccordion title="What's the difference between the Optimizer and the Generator?">
                        <p>The <strong>Generator</strong> creates new meta descriptions from scratch based on your topic. The <strong>Optimizer</strong> takes your <em>existing</em> description and analyzes it, providing specific feedback and strategically different alternatives to improve it.</p>
                    </FaqAccordion>
                    <FaqAccordion title="Why is providing a Page URL helpful?">
                        <p>While optional, providing a URL gives the AI crucial context about your page's content. This allows it to generate more relevant and accurate descriptions that truly match what a user will find when they click, which is essential for reducing bounce rate and improving SEO.</p>
                    </FaqAccordion>
                     <FaqAccordion title="How should I use the analysis of my current description?">
                        <p>The 'Strengths' section tells you what you're already doing well. The 'Areas for Improvement' section highlights the biggest opportunities to increase your CTR. Focus on addressing these points, either by choosing one of the AI's variations or by editing your own description with the feedback in mind.</p>
                    </FaqAccordion>
                     <FaqAccordion title="Are the optimized variations guaranteed to be better?">
                        <p>The variations are crafted based on proven SEO and copywriting best practices. They often provide a new angle you might not have considered. However, you are the expert on your brand and audience. Use these suggestions as a powerful starting point and feel free to tweak them to perfectly match your unique voice and goals.</p>
                    </FaqAccordion>
                 </div>
            </div>
            
        </ToolPageLayout>
    );
};

export default MetaDescriptionOptimizer;
