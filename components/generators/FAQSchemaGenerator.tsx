
import React, { useState, useEffect } from 'react';
import type { FaqPair } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';

// --- UI COMPONENTS ---

const FaqPreview: React.FC<{ faq: FaqPair }> = ({ faq }) => {
    const [isOpen, setIsOpen] = useState(false);
    return (
        <div className="border-b border-slate-200">
            <button onClick={() => setIsOpen(!isOpen)} className="w-full text-left py-3 flex justify-between items-center">
                <span className="text-slate-800">{faq.question}</span>
                <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
            </button>
            {isOpen && (
                <div className="pb-3 text-slate-600 text-sm">
                    {faq.answer}
                </div>
            )}
        </div>
    );
};

const CodeBlock: React.FC<{ code: string; onCopy: () => void; isCopied: boolean }> = ({ code, onCopy, isCopied }) => (
    <div className="relative group">
        <pre className="bg-slate-800 text-white p-4 rounded-lg overflow-x-auto text-sm">
            <code dangerouslySetInnerHTML={{ __html: code }} />
        </pre>
        <button
            onClick={onCopy}
            className="absolute top-2 right-2 bg-slate-600 hover:bg-slate-500 text-white text-xs font-bold py-1 px-2 rounded-md opacity-0 group-hover:opacity-100 transition-opacity"
        >
            {isCopied ? 'Copied!' : 'Copy'}
        </button>
    </div>
);


// --- MAIN COMPONENT ---

interface FAQSchemaGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const FAQSchemaGenerator: React.FC<FAQSchemaGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const [faqPairs, setFaqPairs] = useState<FaqPair[]>([{ question: '', answer: '' }]);
    const [jsonLdOutput, setJsonLdOutput] = useState('');
    const [copied, setCopied] = useState(false);
    
    useEffect(() => {
        const validPairs = faqPairs.filter(p => p.question.trim() && p.answer.trim());
        if (validPairs.length === 0) {
            setJsonLdOutput('');
            return;
        }

        const schema = {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "mainEntity": validPairs.map(p => ({
                "@type": "Question",
                "name": p.question,
                "acceptedAnswer": {
                    "@type": "Answer",
                    "text": p.answer
                }
            }))
        };
        
        const highlightedJson = JSON.stringify(schema, null, 2)
            .replace(/("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g, (match) => {
                let cls = 'code-variable';
                if (/^"/.test(match)) {
                    if (/:$/.test(match)) {
                        cls = 'code-keyword';
                    } else {
                        cls = 'code-string';
                    }
                }
                return `<span class="${cls}">${match}</span>`;
            });

        setJsonLdOutput(highlightedJson);
    }, [faqPairs]);

    const handleCopy = () => {
        const plainJson = jsonLdOutput.replace(/<span class=".*?">(.*?)<\/span>/g, '$1');
        navigator.clipboard.writeText(plainJson);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const updatePair = (index: number, field: 'question' | 'answer', value: string) => {
        const newPairs = [...faqPairs];
        newPairs[index][field] = value;
        setFaqPairs(newPairs);
    };

    const addPair = () => {
        setFaqPairs([...faqPairs, { question: '', answer: '' }]);
    };

    const removePair = (index: number) => {
        setFaqPairs(faqPairs.filter((_, i) => i !== index));
    };

    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    
    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">FAQ Schema Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Create JSON-LD markup for your FAQs to earn rich results in Google Search.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                    <h2 className="text-xl font-bold text-slate-900 mb-4">Your FAQ Content</h2>
                    <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
                        {faqPairs.map((pair, index) => (
                            <div key={index} className="p-4 bg-slate-50 rounded-lg border border-slate-200 relative">
                                <button
                                    onClick={() => removePair(index)}
                                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full h-6 w-6 flex items-center justify-center hover:bg-red-600"
                                    title="Remove Question"
                                >
                                    &times;
                                </button>
                                <div>
                                    <label htmlFor={`question-${index}`} className={labelClasses}>Question {index + 1}</label>
                                    <textarea id={`question-${index}`} value={pair.question} onChange={e => updatePair(index, 'question', e.target.value)} className={formFieldClasses} rows={2} placeholder="e.g., What is SEO?"></textarea>
                                </div>
                                 <div className="mt-2">
                                    <label htmlFor={`answer-${index}`} className={labelClasses}>Answer {index + 1}</label>
                                    <textarea id={`answer-${index}`} value={pair.answer} onChange={e => updatePair(index, 'answer', e.target.value)} className={formFieldClasses} rows={4} placeholder="e.g., SEO stands for Search Engine Optimization..."></textarea>
                                </div>
                            </div>
                        ))}
                    </div>
                     <button onClick={addPair} className="mt-4 w-full bg-blue-100 text-blue-700 font-bold py-2 px-4 rounded-md hover:bg-blue-200 transition-colors">
                        + Add Question
                    </button>
                </div>

                <div className="sticky top-24 self-start">
                    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <h2 className="text-xl font-bold text-slate-900 mb-2">SERP Preview</h2>
                        <div className="border border-slate-200 rounded-lg p-4">
                            <p className="text-sm text-slate-500">yourwebsite.com/your-page</p>
                            <h3 className="text-lg text-blue-700">Your Page Title</h3>
                            <p className="text-sm text-slate-600">This is how your meta description might appear in the search results...</p>
                            <div className="mt-3 text-sm">
                                {faqPairs.filter(p => p.question.trim() && p.answer.trim()).map((p, i) => (
                                    <FaqPreview key={i} faq={p} />
                                ))}
                            </div>
                        </div>
                    </div>
                     <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg mt-6">
                        <h2 className="text-xl font-bold text-slate-900 mb-2">JSON-LD Schema</h2>
                        {jsonLdOutput ? (
                             <CodeBlock code={jsonLdOutput} onCopy={handleCopy} isCopied={copied} />
                        ) : (
                            <div className="text-center p-8 bg-slate-50 rounded-md text-slate-500">
                                Your schema will appear here once you add content.
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default FAQSchemaGenerator;
