
import React, { useState, useEffect } from 'react';
import type { CourseSchemaData } from '../../types';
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
            {isCopied ? 'Copied!' : 'Copy'}
        </button>
    </div>
);


// --- MAIN COMPONENT ---

interface CourseSchemaGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const CourseSchemaGenerator: React.FC<CourseSchemaGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const [formData, setFormData] = useState<CourseSchemaData>({
        courseName: '',
        description: '',
        provider: {
            name: '',
            url: ''
        },
        instructor: {
            name: '',
            title: ''
        }
    });
    const [jsonLdOutput, setJsonLdOutput] = useState('');
    const [copied, setCopied] = useState(false);
    
    useEffect(() => {
        if (!formData.courseName.trim() || !formData.provider.name.trim()) {
            setJsonLdOutput('');
            return;
        }

        const schema: any = {
            "@context": "https://schema.org",
            "@type": "Course",
            "name": formData.courseName,
            "description": formData.description,
            "provider": {
                "@type": "Organization",
                "name": formData.provider.name,
                "sameAs": formData.provider.url || undefined
            },
            "hasCourseInstance": {
                 "@type": "CourseInstance",
                 "instructor": formData.instructor.name ? {
                    "@type": "Person",
                    "name": formData.instructor.name
                 } : undefined
            }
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
        const { name, value } = e.target;
        setFormData(prev => ({...prev, [name]: value}));
    };

    const handleNestedChange = (parent: 'provider' | 'instructor', field: string, value: string) => {
        setFormData(prev => ({
            ...prev,
            [parent]: {
                ...prev[parent],
                [field]: value
            }
        }));
    };
    
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    
    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Course Schema Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Generate structured data for your educational courses to improve search visibility.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                    <h2 className="text-xl font-bold text-slate-900 mb-4">Course Details</h2>
                    <div className="space-y-4 max-h-[80vh] overflow-y-auto pr-2">
                        <div>
                            <label htmlFor="courseName" className={labelClasses}>Course Name*</label>
                            <input id="courseName" name="courseName" value={formData.courseName} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., Introduction to Digital Marketing" />
                        </div>
                        <div>
                            <label htmlFor="description" className={labelClasses}>Course Description*</label>
                            <textarea id="description" name="description" value={formData.description} onChange={handleInputChange} className={formFieldClasses} rows={3} placeholder="A brief summary of what the course covers..."></textarea>
                        </div>

                        <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                             <h3 className="font-semibold mb-2">Provider Details</h3>
                             <div className="space-y-2">
                                <input value={formData.provider.name} onChange={e => handleNestedChange('provider', 'name', e.target.value)} className={formFieldClasses} placeholder="Provider Name (e.g., Coursera, Your University)*" />
                                <input value={formData.provider.url} onChange={e => handleNestedChange('provider', 'url', e.target.value)} className={formFieldClasses} placeholder="Provider URL (e.g., https://coursera.org)" type="url" />
                             </div>
                         </div>
                        
                         <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                             <h3 className="font-semibold mb-2">Instructor Details</h3>
                             <div className="space-y-2">
                                <input value={formData.instructor.name} onChange={e => handleNestedChange('instructor', 'name', e.target.value)} className={formFieldClasses} placeholder="Instructor Name (e.g., John Doe)" />
                                <input value={formData.instructor.title} onChange={e => handleNestedChange('instructor', 'title', e.target.value)} className={formFieldClasses} placeholder="Instructor Title (e.g., Professor of Marketing)" />
                             </div>
                         </div>
                    </div>
                </div>

                <div className="sticky top-24 self-start">
                    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <h2 className="text-xl font-bold text-slate-900 mb-2">SERP Preview</h2>
                        <div className="border border-slate-200 rounded-lg p-4">
                            <p className="text-sm text-slate-500">{formData.provider.url.replace(/https?:\/\//, '') || 'your-website.com/course'}</p>
                            <h3 className="text-lg text-blue-700">{formData.courseName || "Your Course Name"}</h3>
                            <div className="text-xs text-slate-500 mt-1">
                                <span>Provider: {formData.provider.name || 'Your University'}</span>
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

export default CourseSchemaGenerator;
