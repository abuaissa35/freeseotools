
import React, { useState, useEffect } from 'react';
import type { LocalBusinessSchemaData, OpeningHours, PostalAddress } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';

const daysOfWeek = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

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
            {isCopied ? 'Copied!' : 'Copy'}
        </button>
    </div>
);


// --- MAIN COMPONENT ---

interface BusinessSchemaGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const BusinessSchemaGenerator: React.FC<BusinessSchemaGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const [formData, setFormData] = useState<Partial<LocalBusinessSchemaData>>({
        name: '',
        businessType: 'LocalBusiness',
        url: '',
        logoUrl: '',
        telephone: '',
        address: {
            streetAddress: '',
            addressLocality: '',
            addressRegion: '',
            postalCode: '',
            addressCountry: 'US',
        },
        openingHours: daysOfWeek.map(day => ({ dayOfWeek: `https://schema.org/${day}`, opens: '09:00', closes: '17:00' }))
    });
    const [jsonLdOutput, setJsonLdOutput] = useState('');
    const [copied, setCopied] = useState(false);
    
    useEffect(() => {
        if (!formData.name?.trim()) {
            setJsonLdOutput('');
            return;
        }

        const schema: any = {
            "@context": "https://schema.org",
            "@type": formData.businessType || "LocalBusiness",
            "name": formData.name,
            "url": formData.url || undefined,
            "logo": formData.logoUrl || undefined,
            "telephone": formData.telephone || undefined,
            "address": {
                "@type": "PostalAddress",
                ...formData.address
            },
            "openingHoursSpecification": formData.openingHours?.filter(h => h.opens && h.closes).map(h => ({
                "@type": "OpeningHoursSpecification",
                "dayOfWeek": h.dayOfWeek,
                "opens": h.opens,
                "closes": h.closes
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
    }, [formData]);

    const handleCopy = () => {
        const plainJson = jsonLdOutput.replace(/<span class=".*?">(.*?)<\/span>/g, '$1');
        navigator.clipboard.writeText(plainJson);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({...prev, [name]: value}));
    };
    
    const handleAddressChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            address: {
                ...prev.address!,
                [name as keyof PostalAddress]: value,
            },
        }));
    };

    const handleHoursChange = (index: number, field: 'opens' | 'closes', value: string) => {
        setFormData(prev => {
            const newHours = [...(prev.openingHours || [])];
            newHours[index] = { ...newHours[index], [field]: value };
            return { ...prev, openingHours: newHours };
        });
    };
    

    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    
    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Local Business Schema Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Improve your local SEO and visibility in Google Maps with structured data.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                    <h2 className="text-xl font-bold text-slate-900 mb-4">Your Business Details</h2>
                    <div className="space-y-4 max-h-[80vh] overflow-y-auto pr-2">
                        <div>
                            <label htmlFor="name" className={labelClasses}>Business Name*</label>
                            <input id="name" name="name" value={formData.name} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., Joe's Pizza" />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="businessType" className={labelClasses}>Business Type</label>
                                <input id="businessType" name="businessType" value={formData.businessType} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., Restaurant" />
                            </div>
                             <div>
                                <label htmlFor="telephone" className={labelClasses}>Telephone</label>
                                <input id="telephone" name="telephone" type="tel" value={formData.telephone} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., +1-555-123-4567" />
                            </div>
                        </div>
                         <div>
                            <label htmlFor="url" className={labelClasses}>Website URL</label>
                            <input id="url" name="url" type="url" value={formData.url} onChange={handleInputChange} className={formFieldClasses} placeholder="https://example.com" />
                        </div>

                         <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                             <h3 className="font-semibold mb-2">Address</h3>
                             <div className="space-y-2">
                                <input name="streetAddress" value={formData.address?.streetAddress} onChange={handleAddressChange} className={formFieldClasses} placeholder="Street Address" />
                                <div className="grid grid-cols-3 gap-2">
                                    <input name="addressLocality" value={formData.address?.addressLocality} onChange={handleAddressChange} className={formFieldClasses} placeholder="City" />
                                    <input name="addressRegion" value={formData.address?.addressRegion} onChange={handleAddressChange} className={formFieldClasses} placeholder="State" />
                                    <input name="postalCode" value={formData.address?.postalCode} onChange={handleAddressChange} className={formFieldClasses} placeholder="Zip Code" />
                                </div>
                             </div>
                         </div>
                        
                         <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                             <h3 className="font-semibold mb-2">Opening Hours</h3>
                             <div className="space-y-2">
                                 {formData.openingHours?.map((hours, index) => (
                                     <div key={index} className="grid grid-cols-3 gap-2 items-center">
                                         <label className="text-sm font-medium text-slate-600">{daysOfWeek[index]}</label>
                                         <input type="time" value={hours.opens} onChange={e => handleHoursChange(index, 'opens', e.target.value)} className={formFieldClasses} />
                                         <input type="time" value={hours.closes} onChange={e => handleHoursChange(index, 'closes', e.target.value)} className={formFieldClasses} />
                                     </div>
                                 ))}
                             </div>
                         </div>
                    </div>
                </div>

                <div className="sticky top-24 self-start">
                    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <h2 className="text-xl font-bold text-slate-900 mb-2">SERP Preview</h2>
                        <div className="border border-slate-200 rounded-lg p-4">
                            <h3 className="text-lg text-blue-700">{formData.name || "Your Business Name"}</h3>
                            <p className="text-sm text-slate-500">
                                {formData.address?.streetAddress && <span>{formData.address.streetAddress}</span>}
                                {formData.address?.addressLocality && <span> - {formData.address.addressLocality}</span>}
                            </p>
                            <p className="text-sm text-green-600 font-semibold mt-1">Open ⋅ Closes 5PM</p>
                        </div>
                    </div>
                     <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg mt-6">
                        <h2 className="text-xl font-bold text-slate-900 mb-2">JSON-LD Schema</h2>
                        {jsonLdOutput ? (
                             <CodeBlock code={jsonLdOutput} onCopy={handleCopy} isCopied={copied} />
                        ) : (
                            <div className="text-center p-8 bg-slate-50 rounded-md text-slate-500">
                                Your schema will appear here once you add a business name.
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default BusinessSchemaGenerator;
