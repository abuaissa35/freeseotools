import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { TopicCluster, ClusterTopic } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const TOPIC_CLUSTER_PROMPT = `
**ROLE AND GOAL:**
You are an expert SEO and Content Strategist specializing in the topic cluster model. Your task is to take a broad topic and map out a complete pillar and cluster content strategy.

**CONTEXT:**
The topic cluster model consists of a central "pillar page" covering a broad topic, linked to and from multiple "cluster pages" that each cover a related sub-topic in depth.

**TASK INSTRUCTIONS:**
1.  **Analyze the Core Topic:** Deeply understand the user's main topic.
2.  **Define the Pillar Page:** Generate one strong, comprehensive 'pillarTopic' title that can serve as the main hub for the content. It should be a definitive guide (e.g., "The Ultimate Guide to [Topic]").
3.  **Generate Cluster Content Ideas:** Brainstorm 15-20 specific 'clusterTopics' that support the pillar.
4.  **Provide Strategic Details for Each Cluster Topic:**
    -   A specific 'title' for the article.
    -   A suggested 'contentType' from ('Blog Post', 'Guide', 'Infographic', 'Video', 'Case Study').
    -   The primary 'searchIntent' from ('Informational', 'Commercial', 'Navigational', 'Transactional').

**INPUTS FROM USER:**
*   **Primary Topic/Seed Keyword:** [User's Primary Topic]
*   **Industry/Niche (Optional):** [User's Industry]
*   **Target Audience (Optional):** [User's Target Audience]

**OUTPUT FORMAT:**
You MUST provide your response as a single JSON object. This object represents one complete topic cluster and must contain the 'pillarTopic' (a string) and an array of 'clusterTopics' objects, which in turn contain 'title', 'contentType', and 'searchIntent'.
`;

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Building Your Strategy...</p>
    </div>
);

const getIntentStyle = (intent: ClusterTopic['searchIntent']) => {
  switch (intent) {
    case 'Informational': return 'bg-sky-100 text-sky-800';
    case 'Commercial': return 'bg-purple-100 text-purple-800';
    case 'Navigational': return 'bg-indigo-100 text-indigo-800';
    case 'Transactional': return 'bg-rose-100 text-rose-800';
    default: return 'bg-slate-100 text-slate-800';
  }
};

const getContentTypeIcon = (type: ClusterTopic['contentType']) => {
    switch(type) {
        case 'Blog Post': return 'fa-solid fa-pen-alt';
        case 'Guide': return 'fa-solid fa-book-open';
        case 'Infographic': return 'fa-solid fa-chart-pie';
        case 'Video': return 'fa-solid fa-video';
        case 'Case Study': return 'fa-solid fa-file-alt';
        default: return 'fa-solid fa-file';
    }
}

// --- MAIN COMPONENT ---

interface TopicClusterPlannerProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const TopicClusterPlanner: React.FC<TopicClusterPlannerProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        primaryTopic: '',
        industry: '',
        targetAudience: '',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<TopicCluster | null>(null);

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
          *   **Primary Topic/Seed Keyword:** \`${formData.primaryTopic}\`
          *   **Industry/Niche (Optional):** \`${formData.industry}\`
          *   **Target Audience (Optional):** \`${formData.targetAudience}\`
        `;
        const fullPrompt = `${TOPIC_CLUSTER_PROMPT}\n\n${userInput}`;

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
                            pillarTopic: { type: Type.STRING },
                            clusterTopics: {
                                type: Type.ARRAY,
                                items: {
                                    type: Type.OBJECT,
                                    properties: {
                                        title: { type: Type.STRING },
                                        contentType: { type: Type.STRING },
                                        searchIntent: { type: Type.STRING },
                                    },
                                    required: ["title", "contentType", "searchIntent"]
                                }
                            }
                        },
                        required: ["pillarTopic", "clusterTopics"]
                    },
                },
            });

            const clusterResult = JSON.parse(response.text);
            setResults(clusterResult);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to create topic cluster. Please check your API key and try again. Details: ${errorMessage}`);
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
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Topic Cluster Planner</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Build a powerful pillar content strategy to establish topical authority and boost your SEO.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div>
                        <label htmlFor="primaryTopic" className={labelClasses}>Primary Topic / Seed Keyword <span className="text-red-500">*</span></label>
                        <input type="text" id="primaryTopic" name="primaryTopic" value={formData.primaryTopic} onChange={(e) => setFormData(p => ({...p, primaryTopic: e.target.value}))} className={formFieldClasses} required placeholder="e.g., Content Marketing, Indoor Gardening" />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="industry" className={labelClasses}>Industry / Niche (Optional)</label>
                            <input type="text" id="industry" name="industry" value={formData.industry} onChange={(e) => setFormData(p => ({...p, industry: e.target.value}))} className={formFieldClasses} placeholder="e.g., B2B SaaS, Home & Lifestyle" />
                        </div>
                        <div>
                            <label htmlFor="targetAudience" className={labelClasses}>Target Audience (Optional)</label>
                             <input type="text" id="targetAudience" name="targetAudience" value={formData.targetAudience} onChange={(e) => setFormData(p => ({...p, targetAudience: e.target.value}))} className={formFieldClasses} placeholder="e.g., Marketing Managers, Apartment Dwellers" />
                        </div>
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                         {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Planning Strategy...' : 'Plan Topic Cluster'}
                    </button>
                </form>
            </div>

            <div className="mt-12 max-w-6xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {results && (
                    <div className="space-y-8">
                        {/* Pillar Topic */}
                        <div className="bg-white p-6 rounded-xl border-2 border-blue-500 shadow-2xl text-center">
                            <h2 className="text-sm font-bold text-blue-600 uppercase tracking-wider">Pillar Page</h2>
                            <p className="mt-2 text-3xl font-extrabold text-slate-900">{results.pillarTopic}</p>
                        </div>

                        {/* Cluster Topics */}
                        <div>
                             <h3 className="text-2xl font-bold text-slate-800 text-center mb-6">Supporting Cluster Topics</h3>
                             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {results.clusterTopics.map((topic, index) => (
                                    <div key={index} className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm h-full flex flex-col justify-between">
                                        <p className="font-semibold text-slate-800">{topic.title}</p>
                                        <div className="mt-3 flex items-center justify-between text-xs">
                                             <span className={`font-bold px-2 py-1 rounded-full ${getIntentStyle(topic.searchIntent)}`}>
                                                {topic.searchIntent}
                                            </span>
                                             <span className="font-medium px-2 py-1 rounded-full bg-slate-100 text-slate-700 flex items-center gap-1.5">
                                                <i className={`${getContentTypeIcon(topic.contentType)}`}></i>
                                                {topic.contentType}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {!isLoading && !results && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Ready to build your content empire?</h3>
                        <p className="text-slate-500 mt-2">Enter your core topic above to generate a complete pillar and cluster strategy.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />

        </ToolPageLayout>
    );
};

export default TopicClusterPlanner;