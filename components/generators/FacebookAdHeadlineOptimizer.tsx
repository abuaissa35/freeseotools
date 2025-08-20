
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { FacebookAdHeadline } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const FB_AD_HEADLINE_PROMPT = `
**ROLE AND GOAL:**
You are "AdSpark AI," an expert Facebook advertising copywriter. Your goal is to generate high-converting ad headlines that grab attention and drive clicks. You must adhere to Facebook's best practices.

**STRICT CONSTRAINTS:**
1.  **Character Count:** Headlines MUST be between 25 and 40 characters. This is a non-negotiable rule.
2.  **Clarity & Impact:** Headlines must be clear, concise, and impactful.

**INPUTS FROM USER:**
*   **Product/Service Description:** [User's Description]
*   **Target Audience:** [User's Audience]
*   **Campaign Objective:** [User's Objective]
*   **Tone of Voice:** [User's Tone]

**TASK INSTRUCTIONS:**
1.  **Analyze Inputs:** Deeply understand the user's product, audience, and goal.
2.  **Generate Variations:** Generate 8-10 distinct headline variations.
3.  **Provide Strategic Details:** For each headline, you MUST provide:
    -   A compelling 'headline' (max 40 chars).
    -   A 'score' (0-100) rating its potential CTR based on clarity, power words, and emotional triggers.
    -   The exact 'characterCount'.
    -   The primary 'psychologicalTrigger' used (e.g., "Urgency", "Social Proof", "Curiosity", "Benefit-Driven").
    -   A brief 'reasoning' explaining why this headline works for the target audience and objective.

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects, conforming to the specified schema.
`;

const campaignObjectives = ['Clicks', 'Conversions', 'Brand Awareness', 'Lead Generation'];
const toneOptions = ['Professional', 'Casual', 'Witty', 'Urgent', 'Inspirational', 'Friendly'];

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Optimizing Headlines...</p>
    </div>
);

const ScoreCircle: React.FC<{ score: number }> = ({ score }) => {
    const getScoreColor = (s: number) => {
        if (s < 60) return 'text-red-500';
        if (s < 85) return 'text-yellow-500';
        return 'text-green-500';
    };

    const circumference = 2 * Math.PI * 28;
    const strokeDashoffset = circumference - (score / 100) * circumference;

    return (
        <div className="relative h-20 w-20 flex-shrink-0 flex items-center justify-center">
            <svg className="absolute w-full h-full" viewBox="0 0 60 60">
                <circle className="text-slate-200" strokeWidth="5" stroke="currentColor" fill="transparent" r="28" cx="30" cy="30" />
                <circle
                    className={`${getScoreColor(score)} transition-all duration-1000 ease-out`}
                    strokeWidth="5"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="transparent"
                    r="28"
                    cx="30"
                    cy="30"
                    transform="rotate(-90 30 30)"
                />
            </svg>
            <span className={`text-2xl font-bold ${getScoreColor(score)}`}>{score}</span>
        </div>
    );
};


interface ResultCardProps {
    result: FacebookAdHeadline;
    onCopy: () => void;
    isCopied: boolean;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, onCopy, isCopied }) => (
    <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow duration-200 flex items-center gap-5">
        <ScoreCircle score={result.score} />
        <div className="flex-grow">
            <h3 className="text-lg font-semibold text-slate-800">{result.headline}</h3>
            <div className="mt-2 flex flex-wrap gap-2 items-center text-xs">
                 <span className={`font-medium px-2 py-1 rounded-full ${result.characterCount > 40 ? 'bg-red-100 text-red-800' : 'bg-slate-100 text-slate-700'}`}>
                    Chars: {result.characterCount}
                 </span>
                <span className="font-medium px-2 py-1 rounded-full bg-sky-100 text-sky-800">
                    Trigger: {result.psychologicalTrigger}
                </span>
            </div>
             <p className="text-sm text-slate-500 mt-2 bg-slate-50 p-2 rounded-md border border-slate-200">
                <strong>Reasoning:</strong> {result.reasoning}
            </p>
        </div>
        <button onClick={onCopy} title="Copy headline" className="flex-shrink-0 p-2 text-slate-500 hover:text-blue-600 rounded-full hover:bg-slate-100 transition-colors self-center">
            {isCopied ? (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
            ) : (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
            )}
        </button>
    </div>
);

// --- MAIN COMPONENT ---

interface FacebookAdHeadlineOptimizerProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const FacebookAdHeadlineOptimizer: React.FC<FacebookAdHeadlineOptimizerProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        productDescription: '',
        targetAudience: '',
        campaignObjective: campaignObjectives[0],
        tone: toneOptions[0],
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<FacebookAdHeadline[]>([]);
    const [copiedHeadline, setCopiedHeadline] = useState<string | null>(null);

    const handleCopy = (headline: string) => {
        navigator.clipboard.writeText(headline);
        setCopiedHeadline(headline);
        setTimeout(() => setCopiedHeadline(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.productDescription.trim()) {
            setError('Product/Service Description is required.');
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
          *   **Product/Service Description:** \`${formData.productDescription}\`
          *   **Target Audience:** \`${formData.targetAudience || 'General Audience'}\`
          *   **Campaign Objective:** \`${formData.campaignObjective}\`
          *   **Tone of Voice:** \`${formData.tone}\`
        `;
        const fullPrompt = `${FB_AD_HEADLINE_PROMPT}\n\n${userInput}`;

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
                                headline: { type: Type.STRING },
                                score: { type: Type.INTEGER },
                                characterCount: { type: Type.INTEGER },
                                psychologicalTrigger: { type: Type.STRING },
                                reasoning: { type: Type.STRING },
                            },
                            required: ["headline", "score", "characterCount", "psychologicalTrigger", "reasoning"]
                        },
                    },
                },
            });

            const headlineResults = JSON.parse(response.text);
            setResults(headlineResults);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate headlines. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.productDescription.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Facebook Ad Headline Optimizer</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Generate high-converting headlines to maximize your Facebook ad performance.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div>
                        <label htmlFor="productDescription" className={labelClasses}>Product/Service Description <span className="text-red-500">*</span></label>
                        <textarea id="productDescription" name="productDescription" value={formData.productDescription} onChange={(e) => setFormData(p => ({...p, productDescription: e.target.value}))} className={formFieldClasses} required rows={3} placeholder="e.g., An online course that teaches digital marketing to beginners in 30 days."></textarea>
                    </div>
                    <div>
                        <label htmlFor="targetAudience" className={labelClasses}>Target Audience (Optional)</label>
                        <input type="text" id="targetAudience" name="targetAudience" value={formData.targetAudience} onChange={(e) => setFormData(p => ({...p, targetAudience: e.target.value}))} className={formFieldClasses} placeholder="e.g., Small business owners, aspiring marketers" />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="campaignObjective" className={labelClasses}>Campaign Objective</label>
                            <select id="campaignObjective" name="campaignObjective" value={formData.campaignObjective} onChange={(e) => setFormData(p => ({...p, campaignObjective: e.target.value}))} className={formFieldClasses}>
                                {campaignObjectives.map(type => <option key={type} value={type}>{type}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="tone" className={labelClasses}>Tone of Voice</label>
                             <select id="tone" name="tone" value={formData.tone} onChange={(e) => setFormData(p => ({...p, tone: e.target.value}))} className={formFieldClasses}>
                                {toneOptions.map(tone => <option key={tone} value={tone}>{tone}</option>)}
                            </select>
                        </div>
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                         {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Generating...' : 'Optimize Headlines'}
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
                            onCopy={() => handleCopy(result.headline)}
                            isCopied={copiedHeadline === result.headline}
                          />
                        ))}
                    </div>
                )}

                {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Ready to boost your campaign's CTR?</h3>
                        <p className="text-slate-500 mt-2">Fill out the form above to generate powerful Facebook ad headlines.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default FacebookAdHeadlineOptimizer;
