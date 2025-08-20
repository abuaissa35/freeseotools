
import React, { useState, useEffect } from 'react';
import type { ArticleSchemaData, ArticleType } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';

const articleTypes: { id: ArticleType; label: string }[] = [
    { id: 'Article', label: 'Article' },
    { id: 'NewsArticle', label: 'News Article' },
    { id: 'BlogPosting', label: 'Blog Posting' },
];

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

interface ArticleSchemaGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const ArticleSchemaGenerator: React.FC<ArticleSchemaGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const [formData, setFormData] = useState<ArticleSchemaData>({
        articleType: 'Article',
        headline: '',
        authorName: '',
        publisherName: '',
        publisherLogoUrl: '',
        imageUrl: '',
        datePublished: new Date().toISOString().split('T')[0],
        dateModified: '',
    });
    const [jsonLdOutput, setJsonLdOutput] = useState('');
    const [copied, setCopied] = useState(false);
    
    useEffect(() => {
        if (!formData.headline.trim() || !formData.authorName.trim() || !formData.publisherName.trim()) {
            setJsonLdOutput('');
            return;
        }

        const schema: any = {
            "@context": "https://schema.org",
            "@type": formData.articleType,
            "headline": formData.headline,
            "image": formData.imageUrl || undefined,
            "author": {
                "@type": "Person",
                "name": formData.authorName
            },
            "publisher": {
                "@type": "Organization",
                "name": formData.publisherName,
                "logo": {
                    "@type": "ImageObject",
                    "url": formData.publisherLogoUrl
                }
            },
            "datePublished": formData.datePublished || undefined,
            "dateModified": formData.dateModified || undefined,
        };
        
        // Cleanup undefined fields
        if (!schema.image) delete schema.image;
        if (!schema.publisher.logo.url) delete schema.publisher.logo;
        if (!schema.dateModified) delete schema.dateModified;
        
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

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({...prev, [name]: value}));
    };
    
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    
    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Article Schema Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Generate structured data for your articles to enable rich snippets in search results.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                    <h2 className="text-xl font-bold text-slate-900 mb-4">Article Details</h2>
                    <div className="space-y-4 max-h-[80vh] overflow-y-auto pr-2">
                        <div>
                            <label className={labelClasses}>Article Type</label>
                            <div className="flex flex-wrap gap-3">
                                {articleTypes.map(type => (
                                    <label key={type.id} className="flex items-center gap-2 cursor-pointer">
                                        <input
                                            type="radio"
                                            name="articleType"
                                            value={type.id}
                                            checked={formData.articleType === type.id}
                                            onChange={e => setFormData(p => ({ ...p, articleType: e.target.value as ArticleType }))}
                                            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-slate-300"
                                        />
                                        <span className="text-sm">{type.label}</span>
                                    </label>
                                ))}
                            </div>
                        </div>
                        <div>
                            <label htmlFor="headline" className={labelClasses}>Headline*</label>
                            <input id="headline" name="headline" value={formData.headline} onChange={handleInputChange} className={formFieldClasses} placeholder="Your article's main title" />
                        </div>
                        <div>
                            <label htmlFor="authorName" className={labelClasses}>Author Name*</label>
                            <input id="authorName" name="authorName" value={formData.authorName} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., John Doe" />
                        </div>
                         <div>
                            <label htmlFor="publisherName" className={labelClasses}>Publisher Name*</label>
                            <input id="publisherName" name="publisherName" value={formData.publisherName} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., The Daily News" />
                        </div>
                        <div>
                            <label htmlFor="publisherLogoUrl" className={labelClasses}>Publisher Logo URL</label>
                            <input id="publisherLogoUrl" name="publisherLogoUrl" value={formData.publisherLogoUrl} onChange={handleInputChange} className={formFieldClasses} placeholder="https://example.com/logo.png" />
                        </div>
                         <div>
                            <label htmlFor="imageUrl" className={labelClasses}>Featured Image URL</label>
                            <input id="imageUrl" name="imageUrl" value={formData.imageUrl} onChange={handleInputChange} className={formFieldClasses} placeholder="https://example.com/article-image.jpg" />
                        </div>
                         <div className="grid grid-cols-2 gap-4">
                             <div>
                                <label htmlFor="datePublished" className={labelClasses}>Date Published</label>
                                <input type="date" id="datePublished" name="datePublished" value={formData.datePublished} onChange={handleInputChange} className={formFieldClasses} />
                            </div>
                            <div>
                                <label htmlFor="dateModified" className={labelClasses}>Date Modified</label>
                                <input type="date" id="dateModified" name="dateModified" value={formData.dateModified} onChange={handleInputChange} className={formFieldClasses} />
                            </div>
                         </div>
                    </div>
                </div>

                <div className="sticky top-24 self-start">
                    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <h2 className="text-xl font-bold text-slate-900 mb-2">SERP Preview</h2>
                        <div className="border border-slate-200 rounded-lg p-4">
                            <p className="text-sm text-slate-500">yourwebsite.com/your-article</p>
                            <h3 className="text-lg text-blue-700">{formData.headline || "Your Article Headline"}</h3>
                            <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
                                {formData.publisherName && <span>{formData.publisherName} - </span>}
                                <span>{new Date(formData.datePublished).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</span>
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

export default ArticleSchemaGenerator;
