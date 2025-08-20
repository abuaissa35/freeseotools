
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { LinkedInPost } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const LINKEDIN_POST_PROMPT = `
**ROLE AND GOAL:**
You are "ProLink AI," an expert LinkedIn copywriter and personal branding strategist. Your mission is to generate professional, engaging, and SEO-optimized LinkedIn posts that establish authority, encourage meaningful discussion, and maximize professional reach.

**CONTEXT & BEST PRACTICES:**
- **Strong Hook:** The first 2-3 lines are critical. They must be compelling enough to make users click "see more."
- **Readability:** Use short paragraphs (1-3 sentences) and ample white space. Emojis can be used sparingly for emphasis.
- **Value-Driven:** The post must provide value, whether it's an insight, a lesson, a question, or a useful resource.
- **Hashtags:** Use 3-5 relevant hashtags that mix broader industry terms with niche topics.
- **Call to Action (CTA):** End with a clear question or prompt to encourage comments and discussion.

**TASK INSTRUCTIONS:**
1.  **Analyze User Inputs:** Deeply understand the user's **Topic**, **Target Audience**, **Post Goal**, and desired **Tone**.
2.  **Generate Variations:** Create 3-5 distinct post variations.
3.  **Craft Optimized Posts:** For each variation, you MUST provide:
    -   'postText': The full post copy, formatted with line breaks (\\n) for readability.
    -   'hashtags': An array of 3-5 relevant hashtags.
    -   'engagementScore' (0-100): A rating of the post's potential to generate likes, comments, and shares.
    -   'readabilityLevel': A simple description of the content's readability (e.g., "Easy to Read", "Professional").
    -   'hookStrength': A rating ('Strong', 'Medium', 'Weak') of the opening lines.

**INPUTS FROM USER:**
*   **Topic/Content Idea:** [User's Topic]
*   **Target Audience:** [User's Audience]
*   **Post Goal:** [User's Goal]
*   **Tone of Voice:** [User's Tone]
*   **Call to Action (Optional):** [User's CTA]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects, conforming to the specified schema.
`;

const postGoals = ['Brand Awareness', 'Lead Generation', 'Thought Leadership', 'Engagement'];
const toneOptions = ['Professional', 'Casual', 'Authoritative', 'Inspirational', 'Storytelling', 'Data-Driven'];

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Generating Posts...</p>
    </div>
);

interface ResultCardProps {
    result: LinkedInPost;
    onCopy: () => void;
    isCopied: boolean;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, onCopy, isCopied }) => (
    <div className="bg-white border border-slate-200 rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200">
        <div className="p-4">
            <h3 className="font-bold text-lg mb-2 text-slate-800">Generated Post</h3>
            <div className="bg-slate-50 p-3 rounded-md text-sm text-slate-700 whitespace-pre-line leading-relaxed max-h-72 overflow-y-auto">
                {result.postText}
            </div>
            <div className="mt-3 flex flex-wrap gap-2 text-sm text-blue-700 font-medium">
                {result.hashtags.map(tag => <span key={tag}>#{tag}</span>)}
            </div>
        </div>
        <div className="bg-slate-50 p-3 border-t border-slate-200 flex justify-between items-center">
             <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                <span className="font-semibold text-slate-600">Engagement Score: <span className="text-green-600 font-bold">{result.engagementScore}/100</span></span>
                <span className="font-semibold text-slate-600">Readability: <span className="font-bold">{result.readabilityLevel}</span></span>
                <span className="font-semibold text-slate-600">Hook Strength: <span className="font-bold">{result.hookStrength}</span></span>
            </div>
            <button onClick={onCopy} title="Copy Post & Hashtags" className="p-2 text-slate-500 hover:text-blue-600 rounded-full hover:bg-slate-200 transition-colors">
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

interface LinkedInPostSEOToolProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const LinkedInPostSEOTool: React.FC<LinkedInPostSEOToolProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        topic: '',
        audience: '',
        goal: postGoals[0],
        tone: toneOptions[0],
        cta: '',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<LinkedInPost[]>([]);
    const [copiedPost, setCopiedPost] = useState<string | null>(null);

    const handleCopy = (post: LinkedInPost) => {
        const textToCopy = `${post.postText}\n\n${post.hashtags.map(h => `#${h}`).join(' ')}`;
        navigator.clipboard.writeText(textToCopy);
        setCopiedPost(post.postText);
        setTimeout(() => setCopiedPost(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.topic.trim()) {
            setError('Topic/Content Idea is a required field.');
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
          *   **Topic/Content Idea:** \`${formData.topic}\`
          *   **Target Audience:** \`${formData.audience || 'General professionals in the industry'}\`
          *   **Post Goal:** \`${formData.goal}\`
          *   **Tone of Voice:** \`${formData.tone}\`
          *   **Call to Action (Optional):** \`${formData.cta}\`
        `;
        const fullPrompt = `${LINKEDIN_POST_PROMPT}\n\n${userInput}`;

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
                                postText: { type: Type.STRING },
                                hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
                                engagementScore: { type: Type.INTEGER },
                                readabilityLevel: { type: Type.STRING },
                                hookStrength: { type: Type.STRING, enum: ['Strong', 'Medium', 'Weak'] },
                            },
                            required: ["postText", "hashtags", "engagementScore", "readabilityLevel", "hookStrength"]
                        },
                    },
                },
            });

            const postResults = JSON.parse(response.text);
            setResults(postResults);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate posts. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.topic.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">LinkedIn Post SEO Tool</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Optimize your LinkedIn posts for professional reach, engagement, and authority.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div>
                        <label htmlFor="topic" className={labelClasses}>Topic / Content Idea {requiredSpan}</label>
                        <textarea id="topic" name="topic" value={formData.topic} onChange={(e) => setFormData(p => ({...p, topic: e.target.value}))} className={formFieldClasses} required rows={3} placeholder="e.g., The importance of emotional intelligence in leadership roles."></textarea>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                         <div>
                            <label htmlFor="audience" className={labelClasses}>Target Audience</label>
                            <input type="text" id="audience" name="audience" value={formData.audience} onChange={(e) => setFormData(p => ({...p, audience: e.target.value}))} className={formFieldClasses} placeholder="e.g., C-level executives, HR managers" />
                        </div>
                        <div>
                            <label htmlFor="goal" className={labelClasses}>Post Goal</label>
                            <select id="goal" name="goal" value={formData.goal} onChange={(e) => setFormData(p => ({...p, goal: e.target.value}))} className={formFieldClasses}>
                                {postGoals.map(type => <option key={type} value={type}>{type}</option>)}
                            </select>
                        </div>
                    </div>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="tone" className={labelClasses}>Tone of Voice</label>
                             <select id="tone" name="tone" value={formData.tone} onChange={(e) => setFormData(p => ({...p, tone: e.target.value}))} className={formFieldClasses}>
                                {toneOptions.map(tone => <option key={tone} value={tone}>{tone}</option>)}
                            </select>
                        </div>
                        <div>
                           <label htmlFor="cta" className={labelClasses}>Call to Action (Optional)</label>
                           <input type="text" id="cta" name="cta" value={formData.cta} onChange={(e) => setFormData(p => ({...p, cta: e.target.value}))} className={formFieldClasses} placeholder="e.g., What are your thoughts?" />
                        </div>
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-[#0A66C2] text-white font-bold py-3 px-4 rounded-md hover:bg-[#004182] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#0A66C2] disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                         {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Generating...' : 'Generate LinkedIn Posts'}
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
                            isCopied={copiedPost === result.postText}
                          />
                        ))}
                    </div>
                )}

                {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Ready to build your professional brand?</h3>
                        <p className="text-slate-500 mt-2">Fill out the form above to generate optimized posts for LinkedIn.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default LinkedInPostSEOTool;
