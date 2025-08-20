import React, { useState, useMemo } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { KeywordOpportunity } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const KEYWORD_OPPORTUNITY_PROMPT = `
**ROLE AND GOAL:**
You are an expert SEO Strategist specializing in identifying "sweet spot" keyword opportunities. Your goal is to analyze a topic and find keywords that have a favorable balance of high search demand and low competition.

**CONTEXT:**
A keyword opportunity is a search term with good search volume that isn't already dominated by high-authority competitors. These are often the best keywords for new content to target.

**TASK INSTRUCTIONS:**
1.  **Analyze the Topic:** Understand the user's primary topic and niche.
2.  **Generate Keywords:** Brainstorm 15-20 related keywords and long-tail phrases that represent potential content opportunities.
3.  **Provide SEO Insights:** For each keyword, you MUST provide:
    -   An estimated 'searchVolume' level ('Low', 'Medium', 'High').
    -   An estimated 'competition' level ('Low', 'Medium', 'High').
4.  **Calculate Opportunity Score:** Based on the volume and competition, calculate an 'opportunityScore' from 0 to 100.
    -   **Scoring Logic:** High volume + Low competition = High score (e.g., 85-100). High volume + High competition = Medium score (e.g., 40-60). Low volume + Low competition = Medium score (e.g., 50-70). Low volume + High competition = Low score (e.g., 0-30).
5.  **Provide Reasoning:** For each keyword, provide a brief 'reasoning' explaining why it has that opportunity score (e.g., "Targets a specific user need with moderate search interest and few comprehensive guides available.").

**INPUTS FROM USER:**
*   **Primary Topic:** [User's Primary Topic]
*   **Industry/Niche (Optional):** [User's Industry]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects. Each object must contain the 'term', its 'searchVolume', 'competition', 'opportunityScore', and 'reasoning'.
`;

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Finding Opportunities...</p>
    </div>
);

const getCompetitionBadgeColor = (competition: 'Low' | 'Medium' | 'High') => {
  switch (competition) {
    case 'Low': return 'bg-green-100 text-green-800';
    case 'Medium': return 'bg-yellow-100 text-yellow-800';
    case 'High': return 'bg-red-100 text-red-800';
    default: return 'bg-slate-100 text-slate-800';
  }
};

const OpportunityMeter: React.FC<{ score: number }> = ({ score }) => {
    const getScoreStyle = (s: number) => {
        if (s < 40) return { text: 'text-red-600', bg: 'bg-red-500' };
        if (s < 75) return { text: 'text-yellow-600', bg: 'bg-yellow-500' };
        return { text: 'text-green-600', bg: 'bg-green-500' };
    };
    const style = getScoreStyle(score);
    const widthPercentage = Math.max(5, score); // give it a min width

    return (
        <div className="w-full">
            <div className="flex justify-between items-center mb-1">
                <span className={`text-sm font-bold ${style.text}`}>Opportunity Score</span>
                <span className={`text-sm font-medium ${style.text}`}>{score}/100</span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2.5">
                <div className={`${style.bg} h-2.5 rounded-full transition-all duration-500`} style={{ width: `${widthPercentage}%` }}></div>
            </div>
        </div>
    );
};

const FaqAccordion: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => {
    const [isOpen, setIsOpen] = useState(false);
    return (
        <div className="border-b border-slate-200">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full text-left py-4 flex justify-between items-center text-slate-800 hover:text-blue-600 focus:outline-none"
            >
                <span className="font-medium">{title}</span>
                <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
            </button>
            {isOpen && <div className="pb-4 text-slate-600">{children}</div>}
        </div>
    );
};

// --- MAIN COMPONENT ---

interface KeywordOpportunityFinderProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const KeywordOpportunityFinder: React.FC<KeywordOpportunityFinderProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        primaryTopic: '',
        niche: '',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<KeywordOpportunity[]>([]);
    const [copiedKeyword, setCopiedKeyword] = useState<string | null>(null);
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

    const handleCopy = (term: string) => {
        navigator.clipboard.writeText(term);
        setCopiedKeyword(term);
        setTimeout(() => setCopiedKeyword(null), 2000);
    };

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
        setResults([]);

        const userInput = `
          **INPUTS FROM USER:**
          *   **Primary Topic:** \`${formData.primaryTopic}\`
          *   **Industry/Niche (Optional):** \`${formData.niche}\`
        `;
        const fullPrompt = `${KEYWORD_OPPORTUNITY_PROMPT}\n\n${userInput}`;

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
                                term: { type: Type.STRING },
                                searchVolume: { type: Type.STRING, enum: ['Low', 'Medium', 'High'] },
                                competition: { type: Type.STRING, enum: ['Low', 'Medium', 'High'] },
                                opportunityScore: { type: Type.INTEGER },
                                reasoning: { type: Type.STRING },
                            },
                            required: ["term", "searchVolume", "competition", "opportunityScore", "reasoning"]
                        },
                    },
                },
            });

            const opportunityResults = JSON.parse(response.text);
            setResults(opportunityResults);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to find opportunities. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const sortedResults = useMemo(() => {
        return [...results].sort((a, b) => {
            if (sortOrder === 'desc') {
                return b.opportunityScore - a.opportunityScore;
            }
            return a.opportunityScore - b.opportunityScore;
        });
    }, [results, sortOrder]);
    
    const isFormIncomplete = !formData.primaryTopic.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Keyword Opportunity Finder</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Discover "sweet spot" keywords with high demand and low competition.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="primaryTopic" className={labelClasses}>Primary Topic <span className="text-red-500">*</span></label>
                            <input type="text" id="primaryTopic" name="primaryTopic" value={formData.primaryTopic} onChange={(e) => setFormData({...formData, primaryTopic: e.target.value})} className={formFieldClasses} required placeholder="e.g., sustainable living" />
                        </div>
                        <div>
                            <label htmlFor="niche" className={labelClasses}>Industry / Niche (Optional)</label>
                            <input type="text" id="niche" name="niche" value={formData.niche} onChange={(e) => setFormData({...formData, niche: e.target.value})} className={formFieldClasses} placeholder="e.g., zero-waste lifestyle" />
                        </div>
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                        {isLoading ? ( <> <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div> Finding... </> ) : ( 'Find Opportunities' )}
                    </button>
                </form>
            </div>

            <div className="mt-12 max-w-5xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {!isLoading && results.length > 0 && (
                     <div className="space-y-4">
                        <div className="flex justify-end items-center">
                            <button onClick={() => setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')} className="text-sm font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1.5 transition-colors">
                                Sort by Score
                                {sortOrder === 'desc' ?
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M5.22 14.78a.75.75 0 001.06 0l7.22-7.22v5.69a.75.75 0 001.5 0v-7.5a.75.75 0 00-.75-.75h-7.5a.75.75 0 000 1.5h5.69l-7.22 7.22a.75.75 0 000 1.06z" clipRule="evenodd" /></svg> :
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M14.78 5.22a.75.75 0 00-1.06 0l-7.22 7.22v-5.69a.75.75 0 00-1.5 0v7.5a.75.75 0 00.75.75h7.5a.75.75 0 000-1.5h-5.69l7.22-7.22a.75.75 0 000-1.06z" clipRule="evenodd" /></svg>
                                }
                            </button>
                        </div>
                        {sortedResults.map((result, index) => (
                           <div key={index} className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
                               <div className="flex flex-col sm:flex-row justify-between sm:items-start gap-4">
                                   <div className="flex-grow">
                                       <div className="flex items-center gap-3">
                                            <button onClick={() => handleCopy(result.term)} title="Copy keyword" className="flex-shrink-0 p-1 text-slate-400 hover:text-blue-600 rounded-full hover:bg-slate-100 transition-colors">
                                                 {copiedKeyword === result.term ? (
                                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                                                 ) : (
                                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                                                 )}
                                            </button>
                                           <h3 className="text-lg font-semibold text-slate-800">{result.term}</h3>
                                       </div>
                                       <p className="text-sm text-slate-600 mt-2 sm:ml-8 pl-1">{result.reasoning}</p>
                                   </div>
                                   <div className="w-full sm:w-56 flex-shrink-0">
                                       <OpportunityMeter score={result.opportunityScore} />
                                       <div className="flex justify-between mt-2 text-xs">
                                           <span className="inline-flex items-center rounded-full px-2 py-1 font-medium bg-blue-100 text-blue-800">
                                               Volume: {result.searchVolume}
                                           </span>
                                           <span className={`inline-flex items-center rounded-full px-2 py-1 font-medium ${getCompetitionBadgeColor(result.competition)}`}>
                                               Competition: {result.competition}
                                           </span>
                                       </div>
                                   </div>
                               </div>
                           </div>
                        ))}
                    </div>
                )}

                {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-50 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Ready to find hidden gems?</h3>
                        <p className="text-slate-500 mt-2">Enter a topic above to discover high-potential keywords.</p>
                    </div>
                )}
            </div>
            
            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />

            <div className="mt-20 max-w-4xl mx-auto">
                 <h2 className="text-2xl font-bold text-slate-800 mb-4 text-center">Frequently Asked Questions</h2>
                 <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                    <FaqAccordion title="What is an 'Opportunity Score'?">
                        <p>The Opportunity Score is an AI-calculated metric (0-100) that balances search volume against competition. A high score represents the "sweet spot" for content creation: a keyword with a decent number of people searching for it, but without a ton of high-authority pages already dominating the search results.</p>
                    </FaqAccordion>
                     <FaqAccordion title="How should I use this tool in my workflow?">
                        <p>This tool is excellent for the beginning of your content planning process. Use it to brainstorm new article ideas or to find a specific, low-competition angle on a broader topic you want to write about. Focus on the keywords with the highest opportunity scores first.</p>
                    </FaqAccordion>
                 </div>
            </div>
        </ToolPageLayout>
    );
};

export default KeywordOpportunityFinder;