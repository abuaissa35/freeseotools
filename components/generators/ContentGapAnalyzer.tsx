import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { ContentGapOpportunity } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const CONTENT_GAP_ANALYZER_PROMPT = `
**ROLE AND GOAL:**
You are an expert SEO and Content Strategist. Your primary task is to perform a content gap analysis. You will be given a user's domain/content focus and a list of competitor URLs. Your goal is to identify valuable content topics and keyword clusters that the competitors are covering, but the user is likely missing.

**CONTEXT:**
A content gap analysis helps creators find opportunities to create new content that their audience is looking for, and that their competitors are already ranking for.

**TASK INSTRUCTIONS:**
1.  **Analyze the Inputs:** Understand the user's primary topics based on their URL and target keywords. Then, conceptualize the content covered by the competitor URLs.
2.  **Identify Gaps:** Based on your analysis, brainstorm a list of 10-15 specific content topics or keyword clusters that the competitors cover but the user's focus area likely does not. These are the "content gaps".
3.  **Provide Actionable Details for Each Gap:** For each content gap opportunity, you must provide:
    -   A clear 'topic' title for a potential article or content piece.
    -   A 'keywordCluster' which is an array of 5-10 related keywords for that topic.
    -   An 'estimatedVolume' ('Low', 'Medium', 'High') representing the general search interest for the topic.
    -   A 'difficulty' ('Easy', 'Medium', 'Hard') estimating how difficult it would be to rank for this topic cluster.
    -   A 'rationale' explaining why this is a good opportunity (e.g., "Competitor B ranks for this with thin content, indicating a chance to create a more comprehensive guide.").

**INPUTS FROM USER:**
*   Your Website/Content Focus (URL): [User's URL]
*   Your Target Keywords: [User's Keywords]
*   Competitor URLs (one per line): [List of Competitor URLs]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects. Each object represents a content gap opportunity and must conform to the specified schema.
`;

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Analyzing Gaps...</p>
    </div>
);

const getDifficultyColor = (level: string) => {
    if (level === 'Easy') return 'bg-green-100 text-green-800';
    if (level === 'Medium') return 'bg-yellow-100 text-yellow-800';
    if (level === 'Hard') return 'bg-red-100 text-red-800';
    return 'bg-slate-100 text-slate-800';
};

const getVolumeColor = (level: string) => {
    if (level === 'Low') return 'bg-blue-100 text-blue-800';
    if (level === 'Medium') return 'bg-indigo-100 text-indigo-800';
    if (level === 'High') return 'bg-purple-100 text-purple-800';
    return 'bg-slate-100 text-slate-800';
};

interface ResultCardProps {
    result: ContentGapOpportunity;
    onCopy: () => void;
    isCopied: boolean;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, onCopy, isCopied }) => (
    <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow duration-200 flex flex-col gap-4">
        <div className="flex justify-between items-start gap-4">
            <h3 className="text-lg font-semibold text-slate-800 flex-grow">{result.topic}</h3>
            <button onClick={onCopy} title="Copy Keywords" className="p-2 text-slate-500 hover:text-blue-600 rounded-full hover:bg-slate-100 transition-colors">
                {isCopied ? (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                )}
            </button>
        </div>
        <div className="flex flex-wrap gap-2 items-center text-xs">
            <span className={`font-medium px-2 py-1 rounded-full ${getVolumeColor(result.estimatedVolume)}`}>Volume: {result.estimatedVolume}</span>
            <span className={`font-medium px-2 py-1 rounded-full ${getDifficultyColor(result.difficulty)}`}>Difficulty: {result.difficulty}</span>
        </div>
        <div>
            <h4 className="text-sm font-semibold text-slate-700 mb-2">Keyword Cluster:</h4>
            <div className="flex flex-wrap gap-1.5">
                {result.keywordCluster.map((kw, i) => (
                    <span key={i} className="text-xs bg-slate-100 text-slate-700 font-medium px-2 py-1 rounded-md">{kw}</span>
                ))}
            </div>
        </div>
        <p className="text-sm text-slate-600 bg-slate-50 p-2 rounded-md border border-slate-200">
            <strong>Opportunity:</strong> {result.rationale}
        </p>
    </div>
);

// --- MAIN COMPONENT ---

interface ContentGapAnalyzerProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const ContentGapAnalyzer: React.FC<ContentGapAnalyzerProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        yourUrl: '',
        competitorUrls: '',
        targetKeywords: '',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<ContentGapOpportunity[]>([]);
    const [copiedTopic, setCopiedTopic] = useState<string | null>(null);

    const handleCopy = (topic: string, keywords: string[]) => {
        navigator.clipboard.writeText(keywords.join('\n'));
        setCopiedTopic(topic);
        setTimeout(() => setCopiedTopic(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const competitors = formData.competitorUrls.split('\n').filter(url => url.trim() !== '');
        if (!formData.yourUrl.trim() || competitors.length === 0) {
            setError('Your URL and at least one Competitor URL are required.');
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
          *   Your Website/Content Focus (URL): \`${formData.yourUrl}\`
          *   Your Target Keywords: \`${formData.targetKeywords || 'Not provided'}\`
          *   Competitor URLs (one per line): \n${competitors.join('\n')}
        `;
        const fullPrompt = `${CONTENT_GAP_ANALYZER_PROMPT}\n\n${userInput}`;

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
                                topic: { type: Type.STRING },
                                keywordCluster: { type: Type.ARRAY, items: { type: Type.STRING } },
                                estimatedVolume: { type: Type.STRING },
                                difficulty: { type: Type.STRING },
                                rationale: { type: Type.STRING },
                            },
                            required: ["topic", "keywordCluster", "estimatedVolume", "difficulty", "rationale"]
                        },
                    },
                },
            });

            const gapResults = JSON.parse(response.text);
            setResults(gapResults);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to analyze content gaps. Please try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.yourUrl.trim() || !formData.competitorUrls.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Content Gap Analyzer</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Discover topics your competitors rank for that you're missing out on.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div>
                        <label htmlFor="yourUrl" className={labelClasses}>Your Website URL <span className="text-red-500">*</span></label>
                        <input type="url" id="yourUrl" name="yourUrl" value={formData.yourUrl} onChange={(e) => setFormData(p => ({...p, yourUrl: e.target.value}))} className={formFieldClasses} required placeholder="https://yourwebsite.com" />
                    </div>
                    <div>
                        <label htmlFor="competitorUrls" className={labelClasses}>Competitor URLs (one per line) <span className="text-red-500">*</span></label>
                        <textarea id="competitorUrls" name="competitorUrls" value={formData.competitorUrls} onChange={(e) => setFormData(p => ({...p, competitorUrls: e.target.value}))} className={formFieldClasses} required rows={4} placeholder="https://competitor1.com/blog&#10;https://competitor2.com/resources"></textarea>
                    </div>
                     <div>
                        <label htmlFor="targetKeywords" className={labelClasses}>Your Main Target Keywords (Optional)</label>
                        <input type="text" id="targetKeywords" name="targetKeywords" value={formData.targetKeywords} onChange={(e) => setFormData(p => ({...p, targetKeywords: e.target.value}))} className={formFieldClasses} placeholder="e.g., sustainable fashion, ethical clothing" />
                        <p className="text-xs text-slate-500 mt-1">Comma-separated. Helps the AI understand your focus.</p>
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                         {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Analyzing...' : 'Find Content Gaps'}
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
                            onCopy={() => handleCopy(result.topic, result.keywordCluster)}
                            isCopied={copiedTopic === result.topic}
                          />
                        ))}
                    </div>
                )}

                {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Find your next winning content idea.</h3>
                        <p className="text-slate-500 mt-2">Enter your URL and your competitors' to find valuable content gaps.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />

        </ToolPageLayout>
    );
};

export default ContentGapAnalyzer;