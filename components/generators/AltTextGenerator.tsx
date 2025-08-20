import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { AltTextResult } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';
import { useApi } from '../ApiProvider';

const ALT_TEXT_GENERATOR_PROMPT = `
**ROLE AND GOAL:**
You are "AltTextify AI," an expert in web accessibility (WCAG) and SEO. Your primary goal is to generate descriptive, accurate, and SEO-friendly alt text for images.

**CONTEXT & BEST PRACTICES:**
- **Be Descriptive & Concise:** Describe the image's content and context as accurately as possible, without being overly verbose. Aim for under 125 characters.
- **Incorporate Keywords:** If context/keywords are provided, naturally weave them into the description.
- **Avoid "Image of..."**: Do not start with phrases like "image of" or "picture of." Screen readers announce it's an image already.
- **Context is Key:** Consider the context provided to understand the image's purpose on the page.
- **Decorative Images:** If an image is purely decorative, the alt text should be empty, but for this tool's purpose, still provide descriptive options.

**TASK INSTRUCTIONS:**
1.  **Analyze Image & Context:** Analyze the provided image and any accompanying text context/keywords.
2.  **Generate Variations:** Create 3-5 distinct alt text variations.
3.  **Provide Strategic Details for Each:**
    -   'text': The alt text string.
    -   'seoScore' (0-100): A rating of its SEO effectiveness (keyword usage, descriptiveness).
    -   'strategy': The primary approach used (e.g., "Descriptive", "Keyword-focused", "Contextual").

**INPUTS:**
*   **Image:** [The user's uploaded image]
*   **Context/Keywords (Optional):** [User's provided context]

**OUTPUT FORMAT:**
You MUST provide your response as a JSON array of objects, conforming to the specified schema.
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

interface AltTextGeneratorProps {
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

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

const AltTextGenerator: React.FC<AltTextGeneratorProps> = ({ onBack, categoryTitle, toolName, onSelectTool }) => {
    const { apiKey } = useApi();
    const [images, setImages] = useState<ImageFile[]>([]);
    const [context, setContext] = useState('');
    const [results, setResults] = useState<Record<number, AltTextResult[]>>({});
    const [loading, setLoading] = useState<Record<number, boolean>>({});
    const [error, setError] = useState<string | null>(null);
    const [copiedText, setCopiedText] = useState<string | null>(null);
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

    const generateAltText = async (imageFile: ImageFile) => {
        if (!apiKey) {
            setError('API Key not found. Please set your Gemini API Key in the settings.');
            return;
        }

        setLoading(prev => ({ ...prev, [imageFile.id]: true }));
        setError(null);

        try {
            const ai = new GoogleGenAI({ apiKey });
            const imagePart = await fileToGenerativePart(imageFile.file);
            
            let prompt = ALT_TEXT_GENERATOR_PROMPT;
            if(context.trim()) {
                prompt += `\n**Context/Keywords (Optional):** \`${context}\``;
            }

            const response = await ai.models.generateContent({
                model: "gemini-2.5-flash",
                contents: { parts: [imagePart, {text: prompt}] },
                config: {
                    responseMimeType: "application/json",
                    responseSchema: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                text: { type: Type.STRING },
                                seoScore: { type: Type.INTEGER },
                                strategy: { type: Type.STRING },
                            },
                        },
                    },
                },
            });
            
            const generatedAlts = JSON.parse(response.text);
            setResults(prev => ({ ...prev, [imageFile.id]: generatedAlts }));

        } catch (err) {
            console.error(err);
            setError(`Failed to generate alt text. Please try again. Details: ${err instanceof Error ? err.message : 'Unknown error'}`);
        } finally {
            setLoading(prev => ({ ...prev, [imageFile.id]: false }));
        }
    };
    
    const generateAll = () => {
        images.forEach(img => {
            if (!results[img.id]) {
                generateAltText(img);
            }
        });
    };

    const handleCopy = (text: string) => {
        navigator.clipboard.writeText(text);
        setCopiedText(text);
        setTimeout(() => setCopiedText(null), 2000);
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
        // Cleanup object URLs on unmount
        return () => {
            images.forEach(img => URL.revokeObjectURL(img.preview));
        };
    }, [images]);
    
    return (
        <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
            <header className="mb-10 text-center">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">Alt Text Generator</h1>
                <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Generate SEO-friendly and accessible alt text for your images with AI.</p>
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
                             <i className="fa-solid fa-cloud-arrow-up fa-3x"></i>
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
                    <div>
                        <label htmlFor="context" className="block text-sm font-medium text-slate-700 mb-1">Context / Keywords (Optional)</label>
                        <input
                            id="context"
                            value={context}
                            onChange={e => setContext(e.target.value)}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            placeholder="e.g., A blog post about sustainable travel in Costa Rica"
                        />
                    </div>
                    {images.length > 0 && 
                        <div className="flex gap-4">
                            <button onClick={generateAll} className="w-full bg-blue-600 text-white font-bold py-2 px-4 rounded-md hover:bg-blue-700 transition-colors">Generate All</button>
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
                                    onClick={() => generateAltText(img)}
                                    disabled={loading[img.id]}
                                    className="w-full bg-blue-600 text-white font-bold py-2 px-4 rounded-md hover:bg-blue-700 disabled:bg-slate-400 flex items-center justify-center gap-2"
                                >
                                    {loading[img.id] ? <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div> : 'Generate Alt Text'}
                                </button>
                                {results[img.id] && (
                                    <div className="mt-4 space-y-3">
                                        <h4 className="text-sm font-bold text-slate-800">Generated Alt Text:</h4>
                                        {results[img.id].map((res, i) => (
                                            <div key={i} className="bg-slate-50 p-3 rounded-md">
                                                 <div className="flex justify-between items-start">
                                                    <p className="text-sm text-slate-800 flex-grow pr-2">{res.text}</p>
                                                    <button onClick={() => handleCopy(res.text)} title="Copy" className="p-1 text-slate-400 hover:text-blue-600"><i className={`fa-solid ${copiedText === res.text ? 'fa-check text-green-500' : 'fa-copy'}`}></i></button>
                                                </div>
                                                <div className="text-xs text-slate-500 mt-2 flex justify-between">
                                                    <span>Strategy: <span className="font-semibold">{res.strategy}</span></span>
                                                    <span>Score: <span className="font-semibold">{res.seoScore}/100</span></span>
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

export default AltTextGenerator;
