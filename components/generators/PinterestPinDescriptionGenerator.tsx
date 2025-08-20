
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { PinterestPinDescription } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const PINTEREST_PIN_DESC_PROMPT = `
**ROLE AND GOAL:**
You are "PinScribe AI," an expert Pinterest marketer and SEO copywriter. Your primary mission is to generate highly effective, keyword-rich Pinterest pin descriptions that drive clicks, saves, and outbound traffic.

**CONTEXT & BEST PRACTICES:**
- **Character Limit:** Descriptions can be up to 500 characters. Aim for 300-500 characters for optimal keyword inclusion.
- **SEO is Key:** The first sentence is the most important. It should contain the primary keyword and be compelling.
- **Keywords, not Stuffing:** Weave primary and secondary keywords naturally throughout the description.
- **User-Centric:** Write for the user first, search algorithm second. The description should be helpful and inspiring.
- **Call to Action (CTA):** Include a clear and gentle CTA (e.g., "Click the link to see more!", "Discover the full recipe on our blog.").
- **Hashtags:** Use 3-5 highly relevant, niche hashtags at the end. Avoid overly broad hashtags.

**TASK INSTRUCTIONS:**
1.  **Analyze User Inputs:** Deeply understand the **Pin Topic**, **Keywords**, and desired **Tone**.
2.  **Generate Variations:** Create 3-5 distinct description variations.
3.  **Craft Optimized Descriptions:** For each variation, you MUST provide:
    -   'description': A complete, formatted description (2-4 sentences) that includes a hook, details, and a CTA. Use line breaks (\\n) for readability.
    -   'hashtags': An array of 3-5 relevant, niche hashtags.
    -   'seoScore' (0-100): A rating of how well the description is optimized for Pinterest search.
    -   'characterCount': The total character count (must be under 500).
    -   'callToActionStrength': A rating ('Strong', 'Medium', 'Weak') of the CTA's effectiveness.

**INPUTS FROM USER:**
*   **Pin Topic/Image Description:** [User's Topic]
*   **Keywords:** [User's Keywords, comma-separated]
*   **Target Audience:** [User's Audience]
*   **Tone of Voice:** [User's Tone]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects, conforming to the specified schema.
`;

const toneOptions = ['Casual', 'Professional', 'Creative', 'Inspirational', 'Playful', 'Minimalist'];

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
        <p className="ml-4 text-slate-600">Generating Pin Descriptions...</p>
    </div>
);

interface ResultCardProps {
    result: PinterestPinDescription;
    onCopy: () => void;
    isCopied: boolean;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, onCopy, isCopied }) => (
    <div className="bg-white border border-slate-200 rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200">
        <div className="p-4">
            <h3 className="font-bold text-lg mb-2 text-slate-800">Generated Description</h3>
            <div className="bg-slate-50 p-3 rounded-md text-sm text-slate-700 whitespace-pre-line leading-relaxed max-h-60 overflow-y-auto">
                {result.description}
            </div>
            <div className="mt-3 flex flex-wrap gap-2 text-sm font-medium text-blue-600">
                {result.hashtags.map(tag => <span key={tag}>#{tag}</span>)}
            </div>
        </div>
        <div className="bg-slate-50 p-3 border-t border-slate-200 flex justify-between items-center">
             <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                <span className="font-semibold text-slate-600">SEO Score: <span className="text-green-600 font-bold">{result.seoScore}/100</span></span>
                <span className="font-semibold text-slate-600">CTA: <span className="font-bold">{result.callToActionStrength}</span></span>
                <span className="font-semibold text-slate-600">Chars: <span className="font-bold">{result.characterCount}</span></span>
            </div>
            <button onClick={onCopy} title="Copy Description & Hashtags" className="p-2 text-slate-500 hover:text-blue-600 rounded-full hover:bg-slate-200 transition-colors">
                 {isCopied ? (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                 ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                 )}
            </button>
        </div>
    </div>
);


// --- MAIN COMPONENT ---

interface PinterestPinDescriptionGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const PinterestPinDescriptionGenerator: React.FC<PinterestPinDescriptionGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        topic: '',
        keywords: '',
        audience: '',
        tone: 'Casual',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<PinterestPinDescription[]>([]);
    const [copiedDesc, setCopiedDesc] = useState<string | null>(null);

    const handleCopy = (desc: PinterestPinDescription) => {
        const textToCopy = `${desc.description}\n\n${desc.hashtags.map(h => `#${h}`).join(' ')}`;
        navigator.clipboard.writeText(textToCopy);
        setCopiedDesc(desc.description);
        setTimeout(() => setCopiedDesc(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.topic.trim() || !formData.keywords.trim()) {
            setError('Please fill out all required fields.');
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
          *   **Pin Topic/Image Description:** \`${formData.topic}\`
          *   **Keywords:** \`${formData.keywords}\`
          *   **Target Audience:** \`${formData.audience || 'General'}\`
          *   **Tone of Voice:** \`${formData.tone}\`
        `;
        const fullPrompt = `${PINTEREST_PIN_DESC_PROMPT}\n\n${userInput}`;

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
                                description: { type: Type.STRING },
                                hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
                                seoScore: { type: Type.INTEGER },
                                characterCount: { type: Type.INTEGER },
                                callToActionStrength: { type: Type.STRING, enum: ['Strong', 'Medium', 'Weak'] },
                            },
                            required: ["description", "hashtags", "seoScore", "characterCount", "callToActionStrength"]
                        },
                    },
                },
            });

            const descResults = JSON.parse(response.text);
            setResults(descResults);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate descriptions. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.topic.trim() || !formData.keywords.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Pinterest Pin Description Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Craft keyword-rich descriptions to get more clicks, saves, and traffic from Pinterest.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div>
                        <label htmlFor="topic" className={labelClasses}>Pin Topic / Image Description {requiredSpan}</label>
                        <textarea id="topic" name="topic" value={formData.topic} onChange={(e) => setFormData(p => ({...p, topic: e.target.value}))} className={formFieldClasses} required rows={3} placeholder="e.g., A step-by-step guide to creating a vertical herb garden on a balcony."></textarea>
                    </div>
                     <div>
                        <label htmlFor="keywords" className={labelClasses}>Keywords (comma-separated) {requiredSpan}</label>
                        <input type="text" id="keywords" name="keywords" value={formData.keywords} onChange={(e) => setFormData(p => ({...p, keywords: e.target.value}))} className={formFieldClasses} required placeholder="e.g., balcony garden, vertical gardening, small space gardening" />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="audience" className={labelClasses}>Target Audience (Optional)</label>
                            <input type="text" id="audience" name="audience" value={formData.audience} onChange={(e) => setFormData(p => ({...p, audience: e.target.value}))} className={formFieldClasses} placeholder="e.g., Apartment dwellers, DIY enthusiasts" />
                        </div>
                        <div>
                            <label htmlFor="tone" className={labelClasses}>Tone of Voice</label>
                             <select id="tone" name="tone" value={formData.tone} onChange={(e) => setFormData(p => ({...p, tone: e.target.value}))} className={formFieldClasses}>
                                {toneOptions.map(tone => <option key={tone} value={tone}>{tone}</option>)}
                            </select>
                        </div>
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-[#E60023] text-white font-bold py-3 px-4 rounded-md hover:bg-[#B8001C] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#E60023] disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                         {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Generating...' : 'Generate Pin Descriptions'}
                    </button>
                </form>
            </div>

            <div className="mt-12 max-w-4xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {!isLoading && results.length > 0 && (
                     <div className="space-y-6">
                      {results.map((result, index) => (
                          <ResultCard 
                            key={index} 
                            result={result}
                            onCopy={() => handleCopy(result)}
                            isCopied={copiedDesc === result.description}
                          />
                        ))}
                    </div>
                )}

                {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Ready to boost your Pins?</h3>
                        <p className="text-slate-500 mt-2">Fill out your Pin details above to get optimized descriptions.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default PinterestPinDescriptionGenerator;
