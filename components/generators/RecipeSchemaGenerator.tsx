
import React, { useState, useEffect } from 'react';
import type { RecipeSchemaData, RecipeIngredient, RecipeInstruction } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';

// --- UI COMPONENTS ---

const StarRatingDisplay: React.FC<{ rating: number }> = ({ rating }) => (
    <div className="flex items-center">
        {[...Array(5)].map((_, i) => (
            <svg key={i} className={`w-4 h-4 ${i < Math.round(rating) ? 'text-yellow-400' : 'text-slate-300'}`} fill="currentColor" viewBox="0 0 20 20">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
        ))}
        <span className="text-xs text-slate-500 ml-1">({rating}.0 stars)</span>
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

interface RecipeSchemaGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const RecipeSchemaGenerator: React.FC<RecipeSchemaGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const [formData, setFormData] = useState<Partial<RecipeSchemaData>>({
        name: '',
        description: '',
        authorName: '',
        datePublished: new Date().toISOString().split('T')[0],
        imageUrl: '',
        prepTime: 'PT30M',
        cookTime: 'PT1H',
        totalTime: 'PT1H30M',
        recipeCategory: 'Dinner',
        recipeCuisine: 'American',
        recipeYield: '4 servings',
        keywords: '',
        recipeIngredient: [{ text: '' }],
        recipeInstructions: [{ text: '' }],
        aggregateRating: { ratingValue: 4.5, reviewCount: 25 },
        nutrition: { calories: '250 calories' },
        videoUrl: ''
    });
    const [jsonLdOutput, setJsonLdOutput] = useState('');
    const [copied, setCopied] = useState(false);
    
    useEffect(() => {
        const { name, recipeIngredient, recipeInstructions, ...rest } = formData;
        if (!name?.trim() || recipeIngredient?.filter(i => i.text.trim()).length === 0 || recipeInstructions?.filter(i => i.text.trim()).length === 0) {
            setJsonLdOutput('');
            return;
        }

        const schema: any = {
            "@context": "https://schema.org/",
            "@type": "Recipe",
            "name": name,
            "image": [ rest.imageUrl || undefined ],
            "author": {
                "@type": "Person",
                "name": rest.authorName || undefined
            },
            "datePublished": rest.datePublished || undefined,
            "description": rest.description || undefined,
            "prepTime": rest.prepTime || undefined,
            "cookTime": rest.cookTime || undefined,
            "totalTime": rest.totalTime || undefined,
            "keywords": rest.keywords || undefined,
            "recipeYield": rest.recipeYield || undefined,
            "recipeCategory": rest.recipeCategory || undefined,
            "recipeCuisine": rest.recipeCuisine || undefined,
            "nutrition": {
                "@type": "NutritionInformation",
                "calories": rest.nutrition?.calories || undefined
            },
            "recipeIngredient": recipeIngredient.filter(i => i.text.trim()).map(i => i.text),
            "recipeInstructions": recipeInstructions.filter(i => i.text.trim()).map(i => ({
                "@type": "HowToStep",
                "text": i.text
            })),
            "aggregateRating": rest.aggregateRating?.ratingValue ? {
                "@type": "AggregateRating",
                "ratingValue": rest.aggregateRating.ratingValue.toString(),
                "ratingCount": rest.aggregateRating.reviewCount.toString()
            } : undefined,
            "video": rest.videoUrl ? {
                "@type": "VideoObject",
                "name": `${name} Video`,
                "description": `Watch how to make ${name}`,
                "contentUrl": rest.videoUrl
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
        const { name, value } = e.target;
        setFormData(prev => ({...prev, [name]: value}));
    };
    
    const handleListChange = <T,>(index: number, value: string, list: T[], setList: React.Dispatch<React.SetStateAction<Partial<RecipeSchemaData>>>) => {
        const newList = [...list];
        (newList[index] as any).text = value;
        setList(prev => ({...prev, [Array.isArray(prev.recipeIngredient) && prev.recipeIngredient === list ? 'recipeIngredient' : 'recipeInstructions']: newList }));
    };

    const addListItem = <T,>(list: T[], setList: React.Dispatch<React.SetStateAction<Partial<RecipeSchemaData>>>, newItem: T) => {
        const fieldName = Array.isArray(formData.recipeIngredient) && formData.recipeIngredient === list ? 'recipeIngredient' : 'recipeInstructions';
        setList(prev => ({ ...prev, [fieldName]: [...(prev[fieldName as keyof typeof prev] as T[] || []), newItem] }));
    };

    const removeListItem = <T,>(index: number, list: T[], setList: React.Dispatch<React.SetStateAction<Partial<RecipeSchemaData>>>) => {
        const fieldName = Array.isArray(formData.recipeIngredient) && formData.recipeIngredient === list ? 'recipeIngredient' : 'recipeInstructions';
        setList(prev => ({...prev, [fieldName]: (prev[fieldName as keyof typeof prev] as T[] || []).filter((_, i) => i !== index) }));
    };

    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    
    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Recipe Schema Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Get rich snippets for your recipes in search results with structured data.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                    <h2 className="text-xl font-bold text-slate-900 mb-4">Recipe Details</h2>
                    <div className="space-y-4 max-h-[80vh] overflow-y-auto pr-2">
                        {/* Main Details */}
                        <div>
                            <label htmlFor="name" className={labelClasses}>Recipe Name*</label>
                            <input id="name" name="name" value={formData.name} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., Classic Chocolate Chip Cookies" />
                        </div>
                        <div>
                            <label htmlFor="description" className={labelClasses}>Description</label>
                            <textarea id="description" name="description" value={formData.description} onChange={handleInputChange} className={formFieldClasses} rows={2} placeholder="The best chewy chocolate chip cookie recipe..."></textarea>
                        </div>
                        {/* ... other general fields ... */}
                        
                        {/* Ingredients */}
                        <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                             <h3 className="font-semibold mb-2">Ingredients</h3>
                             {formData.recipeIngredient?.map((ing, index) => (
                                <div key={index} className="flex gap-2 items-center mb-2">
                                    <input value={ing.text} onChange={e => handleListChange(index, e.target.value, formData.recipeIngredient || [], setFormData)} className={formFieldClasses} placeholder="e.g., 1 cup all-purpose flour" />
                                    <button onClick={() => removeListItem(index, formData.recipeIngredient || [], setFormData)} className="bg-red-100 text-red-600 h-9 w-9 rounded-md flex-shrink-0 hover:bg-red-200">&times;</button>
                                </div>
                             ))}
                             <button onClick={() => addListItem(formData.recipeIngredient || [], setFormData, { text: '' })} className="text-sm font-semibold text-blue-600">+ Add Ingredient</button>
                         </div>

                        {/* Instructions */}
                         <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                             <h3 className="font-semibold mb-2">Instructions</h3>
                             {formData.recipeInstructions?.map((inst, index) => (
                                <div key={index} className="flex gap-2 items-center mb-2">
                                    <textarea value={inst.text} onChange={e => handleListChange(index, e.target.value, formData.recipeInstructions || [], setFormData)} className={formFieldClasses} rows={2} placeholder={`Step ${index + 1}...`} />
                                    <button onClick={() => removeListItem(index, formData.recipeInstructions || [], setFormData)} className="bg-red-100 text-red-600 h-9 w-9 rounded-md flex-shrink-0 hover:bg-red-200">&times;</button>
                                </div>
                             ))}
                             <button onClick={() => addListItem(formData.recipeInstructions || [], setFormData, { text: '' })} className="text-sm font-semibold text-blue-600">+ Add Instruction</button>
                         </div>
                    </div>
                </div>

                <div className="sticky top-24 self-start">
                    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <h2 className="text-xl font-bold text-slate-900 mb-2">SERP Preview</h2>
                        <div className="border border-slate-200 rounded-lg p-4">
                            <div className="flex gap-4">
                                <div className="w-20 h-20 bg-slate-200 rounded-md flex-shrink-0">
                                    {formData.imageUrl && <img src={formData.imageUrl} alt="Recipe preview" className="w-full h-full object-cover rounded-md" />}
                                </div>
                                <div>
                                    <h3 className="font-bold text-blue-700">{formData.name || "Your Recipe Title"}</h3>
                                    <p className="text-xs text-slate-500">yourwebsite.com</p>
                                    <div className="flex items-center gap-1 mt-1">
                                       <StarRatingDisplay rating={formData.aggregateRating?.ratingValue || 0} />
                                       <span className="text-xs text-slate-500">- {formData.totalTime || '...'}</span>
                                    </div>
                                    <p className="text-xs text-slate-600 mt-1 line-clamp-2">{formData.description || "This is a preview of your recipe description..."}</p>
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

export default RecipeSchemaGenerator;
