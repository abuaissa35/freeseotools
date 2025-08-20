import React, { useState, useCallback, useEffect, useRef } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { SocialMediaCaption } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const CAPTION_GENERATOR_PROMPT = `
**ROLE AND GOAL:**
You are "CaptionCraft AI," an expert social media manager and viral copywriter. Your goal is to generate engaging, platform-optimized captions for the provided image that stop the scroll, encourage interaction, and align with modern social media best practices.

**PLATFORM-SPECIFIC GUIDELINES FOR: {platform}**

*   **Instagram:** Focus on storytelling. Use a strong hook. Include a mix of broad, niche, and community hashtags (15-20 total). Use emojis to add personality.
*   **Facebook:** Focus on engagement. Ask questions. Use a slightly longer, more descriptive format. Encourage comments and shares. Keep hashtags minimal (2-4).
*   **Twitter/X:** Be concise and punchy (under 280 characters). Use a strong hook. Ask questions to drive replies and quote tweets. Use 2-3 relevant hashtags.
*   **LinkedIn:** Maintain a professional and insightful tone. Provide value through expertise or a unique perspective. End with a question to spark industry conversation. Use 3-5 professional hashtags.
*   **TikTok:** Use trending audio concepts, be short, witty, and directly engaging. Focus on viral hooks. Use a mix of trending and niche hashtags (5-10).
*   **Pinterest:** Be descriptive and keyword-rich for searchability. Think of it as a mini-blog post. Use a clear call-to-action to encourage clicks to a website.
*   **YouTube (for Shorts/Community Posts):** Hook the viewer quickly. Ask questions to drive comments. Use relevant keywords for search.

**TASK INSTRUCTIONS:**
1.  **Analyze Image & Context:** Analyze the provided image and any accompanying text context.
2.  **Adopt Tone & Platform Style:** Write all captions in the specified **{tone}** tone, strictly adhering to the guidelines for **{platform}**.
3.  **Generate Variations:** Create 3-5 distinct caption variations.
4.  **Provide Strategic Details for Each:**
    -   'platform': The platform the caption is optimized for.
    -   'captionText': The full, formatted caption text.
    -   'hashtags': An array of relevant hashtags, optimized for the platform.
    -   'suggestedEmoji': An array of contextually appropriate emojis.
    -   'engagementScore' (0-100): A rating of the caption's potential to drive interaction.
    -   'strategy': The primary copywriting strategy used (e.g., "Storytelling," "Question-Based," "Benefit-Driven").

**INPUTS:**
*   **Image:** [The user's uploaded image]
*   **Platform:** {platform}
*   **Tone of Voice:** {tone}
*   **Context/Manual Description:** {context}

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects, conforming to the SocialMediaCaption schema.
`;


const fileToGenerativePart = async (file: File) => {
    const base64EncodedDataPromise = new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
        reader.readAsDataURL(file);
    });
    return {
        inlineData: { data: await base64EncodedDataPromise, mimeType: file.type },
    };
};

const platforms = ['Instagram', 'Facebook', 'Twitter/X', 'LinkedIn', 'TikTok', 'Pinterest', 'YouTube'];
const tones = ['Casual', 'Professional', 'Humorous', 'Inspirational', 'Urgent', 'Educational', 'Storytelling'];

interface ImageFile {
    id: number;
    file: File;
    preview: string;
}

const CameraModal: React.FC<{ isOpen: boolean; onClose: () => void; onCapture: (file: File) => void; }> = ({ isOpen, onClose, onCapture }) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let stream: MediaStream | null = null;
        async function setupCamera() {
            if (isOpen) {
                try {
                    stream = await navigator.mediaDevices.getUserMedia({ video: true });
                    if (videoRef.current) {
                        videoRef.current.srcObject = stream;
                    }
                } catch (err) {
                    console.error("Error accessing camera:", err);
                    setError("Could not access the camera. Please ensure you have given permission in your browser settings.");
                }
            }
        }
        setupCamera();
        return () => {
            if (stream) {
                stream.getTracks().forEach(track => track.stop());
            }
        };
    }, [isOpen]);

    const handleCapture = () => {
        if (videoRef.current && canvasRef.current) {
            const context = canvasRef.current.getContext('2d');
            if (context) {
                canvasRef.current.width = videoRef.current.videoWidth;
                canvasRef.current.height = videoRef.current.videoHeight;
                context.drawImage(videoRef.current, 0, 0, videoRef.current.videoWidth, videoRef.current.videoHeight);
                canvasRef.current.toBlob(blob => {
                    if (blob) {
                        const file = new File([blob], `capture-${Date.now()}.png`, { type: 'image/png' });
                        onCapture(file);
                        onClose();
                    }
                }, 'image/png');
            }
        }
    };
    
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-white rounded-xl shadow-2xl border border-slate-200 p-6 w-full max-w-2xl" onClick={e => e.stopPropagation()}>
                <h2 className="text-xl font-bold text-slate-800 mb-4">Take a Photo</h2>
                {error ? (
                    <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>
                ) : (
                    <video ref={videoRef} autoPlay playsInline className="w-full h-auto rounded-md bg-slate-900"></video>
                )}
                <canvas ref={canvasRef} className="hidden"></canvas>
                <div className="mt-4 flex justify-end gap-3">
                    <button onClick={onClose} className="px-4 py-2 text-sm font-semibold bg-slate-200 text-slate-700 rounded-md hover:bg-slate-300">Cancel</button>
                    <button onClick={handleCapture} disabled={!!error} className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:bg-slate-400">Take Photo</button>
                </div>
            </div>
        </div>
    );
};

interface CaptionGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const CaptionGenerator: React.FC<CaptionGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [images, setImages] = useState<ImageFile[]>([]);
    const [context, setContext] = useState('');
    const [platform, setPlatform] = useState(platforms[0]);
    const [tone, setTone] = useState(tones[0]);
    const [results, setResults] = useState<Record<number, SocialMediaCaption[]>>({});
    const [loading, setLoading] = useState<Record<number, boolean>>({});
    const [error, setError] = useState<string | null>(null);
    const [copiedCaption, setCopiedCaption] = useState<string | null>(null);
    const [isCameraOpen, setIsCameraOpen] = useState(false);

    const handleFiles = useCallback((files: FileList | null) => {
        if (!files) return;
        const newImages = Array.from(files)
            .filter(file => file.type.startsWith('image/'))
            .map(file => ({
                id: Math.random(),
                file,
                preview: URL.createObjectURL(file),
            }));
        setImages(prev => [...prev, ...newImages]);
    }, []);

    const handlePaste = useCallback(async (event: React.ClipboardEvent) => {
        const items = event.clipboardData.items;
        const newImages: ImageFile[] = [];
        for (let i = 0; i < items.length; i++) {
            if (items[i].type.indexOf('image') !== -1) {
                const file = items[i].getAsFile();
                if (file) {
                    newImages.push({
                        id: Math.random(),
                        file,
                        preview: URL.createObjectURL(file),
                    });
                }
            }
        }
        if (newImages.length > 0) {
            setImages(prev => [...prev, ...newImages]);
        }
    }, []);

    const generateCaption = async (imageFile: ImageFile) => {
        if (!apiKey) {
            setError('API Key not found. Please set your Gemini API Key in the settings.');
            return;
        }

        setLoading(prev => ({ ...prev, [imageFile.id]: true }));
        setError(null);

        try {
            const ai = new GoogleGenAI({ apiKey });
            const imagePart = await fileToGenerativePart(imageFile.file);
            
            let textPrompt = CAPTION_GENERATOR_PROMPT
                .replace(/{platform}/g, platform)
                .replace(/{tone}/g, tone)
                .replace('{context}', context || 'No additional context provided.');

            const response = await ai.models.generateContent({
                model: "gemini-2.5-flash",
                contents: { parts: [imagePart, {text: textPrompt}] },
                config: {
                    responseMimeType: "application/json",
                    responseSchema: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                platform: { type: Type.STRING },
                                captionText: { type: Type.STRING },
                                hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
                                suggestedEmoji: { type: Type.ARRAY, items: { type: Type.STRING } },
                                engagementScore: { type: Type.INTEGER },
                                strategy: { type: Type.STRING },
                            },
                        },
                    },
                },
            });
            
            const generatedCaptions = JSON.parse(response.text);
            setResults(prev => ({ ...prev, [imageFile.id]: generatedCaptions }));

        } catch (err) {
            console.error(err);
            setError(`Failed to generate captions. Please try again. Details: ${err instanceof Error ? err.message : 'Unknown error'}`);
        } finally {
            setLoading(prev => ({ ...prev, [imageFile.id]: false }));
        }
    };
    
    const generateAll = () => {
        images.forEach(img => {
            if (!results[img.id] && !loading[img.id]) {
                generateCaption(img);
            }
        });
    };

    const handleCopy = (caption: SocialMediaCaption) => {
        const textToCopy = `${caption.captionText}\n\n${caption.hashtags.map(h => `#${h}`).join(' ')}`;
        navigator.clipboard.writeText(textToCopy);
        setCopiedCaption(caption.captionText);
        setTimeout(() => setCopiedCaption(null), 2000);
    };

    const handleClear = () => {
        images.forEach(img => URL.revokeObjectURL(img.preview));
        setImages([]);
        setResults({});
        setLoading({});
        setError(null);
    }

    const handleCapture = (file: File) => {
        const newImage = {
            id: Math.random(),
            file,
            preview: URL.createObjectURL(file),
        };
        setImages(prev => [...prev, newImage]);
    };
    
    useEffect(() => {
        return () => {
            images.forEach(img => URL.revokeObjectURL(img.preview));
        };
    }, [images]);

    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Caption Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Generate platform-optimized captions for your images and videos.</p>
            </header>

            <div className="max-w-5xl mx-auto space-y-8">
                <div onPaste={handlePaste} className="bg-white p-6 rounded-xl border border-slate-200 shadow-lg space-y-4">
                     <div 
                        onDragOver={e => { e.preventDefault(); e.currentTarget.classList.add('border-blue-500', 'bg-blue-50'); }}
                        onDragLeave={e => { e.preventDefault(); e.currentTarget.classList.remove('border-blue-500', 'bg-blue-50'); }}
                        onDrop={e => { e.preventDefault(); e.currentTarget.classList.remove('border-blue-500', 'bg-blue-50'); handleFiles(e.dataTransfer.files); }}
                        className="border-2 border-dashed border-slate-300 rounded-lg p-8 text-center transition-colors duration-200"
                    >
                         <div className="flex flex-col items-center justify-center gap-4 text-slate-500">
                             <i className="fa-solid fa-photo-film fa-3x"></i>
                            <p className="font-semibold">Drag & drop images, or <label htmlFor="file-upload" className="text-blue-600 hover:underline cursor-pointer">browse</label></p>
                            <input id="file-upload" type="file" multiple onChange={e => handleFiles(e.target.files)} className="hidden" accept="image/*" />
                             <p className="text-sm">You can also paste images from your clipboard.</p>
                             <div className="flex items-center gap-2 text-slate-400 my-2">
                                <div className="h-px bg-slate-300 w-20"></div>
                                <span>OR</span>
                                <div className="h-px bg-slate-300 w-20"></div>
                            </div>
                            <button type="button" onClick={() => setIsCameraOpen(true)} className="flex items-center gap-2 bg-white border border-slate-300 rounded-lg px-4 py-2 text-slate-600 hover:bg-slate-100 transition-colors">
                                <i className="fa-solid fa-camera"></i>
                                <span>Use Camera</span>
                            </button>
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="md:col-span-1">
                            <label htmlFor="platform" className="block text-sm font-medium text-slate-700 mb-1">Target Platform</label>
                            <select id="platform" value={platform} onChange={e => setPlatform(e.target.value)} className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                                {platforms.map(p => <option key={p} value={p}>{p}</option>)}
                            </select>
                        </div>
                        <div className="md:col-span-1">
                            <label htmlFor="tone" className="block text-sm font-medium text-slate-700 mb-1">Tone of Voice</label>
                            <select id="tone" value={tone} onChange={e => setTone(e.target.value)} className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                                {tones.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                         <div className="md:col-span-1">
                            <label htmlFor="context" className="block text-sm font-medium text-slate-700 mb-1">Context / Keywords</label>
                            <input id="context" value={context} onChange={e => setContext(e.target.value)} className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="e.g., product launch, travel blog" />
                        </div>
                    </div>
                    {images.length > 0 && 
                        <div className="flex gap-4 pt-2">
                            <button onClick={generateAll} className="w-full bg-blue-600 text-white font-bold py-2 px-4 rounded-md hover:bg-blue-700 transition-colors">Generate for All</button>
                            <button onClick={handleClear} className="w-full bg-slate-200 text-slate-700 font-bold py-2 px-4 rounded-md hover:bg-slate-300 transition-colors">Clear All</button>
                        </div>
                    }
                </div>

                {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}

                {images.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {images.map(img => (
                            <div key={img.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-lg">
                                <img src={img.preview} alt={img.file.name} className="w-full h-48 object-cover rounded-md mb-4" />
                                <button
                                    onClick={() => generateCaption(img)}
                                    disabled={loading[img.id]}
                                    className="w-full bg-blue-600 text-white font-bold py-2 px-4 rounded-md hover:bg-blue-700 disabled:bg-slate-400 flex items-center justify-center gap-2"
                                >
                                    {loading[img.id] ? <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div> : 'Generate Captions'}
                                </button>
                                {results[img.id] && (
                                    <div className="mt-4 space-y-3">
                                        <h4 className="text-sm font-bold text-slate-800">Generated Captions for {platform}:</h4>
                                        {results[img.id].map((res, i) => (
                                            <div key={i} className="bg-slate-50 p-3 rounded-md">
                                                 <div className="flex justify-between items-start">
                                                    <p className="text-sm text-slate-800 whitespace-pre-line flex-grow pr-2">{res.captionText}</p>
                                                    <button onClick={() => handleCopy(res)} title="Copy" className="p-1 text-slate-400 hover:text-blue-600"><i className={`fa-solid ${copiedCaption === res.captionText ? 'fa-check text-green-500' : 'fa-copy'}`}></i></button>
                                                </div>
                                                <div className="text-xs text-blue-600 font-medium mt-2 flex flex-wrap gap-1.5">{res.hashtags.map(h => `#${h}`).join(' ')}</div>
                                                <div className="text-xs text-slate-500 mt-2 flex justify-between">
                                                    <span>Strategy: <span className="font-semibold">{res.strategy}</span></span>
                                                    <span>Score: <span className="font-semibold">{res.engagementScore}/100</span></span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
            
            <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />
            <CameraModal isOpen={isCameraOpen} onClose={() => setIsCameraOpen(false)} onCapture={handleCapture} />
        </ToolPageLayout>
    );
};

export default CaptionGenerator;
