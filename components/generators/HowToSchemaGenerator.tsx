
import React, { useState, useEffect } from 'react';
import type { HowToStep, HowToSupplyOrTool } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';

// --- UI COMPONENTS ---

const StepPreview: React.FC<{ step: HowToStep, index: number }> = ({ step, index }) => {
    return (
        <div className="flex items-start gap-3">
            <div className="flex-shrink-0 w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold text-sm">{index + 1}</div>
            <p className="text-slate-800 font-medium">{step.name}</p>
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

interface HowToSchemaGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const HowToSchemaGenerator: React.FC<HowToSchemaGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [totalTime, setTotalTime] = useState('');
    const [estimatedCost, setEstimatedCost] = useState('');
    const [finalImage, setFinalImage] = useState('');
    const [supplies, setSupplies] = useState<HowToSupplyOrTool[]>([{ name: '' }]);
    const [tools, setTools] = useState<HowToSupplyOrTool[]>([{ name: '' }]);
    const [steps, setSteps] = useState<HowToStep[]>([{ name: '', text: '', imageUrl: '' }]);
    const [jsonLdOutput, setJsonLdOutput] = useState('');
    const [copied, setCopied] = useState(false);
    
    useEffect(() => {
        const validSteps = steps.filter(s => s.name.trim() && s.text.trim());
        const validSupplies = supplies.filter(s => s.name.trim());
        const validTools = tools.filter(t => t.name.trim());

        if (!name.trim() || validSteps.length === 0) {
            setJsonLdOutput('');
            return;
        }

        const schema: any = {
            "@context": "https://schema.org",
            "@type": "HowTo",
            "name": name,
            "description": description || undefined,
            "totalTime": totalTime || undefined,
            "estimatedCost": estimatedCost ? { "@type": "MonetaryAmount", "currency": "USD", "value": estimatedCost } : undefined,
            "image": finalImage || undefined,
            "supply": validSupplies.length > 0 ? validSupplies.map(s => ({ "@type": "HowToSupply", "name": s.name })) : undefined,
            "tool": validTools.length > 0 ? validTools.map(t => ({ "@type": "HowToTool", "name": t.name })) : undefined,
            "step": validSteps.map(s => ({
                "@type": "HowToStep",
                "name": s.name,
                "text": s.text,
                "image": s.imageUrl || undefined
            }))
        };
        
        const highlightedJson = JSON.stringify(schema, null, 2)
            .replace(/("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g, (match) => {
                let cls = 'code-variable';
                if (/^"/.test(match)) {
                    if (/:$/.test(match)) cls = 'code-keyword';
                    else cls = 'code-string';
                }
                return `<span class="${cls}">${match}</span>`;
            });

        setJsonLdOutput(highlightedJson);
    }, [name, description, totalTime, estimatedCost, finalImage, supplies, tools, steps]);

    const handleCopy = () => {
        const plainJson = jsonLdOutput.replace(/<span class=".*?">(.*?)<\/span>/g, '$1');
        navigator.clipboard.writeText(plainJson);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };
    
    const handleListChange = <T extends { name: string }>(index: number, value: string, list: T[], setList: React.Dispatch<React.SetStateAction<T[]>>) => {
        const newList = [...list];
        newList[index].name = value;
        setList(newList);
    };

    const addListItem = <T extends { name: string }>(list: T[], setList: React.Dispatch<React.SetStateAction<T[]>>, newItem: T) => {
        setList([...list, newItem]);
    };

    const removeListItem = <T,>(index: number, list: T[], setList: React.Dispatch<React.SetStateAction<T[]>>) => {
        setList(list.filter((_, i) => i !== index));
    };
    
    const updateStep = (index: number, field: keyof HowToStep, value: string) => {
        const newSteps = [...steps];
        newSteps[index][field] = value;
        setSteps(newSteps);
    };
    

    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    
    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">How-to Schema Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Create step-by-step instructional schema to stand out in search results.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                    <h2 className="text-xl font-bold text-slate-900 mb-4">Your How-to Guide Content</h2>
                    <div className="space-y-4 max-h-[80vh] overflow-y-auto pr-2">
                        {/* Main Details */}
                         <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 space-y-3">
                             <div>
                                <label htmlFor="name" className={labelClasses}>How-to Name / Title*</label>
                                <input id="name" value={name} onChange={e => setName(e.target.value)} className={formFieldClasses} placeholder="e.g., How to Tie a Windsor Knot" />
                            </div>
                            <div>
                                <label htmlFor="description" className={labelClasses}>Description</label>
                                <textarea id="description" value={description} onChange={e => setDescription(e.target.value)} className={formFieldClasses} rows={2} placeholder="e.g., A step-by-step guide to tying a classic Windsor knot for any occasion."></textarea>
                            </div>
                             <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label htmlFor="totalTime" className={labelClasses}>Total Time (ISO 8601)</label>
                                    <input id="totalTime" value={totalTime} onChange={e => setTotalTime(e.target.value)} className={formFieldClasses} placeholder="e.g., PT5M" />
                                </div>
                                <div>
                                    <label htmlFor="estimatedCost" className={labelClasses}>Estimated Cost ($)</label>
                                    <input id="estimatedCost" type="number" value={estimatedCost} onChange={e => setEstimatedCost(e.target.value)} className={formFieldClasses} placeholder="e.g., 20" />
                                </div>
                             </div>
                              <div>
                                <label htmlFor="finalImage" className={labelClasses}>Final Image URL</label>
                                <input id="finalImage" value={finalImage} onChange={e => setFinalImage(e.target.value)} className={formFieldClasses} placeholder="https://example.com/image.jpg" />
                            </div>
                         </div>
                        
                        {/* Supplies */}
                         <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                             <h3 className="font-semibold mb-2">Supplies</h3>
                             {supplies.map((supply, index) => (
                                <div key={index} className="flex gap-2 items-center mb-2">
                                    <input value={supply.name} onChange={e => handleListChange(index, e.target.value, supplies, setSupplies)} className={formFieldClasses} placeholder="e.g., Fabric" />
                                    <button onClick={() => removeListItem(index, supplies, setSupplies)} className="bg-red-100 text-red-600 h-9 w-9 rounded-md flex-shrink-0 hover:bg-red-200">&times;</button>
                                </div>
                             ))}
                             <button onClick={() => addListItem(supplies, setSupplies, { name: '' })} className="text-sm font-semibold text-blue-600">+ Add Supply</button>
                         </div>

                        {/* Tools */}
                         <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                             <h3 className="font-semibold mb-2">Tools</h3>
                             {tools.map((tool, index) => (
                                <div key={index} className="flex gap-2 items-center mb-2">
                                    <input value={tool.name} onChange={e => handleListChange(index, e.target.value, tools, setTools)} className={formFieldClasses} placeholder="e.g., Sewing machine" />
                                    <button onClick={() => removeListItem(index, tools, setTools)} className="bg-red-100 text-red-600 h-9 w-9 rounded-md flex-shrink-0 hover:bg-red-200">&times;</button>
                                </div>
                             ))}
                             <button onClick={() => addListItem(tools, setTools, { name: '' })} className="text-sm font-semibold text-blue-600">+ Add Tool</button>
                         </div>

                        {/* Steps */}
                        {steps.map((step, index) => (
                            <div key={index} className="p-4 bg-slate-50 rounded-lg border border-slate-200 relative">
                                <button onClick={() => removeListItem(index, steps, setSteps)} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full h-6 w-6 flex items-center justify-center hover:bg-red-600" title="Remove Step">&times;</button>
                                <h3 className="font-semibold mb-2">Step {index + 1}</h3>
                                <div className="space-y-2">
                                    <div>
                                        <label className={labelClasses}>Step Name*</label>
                                        <input value={step.name} onChange={e => updateStep(index, 'name', e.target.value)} className={formFieldClasses} placeholder="e.g., Drape the tie" />
                                    </div>
                                    <div>
                                        <label className={labelClasses}>Step Text*</label>
                                        <textarea value={step.text} onChange={e => updateStep(index, 'text', e.target.value)} className={formFieldClasses} rows={3} placeholder="Describe the action..."></textarea>
                                    </div>
                                    <div>
                                        <label className={labelClasses}>Step Image URL</label>
                                        <input value={step.imageUrl} onChange={e => updateStep(index, 'imageUrl', e.target.value)} className={formFieldClasses} placeholder="https://example.com/step1.jpg" />
                                    </div>
                                </div>
                            </div>
                        ))}
                         <button onClick={() => addListItem(steps, setSteps, { name: '', text: '', imageUrl: '' })} className="w-full bg-blue-100 text-blue-700 font-bold py-2 px-4 rounded-md hover:bg-blue-200 transition-colors">
                            + Add Step
                        </button>
                    </div>
                </div>

                <div className="sticky top-24 self-start">
                    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <h2 className="text-xl font-bold text-slate-900 mb-2">SERP Preview</h2>
                        <div className="border border-slate-200 rounded-lg p-4">
                            <p className="text-sm text-slate-500">yourwebsite.com/your-guide</p>
                            <h3 className="text-lg text-blue-700">{name || "Your How-to Guide Title"}</h3>
                            <p className="text-sm text-slate-600">{description || "This is how your description might appear in search results..."}</p>
                            <div className="mt-3 text-sm space-y-2">
                                {steps.filter(p => p.name.trim()).slice(0, 3).map((p, i) => (
                                    <StepPreview key={i} step={p} index={i} />
                                ))}
                                {steps.filter(p => p.name.trim()).length > 3 && <p className="text-slate-500 font-medium">...</p>}
                            </div>
                        </div>
                    </div>
                     <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg mt-6">
                        <h2 className="text-xl font-bold text-slate-900 mb-2">JSON-LD Schema</h2>
                        {jsonLdOutput ? (
                             <CodeBlock code={jsonLdOutput} onCopy={handleCopy} isCopied={copied} />
                        ) : (
                            <div className="text-center p-8 bg-slate-50 rounded-md text-slate-500">
                                Your schema will appear here once you add a title and at least one step.
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default HowToSchemaGenerator;