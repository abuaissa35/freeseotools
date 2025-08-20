
import React, { useState, useEffect } from 'react';
import type { ReviewSchemaData, ReviewItemType } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';

const itemTypes: ReviewItemType[] = ['Product', 'Book', 'Movie', 'Recipe', 'SoftwareApplication', 'LocalBusiness'];

// --- UI COMPONENTS ---

const StarRatingInput: React.FC<{ rating: number; setRating: (rating: number) => void }> = ({ rating, setRating }) => (
    <div className="flex items-center">
        {[...Array(5)].map((_, i) => {
            const ratingValue = i + 1;
            return (
                <button
                    key={i}
                    type="button"
                    onClick={() => setRating(ratingValue)}
                    className={`text-3xl focus:outline-none ${ratingValue <= rating ? 'text-yellow-400' : 'text-slate-300'}`}
                >
                    &#9733;
                </button>
            );
        })}
    </div>
);

const StarRatingDisplay: React.FC<{ rating: number }> = ({ rating }) => (
    <div className="flex items-center">
        {[...Array(5)].map((_, i) => (
            <svg key={i} className={`w-4 h-4 ${i < rating ? 'text-yellow-400' : 'text-slate-300'}`} fill="currentColor" viewBox="0 0 20 20">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
        ))}
        <span className="text-xs text-slate-500 ml-1">({rating}.0)</span>
    </div>
);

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

interface ReviewSchemaGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const ReviewSchemaGenerator: React.FC<ReviewSchemaGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const [formData, setFormData] = useState<ReviewSchemaData>({
        itemType: 'Product',
        itemName: '',
        authorName: '',
        ratingValue: 5,
        reviewBody: '',
    });
    const [jsonLdOutput, setJsonLdOutput] = useState('');
    const [copied, setCopied] = useState(false);
    
    useEffect(() => {
        if (!formData.itemName.trim() || !formData.authorName.trim()) {
            setJsonLdOutput('');
            return;
        }

        const baseSchema: any = {
            "@context": "https://schema.org",
            "@type": "Review",
            "itemReviewed": {
                "@type": formData.itemType,
                "name": formData.itemName
            },
            "author": {
                "@type": "Person",
                "name": formData.authorName
            },
            "reviewRating": {
                "@type": "Rating",
                "ratingValue": formData.ratingValue.toString()
            },
            "reviewBody": formData.reviewBody || undefined
        };

        switch (formData.itemType) {
            case 'Product':
                baseSchema.itemReviewed.brand = formData.brand ? { "@type": "Brand", "name": formData.brand } : undefined;
                baseSchema.itemReviewed.sku = formData.sku || undefined;
                break;
            case 'Book':
                baseSchema.itemReviewed.isbn = formData.isbn || undefined;
                break;
            case 'Movie':
                baseSchema.itemReviewed.director = formData.director ? { "@type": "Person", "name": formData.director } : undefined;
                break;
             case 'Recipe':
                baseSchema.itemReviewed.recipeCuisine = formData.recipeCuisine || undefined;
                break;
             case 'SoftwareApplication':
                baseSchema.itemReviewed.operatingSystem = formData.operatingSystem || undefined;
                break;
            case 'LocalBusiness':
                baseSchema.itemReviewed.address = formData.address || undefined;
                break;
        }
        
        const highlightedJson = JSON.stringify(baseSchema, null, 2)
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

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({...prev, [name]: value}));
    };
    
    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    
    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Review Schema Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Get star ratings in your search results by generating Review schema.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                    <h2 className="text-xl font-bold text-slate-900 mb-4">Your Review Details</h2>
                    <div className="space-y-4 max-h-[80vh] overflow-y-auto pr-2">
                        <div>
                            <label htmlFor="itemType" className={labelClasses}>Item Type</label>
                            <select id="itemType" name="itemType" value={formData.itemType} onChange={handleInputChange} className={formFieldClasses}>
                                {itemTypes.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="itemName" className={labelClasses}>Item Name*</label>
                            <input id="itemName" name="itemName" value={formData.itemName} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., The Hitchhiker's Guide to the Galaxy" />
                        </div>

                        {formData.itemType === 'Product' && (
                             <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label htmlFor="brand" className={labelClasses}>Brand</label>
                                    <input id="brand" name="brand" value={formData.brand} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., Apple" />
                                </div>
                                <div>
                                    <label htmlFor="sku" className={labelClasses}>SKU</label>
                                    <input id="sku" name="sku" value={formData.sku} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., MGN63LL/A" />
                                </div>
                             </div>
                        )}
                        {formData.itemType === 'Book' && (
                             <div>
                                <label htmlFor="isbn" className={labelClasses}>ISBN</label>
                                <input id="isbn" name="isbn" value={formData.isbn} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., 978-0345391803" />
                            </div>
                        )}
                         {formData.itemType === 'Movie' && (
                             <div>
                                <label htmlFor="director" className={labelClasses}>Director</label>
                                <input id="director" name="director" value={formData.director} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., Christopher Nolan" />
                            </div>
                        )}

                        <div className="grid grid-cols-2 gap-4">
                             <div>
                                <label htmlFor="authorName" className={labelClasses}>Reviewer Name*</label>
                                <input id="authorName" name="authorName" value={formData.authorName} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., John Doe" />
                            </div>
                            <div>
                                <label className={labelClasses}>Star Rating*</label>
                                <StarRatingInput rating={formData.ratingValue} setRating={r => setFormData(p => ({...p, ratingValue: r}))} />
                            </div>
                        </div>

                         <div>
                            <label htmlFor="reviewBody" className={labelClasses}>Review Body</label>
                            <textarea id="reviewBody" name="reviewBody" value={formData.reviewBody} onChange={handleInputChange} className={formFieldClasses} rows={4} placeholder="e.g., One of the funniest books ever written..."></textarea>
                        </div>
                    </div>
                </div>

                <div className="sticky top-24 self-start">
                    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <h2 className="text-xl font-bold text-slate-900 mb-2">SERP Preview</h2>
                        <div className="border border-slate-200 rounded-lg p-4">
                            <p className="text-sm text-slate-500">yourwebsite.com/review</p>
                            <h3 className="text-lg text-blue-700">{formData.itemName || "Your Item Name"}</h3>
                            <div className="flex items-center gap-1 mt-1">
                               <StarRatingDisplay rating={formData.ratingValue} />
                               <span className="text-xs text-slate-500">- by {formData.authorName || "Reviewer"}</span>
                            </div>
                        </div>
                    </div>
                     <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg mt-6">
                        <h2 className="text-xl font-bold text-slate-900 mb-2">JSON-LD Schema</h2>
                        {jsonLdOutput ? (
                             <CodeBlock code={jsonLdOutput} onCopy={handleCopy} isCopied={copied} />
                        ) : (
                            <div className="text-center p-8 bg-slate-50 rounded-md text-slate-500">
                                Your schema will appear here once you add an item name and author.
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default ReviewSchemaGenerator;
