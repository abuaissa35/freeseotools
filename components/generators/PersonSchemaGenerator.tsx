
import React, { useState, useEffect } from 'react';
import type { PersonSchemaData } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';

// --- UI COMPONENTS ---

const CodeBlock: React.FC<{ code: string; onCopy: () => void; isCopied: boolean }> = ({ code, onCopy, isCopied }) => (
    <div className="relative group">
        <pre className="bg-slate-800 text-white p-4 rounded-lg overflow-x-auto text-sm">
            <code dangerouslySetInnerHTML={{ __html: code }} />
        </pre>
        <button
            onClick={onCopy}
            className="absolute top-2 right-2 bg-slate-600 hover:bg-slate-500 text-white text-xs font-bold py-1 px-2 rounded-md opacity-0 group-hover:opacity-100 transition-opacity"
        >
            {isCopied ? 'Copied!' : 'Copy Script'}
        </button>
    </div>
);


// --- MAIN COMPONENT ---

interface PersonSchemaGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const PersonSchemaGenerator: React.FC<PersonSchemaGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const [formData, setFormData] = useState<PersonSchemaData>({
        personType: 'Person',
        name: '',
        url: '',
        image: '',
        description: '',
        jobTitle: '',
        worksFor: { name: '', url: '' },
        knowsAbout: '',
        award: '',
        alumniOf: '',
        sameAs: [''],
        publishingPrinciples: '',
    });
    const [jsonLdOutput, setJsonLdOutput] = useState('');
    const [copied, setCopied] = useState(false);
    
    useEffect(() => {
        const schema: any = {
            "@context": "https://schema.org",
            "@type": formData.personType === 'Author' ? ["Person", "Author"] : "Person",
        };

        if (formData.name) schema.name = formData.name;
        if (formData.url) schema.url = formData.url;
        if (formData.image) schema.image = formData.image;
        if (formData.description) schema.description = formData.description;
        if (formData.jobTitle) schema.jobTitle = formData.jobTitle;

        if (formData.worksFor.name) {
            schema.worksFor = {
                "@type": "Organization",
                "name": formData.worksFor.name,
            };
            if(formData.worksFor.url) schema.worksFor.url = formData.worksFor.url;
        }

        if (formData.knowsAbout) schema.knowsAbout = formData.knowsAbout.split(',').map(s => s.trim()).filter(Boolean);
        if (formData.award) schema.award = formData.award.split(',').map(s => s.trim()).filter(Boolean);
        if (formData.alumniOf) schema.alumniOf = { "@type": "EducationalOrganization", "name": formData.alumniOf };
        
        const validSameAs = formData.sameAs.filter(s => s.trim());
        if (validSameAs.length > 0) schema.sameAs = validSameAs;
        
        if (formData.personType === 'Author' && formData.publishingPrinciples) {
            schema.publishingPrinciples = formData.publishingPrinciples;
        }
        
        const fullScript = `<script type="application/ld+json">\n${JSON.stringify(schema, null, 2)}\n</script>`;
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
    }, [formData]);

    const handleCopy = () => {
        const plainJson = jsonLdOutput.replace(/<span class=".*?">(.*?)<\/span>/g, '$1');
        const scriptToCopy = `<script type="application/ld+json">\n${plainJson}\n</script>`;
        navigator.clipboard.writeText(scriptToCopy);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };
    
    const handleReset = () => {
        setFormData({
            personType: 'Person', name: '', url: '', image: '', description: '', jobTitle: '',
            worksFor: { name: '', url: '' }, knowsAbout: '', award: '', alumniOf: '', sameAs: [''], publishingPrinciples: '',
        });
    }

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        if (name === "worksForName") {
             setFormData(prev => ({...prev, worksFor: {...prev.worksFor, name: value}}));
        } else if (name === "worksForUrl") {
             setFormData(prev => ({...prev, worksFor: {...prev.worksFor, url: value}}));
        }
        else {
            setFormData(prev => ({...prev, [name]: value}));
        }
    };
    
    const handleSameAsChange = (index: number, value: string) => {
        const newSameAs = [...formData.sameAs];
        newSameAs[index] = value;
        setFormData(prev => ({ ...prev, sameAs: newSameAs }));
    };
    
    const addSameAs = () => setFormData(prev => ({ ...prev, sameAs: [...prev.sameAs, ''] }));
    const removeSameAs = (index: number) => setFormData(prev => ({ ...prev, sameAs: prev.sameAs.filter((_, i) => i !== index) }));

    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    
    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-6 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Person Schema Generator for E-E-A-T</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Boost your website's E-E-A-T signals with comprehensive 'Person' schema markup.</p>
            </header>
            
            <div className="max-w-6xl mx-auto bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                <h2 className="text-xl font-bold text-slate-800 mb-2">How to Use the Generator</h2>
                <ol className="list-decimal list-inside text-slate-600 space-y-1 text-sm mb-6">
                    <li>Select the Person Type to see recommended fields.</li>
                    <li>Fill in as much detail as possible. Fields marked with an asterisk (*) are highly recommended.</li>
                    <li>The JSON-LD script will update in real-time.</li>
                    <li>Click "Copy Script" and paste the code into the `<head>` section of your webpage.</li>
                    <li>Test your URL with the Google Rich Results Test tool.</li>
                </ol>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div>
                        <h2 className="text-xl font-bold text-slate-800 mb-4">Your Details</h2>
                        <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
                             <div>
                                <label htmlFor="personType" className={labelClasses}>Person Type</label>
                                <select id="personType" name="personType" value={formData.personType} onChange={handleInputChange} className={formFieldClasses}>
                                    <option value="Person">Person</option>
                                    <option value="Author">Author</option>
                                </select>
                            </div>
                            <div>
                                <label htmlFor="name" className={labelClasses}>Full Name*</label>
                                <input id="name" name="name" value={formData.name} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., John Doe" />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label htmlFor="url" className={labelClasses}>Website/Profile URL*</label>
                                    <input id="url" name="url" type="url" value={formData.url} onChange={handleInputChange} className={formFieldClasses} placeholder="https://example.com/about" />
                                </div>
                                 <div>
                                    <label htmlFor="image" className={labelClasses}>Profile Photo URL*</label>
                                    <input id="image" name="image" type="url" value={formData.image} onChange={handleInputChange} className={formFieldClasses} placeholder="https://example.com/photo.jpg" />
                                </div>
                            </div>
                            <div>
                                <label htmlFor="description" className={labelClasses}>Short Bio/Description*</label>
                                <textarea id="description" name="description" value={formData.description} onChange={handleInputChange} className={formFieldClasses} rows={3} placeholder="A short bio..."></textarea>
                            </div>
                             <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 space-y-3">
                                <h3 className="font-semibold text-slate-800">Professional Details</h3>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label htmlFor="jobTitle" className={labelClasses}>Job Title</label>
                                        <input id="jobTitle" name="jobTitle" value={formData.jobTitle} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., CEO" />
                                    </div>
                                    <div>
                                        <label htmlFor="worksForName" className={labelClasses}>Works For</label>
                                        <input id="worksForName" name="worksForName" value={formData.worksFor.name} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., Acme Inc." />
                                    </div>
                                </div>
                             </div>
                            
                            <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 space-y-3">
                                <h3 className="font-semibold text-slate-800">E-E-A-T & Credibility Fields</h3>
                                 <div>
                                    <label htmlFor="knowsAbout" className={labelClasses}>Area of Expertise (comma-separated)</label>
                                    <input id="knowsAbout" name="knowsAbout" value={formData.knowsAbout} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., SEO, digital marketing" />
                                </div>
                                <div>
                                    <label htmlFor="alumniOf" className={labelClasses}>Education (Alumni Of)</label>
                                    <input id="alumniOf" name="alumniOf" value={formData.alumniOf} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., Harvard University" />
                                </div>
                                <div className="space-y-2">
                                    <label className={labelClasses}>Profiles, Publications, Mentions (sameAs)*</label>
                                    {formData.sameAs.map((url, index) => (
                                        <div key={index} className="flex items-center gap-2">
                                            <input type="url" value={url} onChange={e => handleSameAsChange(index, e.target.value)} className={formFieldClasses} placeholder="https://linkedin.com/in/johndoe" />
                                            <button onClick={() => removeSameAs(index)} className="bg-red-100 text-red-600 h-9 w-9 rounded-md flex-shrink-0 hover:bg-red-200">&times;</button>
                                        </div>
                                    ))}
                                     <button onClick={addSameAs} className="text-sm font-semibold text-blue-600">+ Add Profile</button>
                                </div>
                                {formData.personType === 'Author' && (
                                     <div>
                                        <label htmlFor="publishingPrinciples" className={labelClasses}>Publishing Principles URL</label>
                                        <input id="publishingPrinciples" name="publishingPrinciples" type="url" value={formData.publishingPrinciples} onChange={handleInputChange} className={formFieldClasses} placeholder="https://example.com/ethics" />
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="sticky top-24 self-start">
                        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                            <h2 className="text-xl font-bold text-slate-900 mb-2">Generated JSON-LD Schema</h2>
                            {jsonLdOutput ? (
                                <CodeBlock code={jsonLdOutput} onCopy={handleCopy} isCopied={copied} />
                            ) : (
                                <div className="text-center p-8 bg-slate-50 rounded-md text-slate-500">
                                    Your schema will appear here once you fill out the required fields.
                                </div>
                            )}
                            <div className="flex gap-4 mt-4">
                                <a href="https://search.google.com/test/rich-results" target="_blank" rel="noopener noreferrer" className="w-full text-center bg-blue-600 text-white font-bold py-2 px-4 rounded-md hover:bg-blue-700">Test with Google</a>
                                <button onClick={handleReset} className="w-full text-center bg-slate-200 text-slate-700 font-bold py-2 px-4 rounded-md hover:bg-slate-300">Reset Form</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default PersonSchemaGenerator;
