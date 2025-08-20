
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { DuplicateContentAnalysis } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const DUPLICATE_CONTENT_PROMPT = `
**ROLE AND GOAL:**
You are "Plagiarismalyzer 5000," an expert content analysis AI. Your primary task is to compare two pieces of text and provide a detailed duplicate content analysis. The goal is to help users identify potential plagiarism or content similarity issues and provide actionable advice to make their content more unique.

**CONTEXT & ANALYSIS METRICS:**
- **Similarity Score:** An overall percentage (0-100) of how similar the two texts are, considering sentence structure, vocabulary, and themes.
- **Duplicate Sentences:** A direct count of sentences that are identical or nearly identical between the two texts.
- **Analysis Summary:** A brief, high-level summary of the findings.
- **Suggestions:** Actionable tips to reduce the similarity and make the content more original.

**TASK INSTRUCTIONS:**
1.  **Compare the Texts:** Meticulously compare the **Original Text** against the **Text to Compare**.
2.  **Calculate Similarity:** Based on your comparison, provide a 'similarityScore' from 0 to 100.
3.  **Count Duplicates:** Provide an exact 'duplicateSentenceCount'.
4.  **Summarize Findings:** Write a concise 'analysisSummary' of the comparison.
5.  **Provide Actionable Suggestions:** Generate an array of 2-4 specific 'suggestions' for rewriting and improving the uniqueness of the content.

**INPUTS FROM USER:**
*   **Original Text:** [User's first text block]
*   **Text to Compare:** [User's second text block]

**OUTPUT FORMAT:**
You MUST provide your response as a single JSON object that strictly conforms to the specified schema.
`;

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Detecting Duplicates...</p>
    </div>
);

const ScoreCircle: React.FC<{ score: number }> = ({ score }) => {
    const getScoreColor = (s: number) => {
        if (s > 70) return 'text-red-500';
        if (s > 40) return 'text-yellow-500';
        return 'text-green-500';
    };

    const circumference = 2 * Math.PI * 40;
    const strokeDashoffset = circumference - (score / 100) * circumference;

    return (
        <div className="relative w-28 h-28">
            <svg className="w-full h-full" viewBox="0 0 100 100">
                <circle className="text-slate-200" strokeWidth="10" stroke="currentColor" fill="transparent" r="40" cx="50" cy="50" />
                <circle
                    className={`${getScoreColor(score)} transition-all duration-1000 ease-out`}
                    strokeWidth="10" strokeDasharray={circumference} strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round" fill="transparent" r="40" cx="50" cy="50"
                    transform="rotate(-90 50 50)"
                />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className={`text-3xl font-bold ${getScoreColor(score)}`}>{score}%</span>
                <span className="text-xs font-semibold text-slate-500">Similarity</span>
            </div>
        </div>
    );
};

// --- MAIN COMPONENT ---

interface DuplicateContentDetectorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const DuplicateContentDetector: React.FC<DuplicateContentDetectorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        originalText: '',
        comparisonText: '',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<DuplicateContentAnalysis | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.originalText.trim() || !formData.comparisonText.trim()) {
            setError('Both text fields are required.');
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
          *   **Original Text:** \`${formData.originalText}\`
          *   **Text to Compare:** \`${formData.comparisonText}\`
        `;
        const fullPrompt = `${DUPLICATE_CONTENT_PROMPT}\n\n${userInput}`;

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
                            similarityScore: { type: Type.INTEGER },
                            duplicateSentenceCount: { type: Type.INTEGER },
                            analysisSummary: { type: Type.STRING },
                            suggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
                        },
                        required: ["similarityScore", "duplicateSentenceCount", "analysisSummary", "suggestions"]
                    },
                },
            });

            const analysisResult = JSON.parse(response.text);
            setResults(analysisResult);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to analyze content. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.originalText.trim() || !formData.comparisonText.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400 font-mono text-sm";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Duplicate Content Detector</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Compare two pieces of text to identify similarities and ensure content uniqueness.</p>
            </header>
            
            <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <label htmlFor="originalText" className={labelClasses}>Original Text {requiredSpan}</label>
                        <textarea id="originalText" name="originalText" value={formData.originalText} onChange={e => setFormData(p => ({...p, originalText: e.target.value}))} className={formFieldClasses} required rows={15} placeholder="Paste the original content here..."></textarea>
                    </div>
                     <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <label htmlFor="comparisonText" className={labelClasses}>Text to Compare {requiredSpan}</label>
                        <textarea id="comparisonText" name="comparisonText" value={formData.comparisonText} onChange={e => setFormData(p => ({...p, comparisonText: e.target.value}))} className={formFieldClasses} required rows={15} placeholder="Paste the content to check against the original..."></textarea>
                    </div>
                </div>
                <div className="max-w-3xl mx-auto">
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                        {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Analyzing...' : 'Analyze for Duplicates'}
                    </button>
                </div>
            </form>

            <div className="mt-12 max-w-4xl mx-auto">
                {isLoading && <Loader />}
                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
                
                {!apiKey && !isLoading && (
                    <div className="text-center py-16 px-6 bg-yellow-50 rounded-xl border-2 border-dashed border-yellow-200">
                        <h3 className="text-xl font-medium text-yellow-800">API Key Required</h3>
                        <p className="text-yellow-700 mt-2">Please set your Google Gemini API key in the settings to use this tool.</p>
                    </div>
                )}
                
                {apiKey && !isLoading && !results && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Ready to check for duplicate content?</h3>
                        <p className="text-slate-500 mt-2">Enter your text in the fields above to get a detailed analysis.</p>
                    </div>
                )}

                {results && (
                    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg space-y-6">
                        <h2 className="text-2xl font-bold text-slate-900 text-center">Analysis Results</h2>
                        <div className="flex flex-col md:flex-row items-center justify-center gap-8 p-4 bg-slate-50 rounded-lg">
                           <ScoreCircle score={results.similarityScore} />
                           <div className="text-center md:text-left">
                             <p className="text-sm text-slate-500">Duplicate Sentences</p>
                             <p className="text-4xl font-bold text-blue-600">{results.duplicateSentenceCount}</p>
                           </div>
                           <p className="text-slate-600 md:border-l md:pl-8 max-w-md">{results.analysisSummary}</p>
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-green-700 mb-2">Suggestions to Improve Uniqueness</h3>
                            <ul className="list-disc list-inside space-y-2 text-green-800 bg-green-50 p-4 rounded-md">
                                {results.suggestions.map((s, i) => <li key={i}>{s}</li>)}
                            </ul>
                        </div>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default DuplicateContentDetector;
