
import React, { useState, useEffect } from 'react';
import type { ProductSchemaData } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';

const availabilityOptions = [
    { label: 'In Stock', value: 'https://schema.org/InStock' },
    { label: 'Out of Stock', value: 'https://schema.org/OutOfStock' },
    { label: 'Pre-Order', value: 'https://schema.org/PreOrder' },
    { label: 'Online Only', value: 'https://schema.org/OnlineOnly' },
];

// --- UI COMPONENTS ---

const StarRatingDisplay: React.FC<{ rating: number, count: number }> = ({ rating, count }) => (
    <div className="flex items-center">
        <span className="text-xs text-slate-500 mr-1">{rating.toFixed(1)}</span>
        {[...Array(5)].map((_, i) => (
            <svg key={i} className={`w-4 h-4 ${i < Math.round(rating) ? 'text-yellow-400' : 'text-slate-300'}`} fill="currentColor" viewBox="0 0 20 20">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
        ))}
        <span className="text-xs text-slate-500 ml-1">({count} reviews)</span>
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

interface ProductSchemaGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const ProductSchemaGenerator: React.FC<ProductSchemaGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const [formData, setFormData] = useState<ProductSchemaData>({
        name: '',
        brand: '',
        description: '',
        sku: '',
        imageUrl: '',
        offer: {
            priceCurrency: 'USD',
            price: '',
            availability: availabilityOptions[0].value,
        },
        aggregateRating: {
            ratingValue: '4.5',
            reviewCount: '',
        }
    });
    const [jsonLdOutput, setJsonLdOutput] = useState('');
    const [copied, setCopied] = useState(false);
    
    useEffect(() => {
        if (!formData.name.trim()) {
            setJsonLdOutput('');
            return;
        }

        const schema: any = {
            "@context": "https://schema.org/",
            "@type": "Product",
            "name": formData.name,
            "image": formData.imageUrl || undefined,
            "description": formData.description || undefined,
            "sku": formData.sku || undefined,
            "brand": formData.brand ? { "@type": "Brand", "name": formData.brand } : undefined,
            "offers": {
                "@type": "Offer",
                "url": window.location.href,
                "priceCurrency": formData.offer.priceCurrency,
                "price": formData.offer.price || undefined,
                "availability": formData.offer.availability,
            },
            "aggregateRating": formData.aggregateRating.ratingValue && formData.aggregateRating.reviewCount ? {
                "@type": "AggregateRating",
                "ratingValue": formData.aggregateRating.ratingValue,
                "reviewCount": formData.aggregateRating.reviewCount
            } : undefined,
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
    
    const handleOfferChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({...prev, offer: {...prev.offer, [name]: value}}));
    };

    const handleRatingChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({...prev, aggregateRating: {...prev.aggregateRating, [name]: value}}));
    };

    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    
    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Product Schema Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Get rich snippets for your products with structured data to stand out in search results.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                    <h2 className="text-xl font-bold text-slate-900 mb-4">Product Details</h2>
                    <div className="space-y-4 max-h-[80vh] overflow-y-auto pr-2">
                        {/* Main Details */}
                        <div>
                            <label htmlFor="name" className={labelClasses}>Product Name*</label>
                            <input id="name" name="name" value={formData.name} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., Ultra-Quiet Smart Humidifier" />
                        </div>
                        <div>
                            <label htmlFor="imageUrl" className={labelClasses}>Image URL</label>
                            <input id="imageUrl" name="imageUrl" value={formData.imageUrl} onChange={handleInputChange} className={formFieldClasses} placeholder="https://example.com/product.jpg" />
                        </div>
                        <div>
                            <label htmlFor="description" className={labelClasses}>Description</label>
                            <textarea id="description" name="description" value={formData.description} onChange={handleInputChange} className={formFieldClasses} rows={3} placeholder="A short description of the product..."></textarea>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="brand" className={labelClasses}>Brand</label>
                                <input id="brand" name="brand" value={formData.brand} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., AquaPure" />
                            </div>
                            <div>
                                <label htmlFor="sku" className={labelClasses}>SKU</label>
                                <input id="sku" name="sku" value={formData.sku} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., AP-H400-W" />
                            </div>
                        </div>
                        
                        {/* Offer */}
                        <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                            <h3 className="font-semibold mb-2">Offer Details</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label htmlFor="price" className={labelClasses}>Price*</label>
                                    <input type="number" id="price" name="price" value={formData.offer.price} onChange={handleOfferChange} className={formFieldClasses} placeholder="e.g., 49.99" />
                                </div>
                                <div>
                                    <label htmlFor="priceCurrency" className={labelClasses}>Currency</label>
                                    <input id="priceCurrency" name="priceCurrency" value={formData.offer.priceCurrency} onChange={handleOfferChange} className={formFieldClasses} placeholder="e.g., USD" />
                                </div>
                                <div className="md:col-span-2">
                                     <label htmlFor="availability" className={labelClasses}>Availability</label>
                                     <select id="availability" name="availability" value={formData.offer.availability} onChange={handleOfferChange} className={formFieldClasses}>
                                        {availabilityOptions.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                                    </select>
                                </div>
                            </div>
                        </div>

                        {/* Aggregate Rating */}
                         <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                             <h3 className="font-semibold mb-2">Aggregate Rating</h3>
                             <div className="grid grid-cols-2 gap-4">
                                 <div>
                                    <label htmlFor="ratingValue" className={labelClasses}>Rating Value (1-5)</label>
                                    <input type="number" id="ratingValue" name="ratingValue" value={formData.aggregateRating.ratingValue} onChange={handleRatingChange} className={formFieldClasses} step="0.1" min="1" max="5" />
                                </div>
                                 <div>
                                    <label htmlFor="reviewCount" className={labelClasses}>Review Count</label>
                                    <input type="number" id="reviewCount" name="reviewCount" value={formData.aggregateRating.reviewCount} onChange={handleRatingChange} className={formFieldClasses} placeholder="e.g., 89" />
                                </div>
                             </div>
                         </div>
                    </div>
                </div>

                <div className="sticky top-24 self-start">
                    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <h2 className="text-xl font-bold text-slate-900 mb-2">SERP Preview</h2>
                        <div className="border border-slate-200 rounded-lg p-4">
                            <p className="text-sm text-slate-500">yourstore.com/products/your-product</p>
                            <h3 className="text-lg text-blue-700">{formData.name || "Your Product Name"}</h3>
                            <div className="flex items-center gap-2 mt-1">
                                {formData.aggregateRating.ratingValue && formData.aggregateRating.reviewCount && (
                                     <StarRatingDisplay rating={parseFloat(formData.aggregateRating.ratingValue)} count={parseInt(formData.aggregateRating.reviewCount)} />
                                )}
                            </div>
                             <p className="text-sm text-slate-600 mt-1">
                                {formData.offer.price && <span>${formData.offer.price} - </span>}
                                <span className={formData.offer.availability.includes('InStock') ? 'text-green-600' : 'text-red-600'}>
                                    {availabilityOptions.find(o => o.value === formData.offer.availability)?.label}
                                </span>
                             </p>
                        </div>
                    </div>
                     <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg mt-6">
                        <h2 className="text-xl font-bold text-slate-900 mb-2">JSON-LD Schema</h2>
                        {jsonLdOutput ? (
                             <CodeBlock code={jsonLdOutput} onCopy={handleCopy} isCopied={copied} />
                        ) : (
                            <div className="text-center p-8 bg-slate-50 rounded-md text-slate-500">
                                Your schema will appear here once you add a product name.
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default ProductSchemaGenerator;
