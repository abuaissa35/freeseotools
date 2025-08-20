import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { ContentBrief, OutlineItem } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const CONTENT_BRIEF_PROMPT = `
**ROLE AND GOAL:**
You are "BriefGenius AI," an expert Content Strategist and SEO Manager. Your goal is to generate a comprehensive, actionable, and SEO-optimized content brief based on a user's inputs. This brief should serve as a complete blueprint for a writer to create a high-quality piece of content that ranks well and resonates with the target audience.

**CONTEXT:**
A content brief is a critical document that aligns content creation with strategic goals. It ensures the writer understands the topic, audience, keywords, structure, and SEO requirements before writing a single word.

**TASK INSTRUCTIONS:**
1.  **Analyze Inputs:** Deeply analyze the user's **Primary Topic**, **Target Audience**, and **Primary Goal**.
2.  **Generate a Compelling Title:** Create an SEO-friendly working 'title' for the content piece.
3.  **Develop a Target Audience Persona:** Based on the user's input, create a more detailed 'persona' and list 2-3 specific 'painPoints' this content should address.
4.  **Formulate a Keyword Strategy:**
    -   Identify 2-3 'primaryKeywords' that are the main focus.
    -   Suggest 4-6 'secondaryKeywords' that are closely related variations.
    -   Provide 5-8 'lsiKeywords' (Latent Semantic Indexing) that are topically relevant to build authority.
5.  **Create a Detailed Content Outline:**
    -   Generate a logical structure for the content using H2 and H3 headings.
    -   For each heading, provide 3-5 bulleted 'keyPoints' that the writer should cover.
    -   The outline should include an introduction, several main body sections, and a conclusion.
6.  **Generate an SEO Checklist:**
    -   Create a list of 5-7 essential on-page SEO 'tasks' for the writer to follow.
    -   Each task should be clear and actionable. The 'completed' status should always be \`false\`.

**INPUTS FROM USER:**
*   **Primary Topic:** [User's Primary Topic]
*   **Target Audience:** [User's Target Audience]
*   **Primary Goal:** [User's Primary Goal]

**OUTPUT FORMAT:**
You MUST provide your response as a single JSON object that strictly conforms to the specified schema.
`;


// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Creating Your Brief...</p>
    </div>
);

const OutlineItemDisplay: React.FC<{ item: OutlineItem }> = ({ item }) => {
    const isH2 = item.heading.toLowerCase().startsWith('h2');
    return (
        <div className={isH2 ? 'ml-0' : 'ml-6'}>
            <h3 className={`font-bold mt-3 ${isH2 ? 'text-lg text-slate-800' : 'text-md text-slate-700'}`}>{item.heading}</h3>
            <ul className="list-disc list-inside mt-2 space-y-1 text-slate-600 pl-4">
                {item.keyPoints.map((point, i) => <li key={i}>{point}</li>)}
            </ul>
        </div>
    );
};

const Section: React.FC<{ title: string; icon: React.ReactNode; children: React.ReactNode }> = ({ title, icon, children }) => (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
        <h2 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-3">
            <span className="flex-shrink-0 bg-blue-100 text-blue-600 rounded-full p-2 w-10 h-10 flex items-center justify-center">
                {icon}
            </span>
            <span>{title}</span>
        </h2>
        {children}
    </div>
);


// --- MAIN COMPONENT ---

interface ContentBriefCreatorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const ContentBriefCreator: React.FC<ContentBriefCreatorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        primaryTopic: '',
        targetAudience: '',
        primaryGoal: 'Drive Organic Traffic',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<ContentBrief | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.primaryTopic.trim()) {
            setError('Primary Topic is a required field.');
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
          *   **Primary Topic:** \`${formData.primaryTopic}\`
          *   **Target Audience:** \`${formData.targetAudience || 'General Audience'}\`
          *   **Primary Goal:** \`${formData.primaryGoal}\`
        `;
        const fullPrompt = `${CONTENT_BRIEF_PROMPT}\n\n${userInput}`;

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
                            title: { type: Type.STRING },
                            targetAudience: {
                                type: Type.OBJECT,
                                properties: {
                                    persona: { type: Type.STRING },
                                    painPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
                                }, required: ["persona", "painPoints"]
                            },
                            primaryGoal: { type: Type.STRING },
                            keywordStrategy: {
                                type: Type.OBJECT,
                                properties: {
                                    primaryKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
                                    secondaryKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
                                    lsiKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
                                }, required: ["primaryKeywords", "secondaryKeywords", "lsiKeywords"]
                            },
                            contentOutline: {
                                type: Type.ARRAY,
                                items: {
                                    type: Type.OBJECT,
                                    properties: {
                                        heading: { type: Type.STRING },
                                        keyPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
                                    }, required: ["heading", "keyPoints"]
                                }
                            },
                            seoChecklist: {
                                type: Type.ARRAY,
                                items: {
                                    type: Type.OBJECT,
                                    properties: {
                                        task: { type: Type.STRING },
                                        completed: { type: Type.BOOLEAN },
                                    }, required: ["task", "completed"]
                                }
                            }
                        },
                        required: ["title", "targetAudience", "primaryGoal", "keywordStrategy", "contentOutline", "seoChecklist"]
                    },
                },
            });

            const briefResult = JSON.parse(response.text);
            setResults(briefResult);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to create brief. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.primaryTopic.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Content Brief Creator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Generate a complete blueprint for your writers to create perfectly optimized content.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-1">
                    <form onSubmit={handleSubmit} className="sticky top-24 space-y-6 bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <div>
                            <label htmlFor="primaryTopic" className={labelClasses}>Primary Topic <span className="text-red-500">*</span></label>
                            <input type="text" id="primaryTopic" name="primaryTopic" value={formData.primaryTopic} onChange={(e) => setFormData(p => ({...p, primaryTopic: e.target.value}))} className={formFieldClasses} required placeholder="e.g., The benefits of intermittent fasting" />
                        </div>
                         <div>
                            <label htmlFor="targetAudience" className={labelClasses}>Target Audience (Optional)</label>
                            <input type="text" id="targetAudience" name="targetAudience" value={formData.targetAudience} onChange={(e) => setFormData(p => ({...p, targetAudience: e.target.value}))} className={formFieldClasses} placeholder="e.g., Fitness enthusiasts over 30" />
                        </div>
                        <div>
                            <label htmlFor="primaryGoal" className={labelClasses}>Primary Goal</label>
                             <select id="primaryGoal" name="primaryGoal" value={formData.primaryGoal} onChange={(e) => setFormData(p => ({...p, primaryGoal: e.target.value}))} className={formFieldClasses}>
                                <option>Drive Organic Traffic</option>
                                <option>Generate Leads</option>
                                <option>Increase Brand Awareness</option>
                                <option>Educate Customers</option>
                            </select>
                        </div>
                        <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                             {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                            {isLoading ? 'Creating Brief...' : 'Create Content Brief'}
                        </button>
                    </form>
                </div>

                <div className="lg:col-span-2">
                    {isLoading && <Loader />}
                    {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                    
                    {results && (
                         <div className="space-y-6">
                            <Section title="Working Title" icon={<i className="fa-solid fa-heading"></i>}>
                                <h3 className="text-2xl font-bold text-slate-800">{results.title}</h3>
                            </Section>
                             <Section title="Target Audience & Goal" icon={<i className="fa-solid fa-users"></i>}>
                                 <h4 className="font-semibold text-slate-800">Persona: {results.targetAudience.persona}</h4>
                                 <p className="text-sm text-slate-600 mt-2 mb-3">This content should address the following pain points:</p>
                                 <ul className="list-disc list-inside space-y-1 text-sm text-slate-600">
                                     {results.targetAudience.painPoints.map((point, i) => <li key={i}>{point}</li>)}
                                 </ul>
                                 <p className="mt-4 text-sm font-semibold text-slate-800">Primary Goal: <span className="font-normal text-slate-600">{results.primaryGoal}</span></p>
                             </Section>
                             <Section title="Keyword Strategy" icon={<i className="fa-solid fa-key"></i>}>
                                 <div>
                                     <h4 className="font-semibold text-slate-800 mb-2">Primary Keywords</h4>
                                     <div className="flex flex-wrap gap-2">
                                         {results.keywordStrategy.primaryKeywords.map(kw => <span key={kw} className="bg-green-100 text-green-800 font-bold px-2 py-1 text-sm rounded-md">{kw}</span>)}
                                     </div>
                                 </div>
                                 <div className="mt-4">
                                     <h4 className="font-semibold text-slate-800 mb-2">Secondary Keywords</h4>
                                     <div className="flex flex-wrap gap-2">
                                         {results.keywordStrategy.secondaryKeywords.map(kw => <span key={kw} className="bg-yellow-100 text-yellow-800 font-medium px-2 py-1 text-xs rounded-md">{kw}</span>)}
                                     </div>
                                 </div>
                                  <div className="mt-4">
                                     <h4 className="font-semibold text-slate-800 mb-2">LSI & Topical Keywords</h4>
                                     <div className="flex flex-wrap gap-2">
                                         {results.keywordStrategy.lsiKeywords.map(kw => <span key={kw} className="bg-sky-100 text-sky-800 font-medium px-2 py-1 text-xs rounded-md">{kw}</span>)}
                                     </div>
                                 </div>
                             </Section>
                            <Section title="Content Outline" icon={<i className="fa-solid fa-list-check"></i>}>
                                {results.contentOutline.map((item, i) => <OutlineItemDisplay key={i} item={item} />)}
                            </Section>
                            <Section title="On-Page SEO Checklist" icon={<i className="fa-solid fa-check-double"></i>}>
                                <div className="space-y-3">
                                    {results.seoChecklist.map((item, i) => (
                                        <label key={i} className="flex items-center gap-3 cursor-pointer group">
                                            <input type="checkbox" className="h-5 w-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
                                            <span className="text-slate-700 group-hover:text-blue-600 transition">{item.task}</span>
                                        </label>
                                    ))}
                                </div>
                            </Section>
                        </div>
                    )}

                    {!isLoading && !results && !error && (
                        <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200 sticky top-24">
                            <h3 className="text-xl font-medium text-slate-700">Your content blueprint awaits.</h3>
                            <p className="text-slate-500 mt-2">Fill out the form on the left to generate a complete content brief.</p>
                        </div>
                    )}
                </div>
            </div>
        </ToolPageLayout>
    );
};

export default ContentBriefCreator;