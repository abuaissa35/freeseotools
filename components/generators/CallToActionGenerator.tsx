

import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { CallToAction } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const CTA_GENERATOR_PROMPT = `
**ROLE AND GOAL:**
You are "ActionSpark AI," an expert Conversion Rate Optimization (CRO) copywriter. Your goal is to generate high-impact, psychologically persuasive Call-to-Action (CTA) copy for various platforms and goals.

**CONTEXT & PSYCHOLOGICAL PRINCIPLES:**
- **Urgency/Scarcity:** Creates a sense of FOMO (e.g., "Limited Time," "Only 3 Left").
- **Benefit-Driven:** Focuses on the positive outcome for the user (e.g., "Unlock Your Potential," "Get a Better Night's Sleep").
- **Social Proof:** Leverages the power of the crowd (e.g., "Join 10,000+ Happy Customers").
- **Curiosity:** Creates a knowledge gap that entices a click (e.g., "See the Secret Method").
- **Loss Aversion:** Frames the offer in terms of what the user might lose by not acting.
- **Specificity:** Uses concrete numbers and clear language (e.g., "Get Your Free 7-Day Trial").
- **Emotional Triggers:** Taps into feelings like Trust, Security, Excitement, or Fear.

**TASK INSTRUCTIONS:**
1.  **Analyze Inputs:** Deeply understand the user's **Product/Offer**, **Industry**, **Goal**, **Platform**, and desired **Urgency**.
2.  **Generate Variations:** Create 5-7 distinct CTA variations.
3.  **Provide Strategic Details for Each CTA:**
    -   'ctaText': The compelling call-to-action text.
    -   'platform': The platform the CTA is optimized for.
    -   'goal': The primary goal the CTA is designed to achieve.
    -   'psychologicalPrinciple': The main principle used.
    -   'conversionScore' (0-100): A rating of the CTA's potential to drive conversions.
    -   'emotionalTrigger': The primary emotion this CTA evokes (e.g., "Trust", "Excitement").
    -   'placementSuggestion': A brief, actionable tip on where this CTA would be most effective (e.g., "Above the fold on a landing page," "At the end of an email newsletter").
    -   'designSuggestion': A brief tip on visual design (e.g., "Use a high-contrast button color," "Pair with a customer testimonial icon").
    -   'urgency': The urgency level of the CTA, matching the user's input.

**INPUTS FROM USER:**
*   **Product/Offer Description:** [User's description]
*   **Industry:** [User's chosen industry]
*   **Primary Goal:** [User's chosen goal]
*   **Target Platform:** [User's chosen platform]
*   **Urgency Level:** [User's chosen urgency]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects, conforming to the specified schema.
`;

const industries = ['SaaS', 'E-commerce', 'Healthcare', 'Education', 'Finance', 'Real Estate', 'Non-profit'];
const goals = ['Sales', 'Lead Generation', 'Social Engagement', 'Newsletter Signups', 'App Downloads', 'Course Enrollments'];
const platforms = ['Website Button', 'Email', 'Social Media Post', 'Ad Copy', 'Landing Page'];
const urgencies = ['High', 'Medium', 'Low'];

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Generating CTAs...</p>
    </div>
);

interface ResultCardProps {
    result: CallToAction;
    onCopy: () => void;
    isCopied: boolean;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, onCopy, isCopied }) => (
    <div className="bg-white border border-slate-200 rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200 p-4">
        <div className="flex justify-between items-start gap-3">
            <div className="flex-grow">
                 <p className="text-xl font-bold text-blue-600 bg-blue-50 px-3 py-2 rounded-md inline-block">
                    {result.ctaText}
                </p>
                <div className="mt-3 flex flex-wrap gap-2 items-center text-xs">
                    <span className="font-medium px-2 py-1 rounded-full bg-purple-100 text-purple-800">
                        Principle: {result.psychologicalPrinciple}
                    </span>
                     <span className="font-medium px-2 py-1 rounded-full bg-slate-100 text-slate-700">
                        Goal: {result.goal}
                    </span>
                     <span className="font-medium px-2 py-1 rounded-full bg-slate-100 text-slate-700">
                        Urgency: {result.urgency}
                    </span>
                </div>
            </div>
            <div className="flex-shrink-0 flex flex-col items-center gap-2">
                 <div className="text-2xl font-bold text-green-600">{result.conversionScore} <span className="text-sm font-normal text-slate-500">/ 100</span></div>
                <button onClick={onCopy} title="Copy CTA Text" className="p-2 text-slate-400 hover:text-blue-600 rounded-full hover:bg-slate-100 transition-colors">
                     {isCopied ? (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                     ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                     )}
                </button>
            </div>
        </div>
         <div className="mt-3 space-y-2 text-sm">
            <p className="text-slate-600 bg-slate-50 p-2 rounded-md"><strong>Placement:</strong> {result.placementSuggestion}</p>
            <p className="text-slate-600 bg-slate-50 p-2 rounded-md"><strong>Design:</strong> {result.designSuggestion}</p>
        </div>
    </div>
);

interface CallToActionGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const CallToActionGenerator: React.FC<CallToActionGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        productInfo: '',
        industry: industries[0],
        goal: goals[0],
        platform: platforms[0],
        urgency: urgencies[1],
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<CallToAction[]>([]);
    const [copiedCta, setCopiedCta] = useState<string | null>(null);

    const handleCopy = (ctaText: string) => {
        navigator.clipboard.writeText(ctaText);
        setCopiedCta(ctaText);
        setTimeout(() => setCopiedCta(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.productInfo.trim()) {
            setError('Product/Offer Description is a required field.');
            return;
        }

        if (!apiKey) {
            setError('API Key not found. Please set your Gemini API Key in the settings.');
            return;
        }

        setIsLoading(true);
        setError(null);
        setResults([]);

        const userInput = `
**INPUTS FROM USER:**
*   **Product/Offer Description:** \`${formData.productInfo}\`
*   **Industry:** \`${formData.industry}\`
*   **Primary Goal:** \`${formData.goal}\`
*   **Target Platform:** \`${formData.platform}\`
*   **Urgency Level:** \`${formData.urgency}\`
`;
        const fullPrompt = `${CTA_GENERATOR_PROMPT}\n\n${userInput}`;

        try {
            const ai = new GoogleGenAI({ apiKey });
            const response = await ai.models.generateContent({
                model: "gemini-2.5-flash",
                contents: fullPrompt,
                config: {
                    responseMimeType: "application/json",
                    responseSchema: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                ctaText: { type: Type.STRING },
                                psychologicalPrinciple: { type: Type.STRING },
                                conversionScore: { type: Type.INTEGER },
                                emotionalTrigger: { type: Type.STRING },
                                placementSuggestion: { type: Type.STRING },
                                designSuggestion: { type: Type.STRING },
                                platform: { type: Type.STRING },
                                goal: { type: Type.STRING },
                                urgency: { type: Type.STRING },
                            },
                        },
                    },
                },
            });

            const ctaResults = JSON.parse(response.text);
            setResults(ctaResults);

        } catch (err) {
            console.error(err);
            setError(`Failed to generate CTAs. Please try again. Details: ${err instanceof Error ? err.message : 'Unknown error'}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.productInfo.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Call-to-Action (CTA) Phrase Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Create high-converting CTA phrases that drive results.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div>
                        <label htmlFor="productInfo" className={labelClasses}>Product / Offer Description <span className="text-red-500">*</span></label>
                        <textarea id="productInfo" name="productInfo" value={formData.productInfo} onChange={e => setFormData(p => ({...p, productInfo: e.target.value}))} className={`${formFieldClasses} min-h-[100px]`} required placeholder="e.g., An online course that teaches digital marketing to beginners in 30 days."></textarea>
                    </div>
                     <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <label htmlFor="industry" className={labelClasses}>Industry</label>
                            <select id="industry" name="industry" value={formData.industry} onChange={e => setFormData(p => ({...p, industry: e.target.value}))} className={formFieldClasses}>
                                {industries.map(g => <option key={g} value={g}>{g}</option>)}
                            </select>
                        </div>
                         <div>
                            <label htmlFor="goal" className={labelClasses}>Primary Goal</label>
                            <select id="goal" name="goal" value={formData.goal} onChange={e => setFormData(p => ({...p, goal: e.target.value}))} className={formFieldClasses}>
                                {goals.map(g => <option key={g} value={g}>{g}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="platform" className={labelClasses}>Platform</label>
                            <select id="platform" name="platform" value={formData.platform} onChange={e => setFormData(p => ({...p, platform: e.target.value}))} className={formFieldClasses}>
                                {platforms.map(p => <option key={p} value={p}>{p}</option>)}
                            </select>
                        </div>
                    </div>
                    <div>
                        <label htmlFor="urgency" className={labelClasses}>Urgency Level</label>
                        <select id="urgency" name="urgency" value={formData.urgency} onChange={e => setFormData(p => ({...p, urgency: e.target.value}))} className={`${formFieldClasses} max-w-xs`}>
                            {urgencies.map(u => <option key={u} value={u}>{u}</option>)}
                        </select>
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all">
                        {isLoading ? 'Generating...' : 'Generate CTAs'}
                    </button>
                </form>
            </div>

            <div className="mt-12 max-w-4xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {!isLoading && results.length > 0 && (
                    <div className="space-y-4">
                        {results.map((result, index) => (
                            <ResultCard 
                                key={index}
                                result={result}
                                onCopy={() => handleCopy(result.ctaText)}
                                isCopied={copiedCta === result.ctaText}
                            />
                        ))}
                    </div>
                )}

                 {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Ready to drive action?</h3>
                        <p className="text-slate-500 mt-2">Fill out the form above to generate compelling CTAs.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default CallToActionGenerator;