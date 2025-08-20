
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { TitleTagVariation } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const TITLE_TAG_PROMPT = `
**ROLE AND GOAL:**
You are an expert SEO and Conversion Rate Optimization (CRO) copywriter. Your primary goal is to generate a diverse set of compelling, optimized title tags for a given topic. You must employ various psychological and strategic angles to maximize both search visibility and click-through rate (CTR).

**STRATEGIES TO EMPLOY:**
You will generate titles based on these distinct strategies:
- **SEO-Optimized:** Keyword-first, clear, and concise (50-60 characters). The primary focus is search engine understanding.
- **Click-Worthy:** Uses psychological triggers like curiosity, urgency, or social proof to entice a click. May be slightly longer but more engaging.
- **Brand-Focused:** Incorporates the company name prominently to build brand recognition.
- **Local SEO:** Includes a location to target local search intent.
- **Long-Tail:** Highly specific title targeting a niche query.
- **Question-Based:** Poses a direct question that the content answers, ideal for voice search and featured snippets.
- **Number-Driven:** Uses numbers to frame the content as a listicle or data-backed piece.
- **Emotional:** Uses power words to evoke a strong emotional response (positive or negative).

**TASK INSTRUCTIONS:**
1.  **Analyze User Inputs:** Deeply analyze the user's **Topic**, **Keywords**, **Target Audience**, and **Business Info**.
2.  **Generate Variations:** Generate 8-10 title tag variations, ensuring you use a variety of the strategies listed above.
3.  **Provide Strategic Details for Each Title:**
    -   'title': The generated title tag.
    -   'strategy': The primary strategy used.
    -   'score' (0-100): An overall score rating the title's effectiveness for its stated strategy.
    -   'characterCount': The exact character count.
    -   'rationale': A brief explanation of why this title is effective for its strategy.

**INPUTS FROM USER:**
*   **Topic/Primary Keyword:** [User's Topic]
*   **Target Audience:** [User's Audience]
*   **Business Name (Optional):** [User's Business Name]
*   **Location (Optional):** [User's Location]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects, strictly conforming to the specified schema.
`;


const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Generating Title Variations...</p>
    </div>
);

interface ResultCardProps {
    result: TitleTagVariation;
    onCopy: () => void;
    isCopied: boolean;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, onCopy, isCopied }) => (
    <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow duration-200">
        <div className="flex justify-between items-start gap-3">
            <div className="flex-grow">
                <span className="text-xs font-bold bg-blue-100 text-blue-800 px-2 py-1 rounded-full">{result.strategy}</span>
                <h3 className="text-lg font-semibold text-slate-800 mt-2">{result.title}</h3>
                <p className="text-sm text-slate-500 mt-2">{result.rationale}</p>
            </div>
            <div className="flex-shrink-0 flex flex-col items-center gap-2">
                 <div className="text-2xl font-bold text-green-600">{result.score} <span className="text-sm font-normal text-slate-500">/ 100</span></div>
                <button onClick={onCopy} title="Copy Title" className="p-2 text-slate-400 hover:text-blue-600 rounded-full hover:bg-slate-100 transition-colors">
                     {isCopied ? (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                     ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                     )}
                </button>
            </div>
        </div>
    </div>
);


const SERPPreview: React.FC<{ title: string; description: string, url: string }> = ({ title, description, url }) => (
    <div className="font-sans">
        <div>
            <span className="text-sm text-[#202124]">{url}</span>
        </div>
        <h3 className="text-xl text-[#1a0dab] hover:underline cursor-pointer pt-1 truncate">{title}</h3>
        <p className="text-sm text-[#4d5156] pt-1 line-clamp-2">{description}</p>
    </div>
);

interface TitleTagVariationsGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const TitleTagVariationsGenerator: React.FC<TitleTagVariationsGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        topic: '',
        audience: '',
        businessName: '',
        location: '',
        description: ''
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<TitleTagVariation[]>([]);
    const [copiedTitle, setCopiedTitle] = useState<string | null>(null);

    const handleCopy = (title: string) => {
        navigator.clipboard.writeText(title);
        setCopiedTitle(title);
        setTimeout(() => setCopiedTitle(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.topic.trim()) {
            setError('Topic/Primary Keyword is a required field.');
            return;
        }

        if (!apiKey) {
            setError('API Key not found. Please set your Gemini API Key in the settings.');
            return;
        }

        setIsLoading(true);
        setError(null);
        setResults([]);

        const userInput = `**INPUTS FROM USER:**
*   **Topic/Primary Keyword:** \`${formData.topic}\`
*   **Target Audience:** \`${formData.audience || 'General Audience'}\`
*   **Business Name (Optional):** \`${formData.businessName}\`
*   **Location (Optional):** \`${formData.location}\``;

        const fullPrompt = `${TITLE_TAG_PROMPT}\n\n${userInput}`;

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
                                title: { type: Type.STRING },
                                strategy: { type: Type.STRING },
                                score: { type: Type.INTEGER },
                                characterCount: { type: Type.INTEGER },
                                rationale: { type: Type.STRING },
                            },
                        },
                    },
                },
            });

            const variations = JSON.parse(response.text);
            setResults(variations);

        } catch (err) {
            console.error(err);
            setError(`Failed to generate variations. Please check your API key and try again. Details: ${err instanceof Error ? err.message : 'Unknown error'}`);
        } finally {
            setIsLoading(false);
        }
    };

    const isFormIncomplete = !formData.topic.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Title Tag Variations Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Generate multiple title options for A/B testing with a real-time SERP preview.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div>
                    <form onSubmit={handleSubmit} className="space-y-4 bg-white p-6 rounded-xl border border-slate-200 shadow-lg sticky top-24">
                        <h2 className="text-xl font-bold text-slate-800">Your Content Details</h2>
                        <div>
                            <label htmlFor="topic" className={labelClasses}>Topic / Primary Keyword <span className="text-red-500">*</span></label>
                            <input type="text" id="topic" name="topic" value={formData.topic} onChange={e => setFormData(p => ({ ...p, topic: e.target.value }))} className={formFieldClasses} required placeholder="e.g., how to start a podcast" />
                        </div>
                        <div>
                            <label htmlFor="description" className={labelClasses}>Meta Description (for preview)</label>
                            <textarea id="description" name="description" value={formData.description} onChange={e => setFormData(p => ({ ...p, description: e.target.value }))} className={formFieldClasses} rows={3} placeholder="Learn how to start a podcast from scratch..."></textarea>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="audience" className={labelClasses}>Target Audience</label>
                                <input type="text" id="audience" name="audience" value={formData.audience} onChange={e => setFormData(p => ({ ...p, audience: e.target.value }))} className={formFieldClasses} placeholder="e.g., content creators" />
                            </div>
                            <div>
                                <label htmlFor="businessName" className={labelClasses}>Business Name</label>
                                <input type="text" id="businessName" name="businessName" value={formData.businessName} onChange={e => setFormData(p => ({ ...p, businessName: e.target.value }))} className={formFieldClasses} placeholder="e.g., PodMaster" />
                            </div>
                        </div>
                        <div>
                            <label htmlFor="location" className={labelClasses}>Location</label>
                            <input type="text" id="location" name="location" value={formData.location} onChange={e => setFormData(p => ({ ...p, location: e.target.value }))} className={formFieldClasses} placeholder="e.g., Austin, TX" />
                        </div>
                        <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all">
                            {isLoading ? 'Generating...' : 'Generate Title Variations'}
                        </button>
                    </form>
                </div>
                
                <div>
                    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg sticky top-24">
                        <h2 className="text-xl font-bold text-slate-800 mb-4">SERP Preview</h2>
                        <SERPPreview 
                            title={results[0]?.title || formData.topic || "Your Title Will Appear Here"}
                            description={formData.description || "Your meta description will appear here. This helps visualize how the title tag looks in a real search result snippet on Google."}
                            url={`https://yourwebsite.com/${(formData.topic || 'your-url-slug').toLowerCase().replace(/\s+/g, '-')}`}
                        />
                    </div>
                </div>
            </div>

            <div className="mt-12 max-w-5xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {!isLoading && results.length > 0 && (
                    <div className="space-y-4">
                        {results.map((result) => (
                             <ResultCard 
                                key={result.title}
                                result={result}
                                onCopy={() => handleCopy(result.title)}
                                isCopied={copiedTitle === result.title}
                            />
                        ))}
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default TitleTagVariationsGenerator;
