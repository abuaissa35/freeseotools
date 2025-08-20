import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { SeasonalKeywordCategory } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const SEASONAL_KEYWORDS_PROMPT = `
**ROLE AND GOAL:**
You are an expert SEO and Seasonal Trend Analyst. Your goal is to generate a list of seasonal keywords based on a primary topic and a specific holiday, season, or event. The keywords should help marketers and content creators plan their campaigns around peak interest times.

**CONTEXT:**
Seasonal keywords see a surge in search interest during specific times of the year. Capitalizing on these trends is crucial for e-commerce, travel, and content marketing.

**TASK INSTRUCTIONS:**
1.  **Analyze Inputs:** Combine the user's primary topic with the selected season/holiday to brainstorm relevant search queries.
2.  **Generate Variations:** Create 20-30 relevant keyword variations.
3.  **Group Logically:** Organize these keywords into logical categories that reflect user intent. Examples: "Gift Ideas", "Seasonal Activities", "Promotional Queries", "DIY & Recipes", "Travel & Destinations".
4.  **Provide SEO Insights:** For each keyword, you MUST provide:
    -   An estimated 'searchVolume' level ('Low', 'Medium', 'High').
    -   An estimated 'competition' level ('Low', 'Medium', 'High').
    -   The 'peakMonth' for the keyword's popularity (e.g., "December", "June-August", "Late October"). This is critical.
5.  **Consider Topic Context:** The generated keywords must make sense for the primary topic. For example, for "knitting" and "Summer", you might suggest "lightweight summer yarn for knitting" or "knitted beach cover-up patterns".

**INPUTS FROM USER:**
*   **Primary Topic:** [User's Primary Topic]
*   **Season/Holiday:** [User's Selected Season/Holiday]
*   **Industry/Niche (Optional):** [User's Industry]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects. Each object represents a category and must contain a 'categoryName' and an array of 'keywords'. Each keyword object must contain the 'term', its 'searchVolume', its 'competition', and its 'peakMonth'.
`;

const seasonsAndHolidays = [
    'Winter (Dec-Feb)', 'Spring (Mar-May)', 'Summer (Jun-Aug)', 'Fall (Sep-Nov)',
    'New Year\'s', 'Valentine\'s Day', 'St. Patrick\'s Day', 'Easter',
    'Mother\'s Day', 'Father\'s Day', '4th of July', 'Back to School',
    'Halloween', 'Thanksgiving', 'Black Friday', 'Cyber Monday', 'Christmas'
];

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Finding Seasonal Keywords...</p>
    </div>
);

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

const getCompetitionBadgeColor = (competition: 'Low' | 'Medium' | 'High') => {
  switch (competition) {
    case 'Low': return 'bg-green-100 text-green-800';
    case 'Medium': return 'bg-yellow-100 text-yellow-800';
    case 'High': return 'bg-red-100 text-red-800';
    default: return 'bg-slate-100 text-slate-800';
  }
};

// --- MAIN COMPONENT ---

interface SeasonalKeywordsGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const SeasonalKeywordsGenerator: React.FC<SeasonalKeywordsGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        primaryTopic: '',
        season: seasonsAndHolidays[0],
        industry: '',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<SeasonalKeywordCategory[]>([]);
    const [copiedKeyword, setCopiedKeyword] = useState<string | null>(null);

    const handleCopy = (term: string, isAll = false, keywords: { term: string }[] = []) => {
        const textToCopy = isAll ? keywords.map(k => k.term).join('\n') : term;
        navigator.clipboard.writeText(textToCopy);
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
          *   **Season/Holiday:** \`${formData.season}\`
          *   **Industry/Niche (Optional):** \`${formData.industry}\`
        `;
        const fullPrompt = `${SEASONAL_KEYWORDS_PROMPT}\n\n${userInput}`;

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
                                categoryName: { type: Type.STRING },
                                keywords: {
                                    type: Type.ARRAY,
                                    items: {
                                        type: Type.OBJECT,
                                        properties: {
                                            term: { type: Type.STRING },
                                            searchVolume: { type: Type.STRING, enum: ['Low', 'Medium', 'High'] },
                                            competition: { type: Type.STRING, enum: ['Low', 'Medium', 'High'] },
                                            peakMonth: { type: Type.STRING }
                                        },
                                        required: ["term", "searchVolume", "competition", "peakMonth"]
                                    }
                                }
                            },
                            required: ["categoryName", "keywords"]
                        },
                    },
                },
            });

            const generatedKeywords = JSON.parse(response.text);
            setResults(generatedKeywords);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate keywords. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.primaryTopic.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Seasonal Keywords Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Discover time-sensitive keyword opportunities for holidays, seasons, and events.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="primaryTopic" className={labelClasses}>Primary Topic <span className="text-red-500">*</span></label>
                            <input type="text" id="primaryTopic" name="primaryTopic" value={formData.primaryTopic} onChange={(e) => setFormData({...formData, primaryTopic: e.target.value})} className={formFieldClasses} required placeholder="e.g., home decor, fashion" />
                        </div>
                        <div>
                           <label htmlFor="season" className={labelClasses}>Season / Holiday</label>
                            <select id="season" name="season" value={formData.season} onChange={(e) => setFormData({...formData, season: e.target.value})} className={formFieldClasses}>
                                {seasonsAndHolidays.map(s => <option key={s} value={s}>{s}</option>)}
                            </select>
                        </div>
                    </div>
                     <div>
                        <label htmlFor="industry" className={labelClasses}>Industry / Niche (Optional)</label>
                        <input type="text" id="industry" name="industry" value={formData.industry} onChange={(e) => setFormData({...formData, industry: e.target.value})} className={formFieldClasses} placeholder="e.g., e-commerce, travel" />
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                        {isLoading ? ( <> <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div> Generating... </> ) : ( 'Generate Seasonal Keywords' )}
                    </button>
                </form>
            </div>

            <div className="mt-12 max-w-7xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {!isLoading && results.length > 0 && (
                     <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {results.map((category, index) => (
                            <div key={index} className="bg-white p-5 rounded-xl border border-slate-200 shadow-lg flex flex-col">
                                <div className="flex justify-between items-center mb-4 border-b-2 border-blue-200 pb-3">
                                    <h3 className="text-xl font-bold text-slate-900">{category.categoryName}</h3>
                                    <button onClick={() => handleCopy(category.categoryName, true, category.keywords)} className="text-sm font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1.5 transition-colors">
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                        </svg>
                                        {copiedKeyword === category.categoryName ? 'Copied!' : 'Copy All'}
                                    </button>
                                </div>
                                <div className="space-y-1">
                                    {category.keywords.map((keyword, kIndex) => (
                                        <div key={kIndex} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-lg hover:bg-slate-100 transition-colors border-b border-slate-100 last:border-b-0">
                                            <button onClick={() => handleCopy(keyword.term)} className="text-left font-medium text-slate-800 hover:text-blue-600 w-full break-words flex-1">
                                                {copiedKeyword === keyword.term ? <span className="text-green-600 font-bold">Copied!</span> : keyword.term}
                                            </button>
                                            <div className="flex items-center gap-2 flex-shrink-0 self-start sm:self-center">
                                                <span className="inline-flex items-center rounded-full px-2 py-1 text-xs font-medium bg-teal-100 text-teal-800">
                                                    Peak: {keyword.peakMonth}
                                                </span>
                                                <span className="inline-flex items-center rounded-full px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800">
                                                    Volume: {keyword.searchVolume}
                                                </span>
                                                <span className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${getCompetitionBadgeColor(keyword.competition)}`}>
                                                    {keyword.competition}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-50 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Ready to plan your content calendar?</h3>
                        <p className="text-slate-500 mt-2">Enter your topic and a season to find time-sensitive keyword ideas.</p>
                    </div>
                )}
            </div>
            
            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />

            <div className="mt-20 max-w-4xl mx-auto">
                 <h2 className="text-2xl font-bold text-slate-800 mb-4 text-center">Frequently Asked Questions</h2>
                 <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                    <FaqAccordion title="Why are seasonal keywords important?">
                        <p>Seasonal keywords allow you to connect with your audience when they are most actively searching for specific, time-sensitive information. By creating content around these trends, you can capture a surge of traffic, increase engagement, and drive sales during peak periods.</p>
                    </FaqAccordion>
                     <FaqAccordion title="How should I use the 'Peak Month' information?">
                        <p>The 'Peak Month' is your most important piece of data for planning. You should aim to publish your content 1-2 months *before* the peak month. This gives search engines enough time to discover, crawl, and rank your content so that it's visible when users start searching.</p>
                    </FaqAccordion>
                     <FaqAccordion title="What kind of content should I create with these keywords?">
                        <p>The possibilities are endless! You can create gift guides, articles about seasonal activities, promotional landing pages for holiday sales, DIY project guides, or recipes. The categories generated by the tool can help you brainstorm different content angles.</p>
                    </FaqAccordion>
                 </div>
            </div>
        </ToolPageLayout>
    );
};

export default SeasonalKeywordsGenerator;