
import React, { useState, useEffect } from 'react';
import type { EventSchemaData, EventType, EventLocation, EventOffer, EventPerformer } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';

const eventTypes: { id: EventType; label: string }[] = [
    { id: 'Event', label: 'General Event' },
    { id: 'MusicFestival', label: 'Music Festival' },
    { id: 'ComedyEvent', label: 'Comedy Event' },
    { id: 'TheaterEvent', label: 'Theater Event' },
    { id: 'SportsEvent', label: 'Sports Event' },
    { id: 'BusinessEvent', label: 'Business Event' },
    { id: 'EducationEvent', label: 'Education Event' },
    { id: 'SocialEvent', label: 'Social Event' },
];

const availabilityOptions = [
    { label: 'In Stock', value: 'https://schema.org/InStock' },
    { label: 'Sold Out', value: 'https://schema.org/SoldOut' },
    { label: 'Pre-Order', value: 'https://schema.org/PreOrder' },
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

interface EventSchemaGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const EventSchemaGenerator: React.FC<EventSchemaGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const [formData, setFormData] = useState<EventSchemaData>({
        eventType: 'Event',
        eventName: '',
        description: '',
        startDate: new Date().toISOString().slice(0, 16),
        endDate: new Date(new Date().getTime() + 2 * 60 * 60 * 1000).toISOString().slice(0, 16),
        isOnline: false,
        location: { name: '', address: '' },
        onlineUrl: '',
        imageUrl: '',
        offers: [{ url: '', price: '', priceCurrency: 'USD', availability: availabilityOptions[0].value }],
        performers: [{ name: '' }],
    });
    const [jsonLdOutput, setJsonLdOutput] = useState('');
    const [copied, setCopied] = useState(false);
    
    useEffect(() => {
        if (!formData.eventName.trim()) {
            setJsonLdOutput('');
            return;
        }

        const schema: any = {
            "@context": "https://schema.org",
            "@type": formData.eventType,
            "name": formData.eventName,
            "startDate": formData.startDate,
            "endDate": formData.endDate,
            "description": formData.description || undefined,
            "image": formData.imageUrl || undefined,
            "eventAttendanceMode": formData.isOnline ? "https://schema.org/OnlineEventAttendanceMode" : "https://schema.org/OfflineEventAttendanceMode",
            "location": formData.isOnline 
                ? { "@type": "VirtualLocation", "url": formData.onlineUrl } 
                : { "@type": "Place", "name": formData.location.name, "address": formData.location.address },
            "offers": formData.offers.filter(o => o.price).map(o => ({
                "@type": "Offer",
                "url": o.url,
                "price": o.price,
                "priceCurrency": o.priceCurrency,
                "availability": o.availability,
            })),
            "performer": formData.performers.filter(p => p.name).map(p => ({
                "@type": "PerformingGroup",
                "name": p.name
            })),
        };
        
        // Cleanup empty fields
        if (schema.offers.length === 0) delete schema.offers;
        if (schema.performer.length === 0) delete schema.performer;
        if (!schema.description) delete schema.description;
        if (!schema.image) delete schema.image;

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

    const handleInputChange = <K extends keyof EventSchemaData>(name: K, value: EventSchemaData[K]) => {
        setFormData(prev => ({ ...prev, [name]: value }));
    };
    
    const handleListChange = <T, K extends keyof EventSchemaData>(index: number, field: keyof T, value: string, listName: K) => {
        setFormData(prev => {
            const list = [...(prev[listName] as unknown as T[])];
            list[index] = { ...list[index], [field]: value };
            return { ...prev, [listName]: list };
        });
    };

    const addListItem = <T, K extends keyof EventSchemaData>(listName: K, newItem: T) => {
        setFormData(prev => ({...prev, [listName]: [...(prev[listName] as unknown as T[]), newItem] }));
    };

    const removeListItem = <K extends keyof EventSchemaData>(index: number, listName: K) => {
        setFormData(prev => ({...prev, [listName]: (prev[listName] as unknown as any[]).filter((_, i) => i !== index) }));
    };

    const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
    const labelClasses = "block text-sm font-medium text-slate-700 mb-1";
    
    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Event Schema Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Get rich results for your events in Google Search with structured data.</p>
            </header>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                    <h2 className="text-xl font-bold text-slate-900 mb-4">Event Details</h2>
                    <div className="space-y-4 max-h-[80vh] overflow-y-auto pr-2">
                        {/* Event Details */}
                        <div>
                            <label htmlFor="eventName" className={labelClasses}>Event Name*</label>
                            <input id="eventName" name="eventName" value={formData.eventName} onChange={e => handleInputChange('eventName', e.target.value)} className={formFieldClasses} placeholder="e.g., Summer Music Festival" />
                        </div>
                        {/* ... other general fields ... */}
                        
                        {/* Location */}
                         <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                            <label className="flex items-center gap-2 cursor-pointer mb-3">
                                <input type="checkbox" checked={formData.isOnline} onChange={e => handleInputChange('isOnline', e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                                This is an Online Event
                            </label>
                             {formData.isOnline ? (
                                <div>
                                    <label htmlFor="onlineUrl" className={labelClasses}>Event URL*</label>
                                    <input id="onlineUrl" value={formData.onlineUrl} onChange={e => handleInputChange('onlineUrl', e.target.value)} className={formFieldClasses} placeholder="https://your-event.com/live" />
                                </div>
                             ) : (
                                <div className="space-y-2">
                                     <div>
                                        <label htmlFor="locationName" className={labelClasses}>Venue Name*</label>
                                        <input id="locationName" value={formData.location.name} onChange={e => handleInputChange('location', { ...formData.location, name: e.target.value })} className={formFieldClasses} placeholder="e.g., Central Park" />
                                    </div>
                                    <div>
                                        <label htmlFor="locationAddress" className={labelClasses}>Venue Address*</label>
                                        <input id="locationAddress" value={formData.location.address} onChange={e => handleInputChange('location', { ...formData.location, address: e.target.value })} className={formFieldClasses} placeholder="e.g., 123 Main St, New York, NY" />
                                    </div>
                                </div>
                             )}
                        </div>
                        
                        {/* Performers */}
                        <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                            <h3 className="font-semibold mb-2">Performers / Speakers</h3>
                            {formData.performers.map((p, index) => (
                                <div key={index} className="flex gap-2 items-center mb-2">
                                    <input value={p.name} onChange={e => handleListChange(index, 'name', e.target.value, 'performers')} className={formFieldClasses} placeholder="e.g., The Rockers" />
                                    <button onClick={() => removeListItem(index, 'performers')} className="bg-red-100 text-red-600 h-9 w-9 rounded-md flex-shrink-0 hover:bg-red-200">&times;</button>
                                </div>
                            ))}
                            <button onClick={() => addListItem('performers', { name: '' })} className="text-sm font-semibold text-blue-600">+ Add Performer</button>
                        </div>

                        {/* Offers */}
                        <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                            <h3 className="font-semibold mb-2">Tickets / Offers</h3>
                            {formData.offers.map((o, index) => (
                                <div key={index} className="space-y-2 border-b pb-2 mb-2 last:border-b-0">
                                    <input value={o.url} onChange={e => handleListChange(index, 'url', e.target.value, 'offers')} className={formFieldClasses} placeholder="Ticket URL (e.g., https://ticket.com/123)" />
                                    <div className="grid grid-cols-2 gap-2">
                                        <input value={o.price} onChange={e => handleListChange(index, 'price', e.target.value, 'offers')} className={formFieldClasses} placeholder="Price (e.g., 25)" />
                                        <select value={o.availability} onChange={e => handleListChange(index, 'availability', e.target.value, 'offers')} className={formFieldClasses}>
                                            {availabilityOptions.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                                        </select>
                                    </div>
                                     <button onClick={() => removeListItem(index, 'offers')} className="text-xs text-red-500 hover:underline">Remove Offer</button>
                                </div>
                            ))}
                             <button onClick={() => addListItem('offers', { url: '', price: '', priceCurrency: 'USD', availability: availabilityOptions[0].value })} className="text-sm font-semibold text-blue-600">+ Add Offer</button>
                        </div>
                    </div>
                </div>

                <div className="sticky top-24 self-start">
                    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg">
                        <h2 className="text-xl font-bold text-slate-900 mb-2">SERP Preview</h2>
                        <div className="border border-slate-200 rounded-lg p-4">
                            <p className="text-sm text-slate-500">yourwebsite.com/events</p>
                            <h3 className="text-lg text-blue-700">{formData.eventName || "Your Event Name"}</h3>
                            <div className="text-sm text-slate-600 mt-1">
                                <p><strong>Date:</strong> {new Date(formData.startDate).toLocaleDateString()}</p>
                                <p><strong>Location:</strong> {formData.isOnline ? 'Online Event' : formData.location.name}</p>
                            </div>
                        </div>
                    </div>
                     <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg mt-6">
                        <h2 className="text-xl font-bold text-slate-900 mb-2">JSON-LD Schema</h2>
                        {jsonLdOutput ? (
                             <CodeBlock code={jsonLdOutput} onCopy={handleCopy} isCopied={copied} />
                        ) : (
                            <div className="text-center p-8 bg-slate-50 rounded-md text-slate-500">
                                Your schema will appear here once you add an event name.
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
        </ToolPageLayout>
    );
};

export default EventSchemaGenerator;