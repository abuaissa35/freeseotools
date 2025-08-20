
import React, { useState, useEffect } from 'react';
import type { VideoSchemaData } from '../../types';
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

interface VideoSchemaGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const VideoSchemaGenerator: React.FC<VideoSchemaGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const [formData, setFormData] = useState<VideoSchemaData>({
        name: '',
        description: '',
        thumbnailUrl: '',
        uploadDate: new Date().toISOString().split('T')[0],
        duration: '',
        contentUrl: '',
        publisher: {
            name: '',
            logoUrl: ''
        }
    });
    const [jsonLdOutput, setJsonLdOutput] = useState('');
    const [copied, setCopied] = useState(false);
    
    useEffect(() => {
        if (!formData.name.trim() || !formData.thumbnailUrl.trim() || !formData.contentUrl.trim()) {
            setJsonLdOutput('');
            return;
        }

        const schema: any = {
            "@context": "https://schema.org",
            "@type": "VideoObject",
            "name": formData.name,
            "description": formData.description,
            "thumbnailUrl": formData.thumbnailUrl,
            "uploadDate": formData.uploadDate,
            "duration": formData.duration || undefined,
            "contentUrl": formData.contentUrl,
            "publisher": {
                "@type": "Organization",
                "name": formData.publisher.name,
                "logo": {
                    "@type": "ImageObject",
                    "url": formData.publisher.logoUrl
                }
            },
        };

        // Cleanup undefined fields
        if (!schema.duration) delete schema.duration;
        if (!schema.publisher.name) delete schema.publisher;
        else if (!schema.publisher.logo.url) delete schema.publisher.logo;
        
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

    const handlePublisherChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            publisher: {
                ...prev.publisher,
                [name]: value
            }
        }));
    };
    
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    
    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Video Schema Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Get rich snippets for your videos in Google Search with VideoObject structured data.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                    <h2 className="text-xl font-bold text-slate-900 mb-4">Video Details</h2>
                    <div className="space-y-4 max-h-[80vh] overflow-y-auto pr-2">
                        <div>
                            <label htmlFor="name" className={labelClasses}>Video Title*</label>
                            <input id="name" name="name" value={formData.name} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., How to Make Sourdough Bread" />
                        </div>
                        <div>
                            <label htmlFor="description" className={labelClasses}>Video Description*</label>
                            <textarea id="description" name="description" value={formData.description} onChange={handleInputChange} className={formFieldClasses} rows={3} placeholder="A short description of your video's content..."></textarea>
                        </div>
                        <div>
                            <label htmlFor="thumbnailUrl" className={labelClasses}>Thumbnail URL*</label>
                            <input id="thumbnailUrl" name="thumbnailUrl" type="url" value={formData.thumbnailUrl} onChange={handleInputChange} className={formFieldClasses} placeholder="https://example.com/thumbnail.jpg" />
                        </div>
                        <div>
                            <label htmlFor="contentUrl" className={labelClasses}>Video Content URL*</label>
                            <input id="contentUrl" name="contentUrl" type="url" value={formData.contentUrl} onChange={handleInputChange} className={formFieldClasses} placeholder="https://example.com/video.mp4" />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                               <label htmlFor="uploadDate" className={labelClasses}>Upload Date</label>
                               <input id="uploadDate" name="uploadDate" type="date" value={formData.uploadDate} onChange={handleInputChange} className={formFieldClasses} />
                           </div>
                           <div>
                               <label htmlFor="duration" className={labelClasses}>Duration (ISO 8601)</label>
                               <input id="duration" name="duration" value={formData.duration} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., PT15M33S" />
                           </div>
                        </div>

                         <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                             <h3 className="font-semibold mb-2">Publisher Details</h3>
                             <div className="space-y-2">
                                <input name="name" value={formData.publisher.name} onChange={handlePublisherChange} className={formFieldClasses} placeholder="Publisher Name (e.g., Your Channel Name)" />
                                <input name="logoUrl" value={formData.publisher.logoUrl} onChange={handlePublisherChange} className={formFieldClasses} placeholder="Publisher Logo URL (e.g., https://.../logo.png)" type="url" />
                             </div>
                         </div>
                    </div>
                </div>

                <div className="sticky top-24 self-start">
                    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <h2 className="text-xl font-bold text-slate-900 mb-2">SERP Preview</h2>
                        <div className="border border-slate-200 rounded-lg p-4">
                            <p className="text-sm text-slate-500">yourwebsite.com/videos</p>
                            <div className="flex gap-4 mt-2">
                                <div className="w-24 h-16 bg-slate-200 rounded-md flex-shrink-0">
                                    {formData.thumbnailUrl && <img src={formData.thumbnailUrl} alt="Video thumbnail preview" className="w-full h-full object-cover rounded-md" />}
                                </div>
                                <div>
                                    <h3 className="font-semibold text-blue-700">{formData.name || "Your Video Title"}</h3>
                                    <p className="text-xs text-slate-500">{formData.publisher.name || "Your Channel"}</p>
                                </div>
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

export default VideoSchemaGenerator;