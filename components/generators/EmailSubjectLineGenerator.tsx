
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { EmailSubjectLine } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const EMAIL_SUBJECT_LINE_PROMPT = `
**ROLE AND GOAL:**
You are "SubjectLine Pro AI," an expert email marketing copywriter with a deep understanding of what drives opens, clicks, and conversions. Your mission is to generate a variety of high-converting, engaging email subject lines based on user inputs.

**CONTEXT & BEST PRACTICES:**
- **Optimal Length:** Aim for 30-50 characters for best visibility on mobile devices.
- **Psychological Triggers:** Utilize proven triggers like Curiosity, Urgency (FOMO), Social Proof, and Benefit-Driven language.
- **Personalization:** Suggest personalization tokens where appropriate (e.g., {firstName}).
- **Spam Avoidance:** Avoid spammy words (e.g., "Free!", "Act Now!") and excessive capitalization or punctuation.
- **Emoji Use:** Suggest 1-2 relevant emojis to add visual appeal and emotion.

**TASK INSTRUCTIONS:**
1.  **Analyze User Inputs:** Deeply understand the user's **Campaign Goal**, **Key Message**, **Target Audience**, and desired **Tone**.
2.  **Generate Variations:** Create 8-10 distinct subject line variations using a mix of copywriting strategies.
3.  **Provide Strategic Details for Each Subject Line:**
    -   'subjectLine': The compelling subject line text.
    -   'strategy': The primary copywriting strategy used (e.g., "Curiosity Gap," "Urgency/FOMO," "Benefit-Driven," "Question-Based").
    -   'openRatePrediction' (0-100): A score rating the subject line's potential to be opened by the target audience.
    -   'characterCount': The exact character count.
    -   'suggestedEmoji': An array of 1-2 contextually appropriate emojis.

**INPUTS FROM USER:**
*   **Campaign Goal/Email Type:** [User's Goal]
*   **Key Message/Offer:** [User's Message]
*   **Target Audience:** [User's Audience]
*   **Tone of Voice:** [User's Tone]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects, conforming to the specified schema.
`;

const emailTypes = ['Promotional', 'Newsletter', 'Abandoned Cart', 'Welcome Email', 'Re-engagement', 'Event Invitation', 'Product Launch'];
const toneOptions = ['Professional', 'Casual', 'Witty', 'Urgent', 'Inspirational', 'Friendly'];

// --- UI COMPONENTS ---

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Generating Subject Lines...</p>
    </div>
);

const ScoreBar: React.FC<{ score: number }> = ({ score }) => {
    const getScoreColor = (s: number) => {
        if (s < 60) return 'bg-orange-400';
        if (s < 85) return 'bg-yellow-400';
        return 'bg-green-400';
    };
    return (
        <div className="w-full bg-slate-200 rounded-full h-1.5">
            <div className={`${getScoreColor(score)} h-1.5 rounded-full`} style={{ width: `${score}%` }}></div>
        </div>
    );
};

interface ResultCardProps {
    result: EmailSubjectLine;
    onCopy: () => void;
    isCopied: boolean;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, onCopy, isCopied }) => (
    <div className="bg-white border border-slate-200 rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200">
        <div className="p-4">
            <div className="flex justify-between items-start gap-3">
                <h3 className="text-lg font-semibold text-slate-800 flex-grow">
                    {result.suggestedEmoji.join(' ')} {result.subjectLine}
                </h3>
                 <button onClick={onCopy} title="Copy Subject Line" className="p-2 text-slate-500 hover:text-blue-600 rounded-full hover:bg-slate-100 transition-colors flex-shrink-0">
                     {isCopied ? (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                     ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                     )}
                </button>
            </div>
            <div className="mt-3">
                <div className="flex justify-between items-center mb-1">
                    <span className="text-xs font-semibold text-blue-700">Open Rate Prediction</span>
                    <span className="text-xs font-bold text-blue-700">{result.openRatePrediction}/100</span>
                </div>
                <ScoreBar score={result.openRatePrediction} />
            </div>
             <div className="mt-3 flex flex-wrap gap-2 items-center text-xs">
                 <span className="font-medium px-2 py-1 rounded-full bg-purple-100 text-purple-800">
                    Strategy: {result.strategy}
                 </span>
                  <span className={`font-medium px-2 py-1 rounded-full ${result.characterCount > 50 ? 'bg-yellow-100 text-yellow-800' : 'bg-slate-100 text-slate-700'}`}>
                    Chars: {result.characterCount}
                 </span>
            </div>
        </div>
    </div>
);


// --- MAIN COMPONENT ---

interface EmailSubjectLineGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const EmailSubjectLineGenerator: React.FC<EmailSubjectLineGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [formData, setFormData] = useState({
        goal: emailTypes[0],
        message: '',
        audience: '',
        tone: toneOptions[0],
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<EmailSubjectLine[]>([]);
    const [copiedSubject, setCopiedSubject] = useState<string | null>(null);

    const handleCopy = (subject: EmailSubjectLine) => {
        const textToCopy = `${subject.suggestedEmoji.join(' ')} ${subject.subjectLine}`.trim();
        navigator.clipboard.writeText(textToCopy);
        setCopiedSubject(subject.subjectLine);
        setTimeout(() => setCopiedSubject(null), 2000);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.message.trim()) {
            setError('Key Message/Offer is a required field.');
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
          *   **Campaign Goal/Email Type:** \`${formData.goal}\`
          *   **Key Message/Offer:** \`${formData.message}\`
          *   **Target Audience:** \`${formData.audience || 'General Audience'}\`
          *   **Tone of Voice:** \`${formData.tone}\`
        `;
        const fullPrompt = `${EMAIL_SUBJECT_LINE_PROMPT}\n\n${userInput}`;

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
                                subjectLine: { type: Type.STRING },
                                strategy: { type: Type.STRING },
                                openRatePrediction: { type: Type.INTEGER },
                                characterCount: { type: Type.INTEGER },
                                suggestedEmoji: { type: Type.ARRAY, items: { type: Type.STRING } },
                            },
                            required: ["subjectLine", "strategy", "openRatePrediction", "characterCount", "suggestedEmoji"]
                        },
                    },
                },
            });

            const subjectResults = JSON.parse(response.text);
            setResults(subjectResults);

        } catch (err) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Failed to generate subject lines. Please check your API key and try again. Details: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const isFormIncomplete = !formData.message.trim();
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    const requiredSpan = <span className="text-red-500">*</span>;

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Email Subject Line Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Generate high-converting subject lines to boost your open rates and engagement.</p>
            </header>
            
            <div className="max-w-3xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                    <div>
                        <label htmlFor="message" className={labelClasses}>Key Message / Offer {requiredSpan}</label>
                        <textarea id="message" name="message" value={formData.message} onChange={e => setFormData(p => ({...p, message: e.target.value}))} className={formFieldClasses} required rows={3} placeholder="e.g., A 25% discount on all our new summer products."></textarea>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="goal" className={labelClasses}>Email Type</label>
                            <select id="goal" name="goal" value={formData.goal} onChange={e => setFormData(p => ({...p, goal: e.target.value}))} className={formFieldClasses}>
                                {emailTypes.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="audience" className={labelClasses}>Target Audience (Optional)</label>
                            <input type="text" id="audience" name="audience" value={formData.audience} onChange={e => setFormData(p => ({...p, audience: e.target.value}))} className={formFieldClasses} placeholder="e.g., Previous customers, newsletter subscribers" />
                        </div>
                    </div>
                     <div>
                        <label htmlFor="tone" className={labelClasses}>Tone of Voice</label>
                         <select id="tone" name="tone" value={formData.tone} onChange={e => setFormData(p => ({...p, tone: e.target.value}))} className={`${formFieldClasses} max-w-xs`}>
                            {toneOptions.map(t => <option key={t} value={t}>{t}</option>)}
                        </select>
                    </div>
                    <button type="submit" disabled={isLoading || isFormIncomplete} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                         {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                        {isLoading ? 'Generating...' : 'Generate Subject Lines'}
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
                            onCopy={() => handleCopy(result)}
                            isCopied={copiedSubject === result.subjectLine}
                          />
                        ))}
                    </div>
                )}

                {!isLoading && results.length === 0 && !error && (
                    <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                        <h3 className="text-xl font-medium text-slate-700">Ready to boost your open rates?</h3>
                        <p className="text-slate-500 mt-2">Describe your email's goal and message to get started.</p>
                    </div>
                )}
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default EmailSubjectLineGenerator;
