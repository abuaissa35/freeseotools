
import React, { useState, useEffect } from 'react';
import type { JobPostingSchemaData, EmploymentType } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';

const employmentTypes: { id: EmploymentType; label: string }[] = [
    { id: 'FULL_TIME', label: 'Full-time' },
    { id: 'PART_TIME', label: 'Part-time' },
    { id: 'CONTRACTOR', label: 'Contractor' },
    { id: 'TEMPORARY', label: 'Temporary' },
    { id: 'INTERN', label: 'Internship' },
    { id: 'VOLUNTEER', label: 'Volunteer' },
];

const salaryUnits: JobPostingSchemaData['baseSalary']['value']['unitText'][] = ["HOUR", "DAY", "WEEK", "MONTH", "YEAR"];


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

interface JobPostingSchemaGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const JobPostingSchemaGenerator: React.FC<JobPostingSchemaGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const [formData, setFormData] = useState<Partial<JobPostingSchemaData>>({
        title: '',
        description: '',
        employmentType: ['FULL_TIME'],
        datePosted: new Date().toISOString().split('T')[0],
        validThrough: '',
        hiringOrganization: { name: '', website: '', logo: '' },
        jobLocation: { streetAddress: '', addressLocality: '', addressRegion: '', postalCode: '', addressCountry: 'US' },
        isRemote: false,
        baseSalary: {
            currency: 'USD',
            value: { unitText: 'YEAR' }
        }
    });
    const [jsonLdOutput, setJsonLdOutput] = useState('');
    const [copied, setCopied] = useState(false);
    
    useEffect(() => {
        if (!formData.title?.trim() || !formData.hiringOrganization?.name.trim()) {
            setJsonLdOutput('');
            return;
        }

        const schema: any = {
            "@context": "https://schema.org",
            "@type": "JobPosting",
            "title": formData.title,
            "description": formData.description ? `<p>${formData.description.replace(/\n/g, '</p><p>')}</p>` : undefined,
            "hiringOrganization": {
                "@type": "Organization",
                "name": formData.hiringOrganization.name,
                "sameAs": formData.hiringOrganization.website || undefined,
                "logo": formData.hiringOrganization.logo || undefined
            },
            "employmentType": formData.employmentType,
            "datePosted": formData.datePosted,
            "validThrough": formData.validThrough || undefined,
            "jobLocation": formData.isRemote 
                ? { "@type": "VirtualLocation" } 
                : { "@type": "Place", "address": { "@type": "PostalAddress", ...formData.jobLocation } },
            "baseSalary": formData.baseSalary?.value?.minValue || formData.baseSalary?.value?.maxValue ? {
                "@type": "MonetaryAmount",
                "currency": formData.baseSalary.currency,
                "value": {
                    "@type": "QuantitativeValue",
                    "minValue": formData.baseSalary.value.minValue || undefined,
                    "maxValue": formData.baseSalary.value.maxValue || undefined,
                    "unitText": formData.baseSalary.value.unitText
                }
            } : undefined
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
    
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        if (type === 'checkbox') {
             setFormData(prev => ({ ...prev, [name]: (e.target as HTMLInputElement).checked }));
        } else {
             setFormData(prev => ({ ...prev, [name]: value }));
        }
    };

    const handleNestedChange = (parent: string, field: string, value: string) => {
        setFormData(prev => ({
            ...prev,
            [parent]: {
                ...(prev[parent as keyof typeof prev] as object),
                [field]: value,
            }
        }));
    };
    
    const handleSalaryValueChange = (field: 'minValue' | 'maxValue' | 'unitText', value: string) => {
        setFormData(prev => ({
            ...prev,
            baseSalary: {
                ...(prev.baseSalary!),
                value: {
                    ...(prev.baseSalary!.value),
                    [field]: value,
                }
            }
        }));
    };
    
    const handleEmploymentTypeChange = (type: EmploymentType) => {
        setFormData(prev => {
            const currentTypes = prev.employmentType || [];
            if (currentTypes.includes(type)) {
                return { ...prev, employmentType: currentTypes.filter(t => t !== type) };
            } else {
                return { ...prev, employmentType: [...currentTypes, type] };
            }
        });
    };

    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    
    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Job Posting Schema Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Get your job listings included in Google for Jobs results with structured data.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                    <h2 className="text-xl font-bold text-slate-900 mb-4">Job Details</h2>
                    <div className="space-y-4 max-h-[80vh] overflow-y-auto pr-2">
                        {/* Job Details */}
                        <div>
                            <label htmlFor="title" className={labelClasses}>Job Title*</label>
                            <input id="title" name="title" value={formData.title} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., Senior Software Engineer" />
                        </div>
                        <div>
                            <label htmlFor="description" className={labelClasses}>Job Description*</label>
                            <textarea id="description" name="description" value={formData.description} onChange={handleInputChange} className={formFieldClasses} rows={5} placeholder="Describe the role, responsibilities, and qualifications..."></textarea>
                        </div>
                         <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                             <h3 className="font-semibold mb-2">Hiring Organization</h3>
                             <div className="space-y-2">
                                <input value={formData.hiringOrganization?.name} onChange={e => handleNestedChange('hiringOrganization', 'name', e.target.value)} className={formFieldClasses} placeholder="Company Name*" />
                                <input value={formData.hiringOrganization?.website} onChange={e => handleNestedChange('hiringOrganization', 'website', e.target.value)} className={formFieldClasses} placeholder="Company Website URL" />
                             </div>
                         </div>
                        <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                            <h3 className="font-semibold mb-2">Employment Type</h3>
                             <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                                 {employmentTypes.map(type => (
                                     <label key={type.id} className="flex items-center gap-2">
                                         <input type="checkbox" checked={formData.employmentType?.includes(type.id)} onChange={() => handleEmploymentTypeChange(type.id)} className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                                         <span className="text-sm">{type.label}</span>
                                     </label>
                                 ))}
                            </div>
                        </div>

                        {/* Location */}
                         <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                            <label className="flex items-center gap-2 cursor-pointer mb-3">
                                <input type="checkbox" name="isRemote" checked={formData.isRemote} onChange={handleInputChange} className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                                This is a Remote Job
                            </label>
                            {!formData.isRemote && (
                                <div className="space-y-2">
                                    <input value={formData.jobLocation?.streetAddress} onChange={e => handleNestedChange('jobLocation', 'streetAddress', e.target.value)} className={formFieldClasses} placeholder="Street Address" />
                                    <div className="grid grid-cols-3 gap-2">
                                        <input value={formData.jobLocation?.addressLocality} onChange={e => handleNestedChange('jobLocation', 'addressLocality', e.target.value)} className={formFieldClasses} placeholder="City" />
                                        <input value={formData.jobLocation?.addressRegion} onChange={e => handleNestedChange('jobLocation', 'addressRegion', e.target.value)} className={formFieldClasses} placeholder="State" />
                                        <input value={formData.jobLocation?.postalCode} onChange={e => handleNestedChange('jobLocation', 'postalCode', e.target.value)} className={formFieldClasses} placeholder="Zip Code" />
                                    </div>
                                </div>
                             )}
                        </div>
                        
                         {/* Salary */}
                         <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                             <h3 className="font-semibold mb-2">Base Salary (Optional)</h3>
                             <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                                 <input value={formData.baseSalary?.value.minValue} onChange={e => handleSalaryValueChange('minValue', e.target.value)} className={formFieldClasses} placeholder="Min Value" type="number" />
                                 <input value={formData.baseSalary?.value.maxValue} onChange={e => handleSalaryValueChange('maxValue', e.target.value)} className={formFieldClasses} placeholder="Max Value" type="number" />
                                 <select value={formData.baseSalary?.value.unitText} onChange={e => handleSalaryValueChange('unitText', e.target.value as any)} className={formFieldClasses}>
                                    {salaryUnits.map(u => <option key={u}>{u}</option>)}
                                 </select>
                             </div>
                         </div>
                    </div>
                </div>

                <div className="sticky top-24 self-start">
                    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <h2 className="text-xl font-bold text-slate-900 mb-2">Google for Jobs Preview</h2>
                        <div className="border border-slate-200 rounded-lg p-4">
                            <div className="flex items-center gap-3">
                                 <div className="w-12 h-12 bg-slate-200 rounded-md flex-shrink-0"></div>
                                 <div>
                                    <h3 className="font-bold text-blue-700">{formData.title || "Your Job Title"}</h3>
                                    <p className="text-sm font-semibold text-slate-800">{formData.hiringOrganization?.name || "Your Company"}</p>
                                    <p className="text-xs text-slate-500">{formData.isRemote ? 'Remote' : `${formData.jobLocation?.addressLocality}, ${formData.jobLocation?.addressRegion}`}</p>
                                 </div>
                            </div>
                             <div className="mt-2 text-xs text-slate-600 flex items-center gap-2">
                                <span>{formData.employmentType?.join(', ')}</span>
                                {formData.baseSalary?.value.minValue && <span>- Est. Salary</span>}
                             </div>
                        </div>
                    </div>
                     <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg mt-6">
                        <h2 className="text-xl font-bold text-slate-900 mb-2">JSON-LD Schema</h2>
                        {jsonLdOutput ? (
                             <CodeBlock code={jsonLdOutput} onCopy={handleCopy} isCopied={copied} />
                        ) : (
                            <div className="text-center p-8 bg-slate-50 rounded-md text-slate-500">
                                Your schema will appear here once you fill out the required fields.
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default JobPostingSchemaGenerator;
