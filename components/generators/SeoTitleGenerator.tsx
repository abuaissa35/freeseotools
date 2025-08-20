
import React, { useState, useMemo } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import type { GeneratedTitle } from '../../types';
import ToolPageLayout from '../layouts/ToolPageLayout';
import RelatedTools from '../RelatedTools';

const SEO_TITLE_PROMPT = `
You are an expert SEO copywriter and content strategist. Your task is to generate compelling, search-engine-optimized titles that drive clicks, engagement, and conversions. Create titles that balance SEO best practices with human psychology and emotional triggers.

## Core SEO Requirements:
- Keep titles between 50-60 characters (optimal for Google SERPs)
- Include the primary keyword naturally and preferably near the beginning
- Use power words and emotional triggers
- Ensure titles are unique and avoid keyword stuffing
- Consider search intent (informational, navigational, transactional, commercial)
- Include current year when relevant for freshness
- Adhere to the requested Tone of Voice.

## Content-Specific Guidelines:

### BLOG POSTS & ARTICLES
- Focus on providing value and solving problems
- Use "How to," "Ultimate Guide," "Complete," "Step-by-Step"
- Include benefit-driven language
- Target long-tail keywords
- Examples: "How to [Action] in [Year]: Complete Guide for Beginners"

### LISTICLES
- Use specific numbers (odd numbers often perform better)
- Include "Best," "Top," "Essential," "Must-Have"
- Promise quick, digestible content
- Examples: "15 Proven Ways to [Achieve Goal] in [Year]"

### AFFILIATE PRODUCT REVIEWS
- Include "Review," "vs," "Best," "Honest"
- Mention the product name and year
- Create urgency and trust signals
- Include price/value indicators when relevant
- Examples: "[Product] Review: Is It Worth $X in [Year]?"

### NEWS ARTICLES
- Use current events and trending topics
- Include "Breaking," "Latest," "Update," "Exclusive"
- Add location and time relevance
- Create urgency and newsworthiness
- Examples: "Breaking: [Event] Impacts [Industry] - Latest Updates"

### COMMERCIAL/SALES PAGES
- Include "Free," "Discount," "Sale," "Limited Time"
- Use action words and urgency
- Highlight unique selling propositions
- Include guarantees or risk-free offers
- Examples: "Get [Product] - 50% Off Limited Time Offer"

### DOWNLOAD APPS
- Focus on action and benefit
- Include "Download," "Get," "Install"
- Mention the platform (iOS, Android) if relevant
- Highlight a key feature or problem solved
- Examples: "Download [App Name]: The Best [Category] App for [Platform]"

## Psychological Triggers to Include:
- **Curiosity**: "Secret," "Hidden," "Surprising," "Shocking"
- **Urgency**: "Now," "Today," "Before It's Too Late," "Limited Time"
- **Authority**: "Expert," "Proven," "Research-Backed," "Scientific"
- **Social Proof**: "Thousands Use," "Popular," "Trending," "Award-Winning"
- **Benefit-Focused**: "Save Money," "Increase," "Improve," "Transform"
- **Exclusive**: "Exclusive," "Members Only," "VIP," "Insider"

## Title Formula Templates:

### Problem-Solution Format:
"[Problem] - Here's How to [Solution] in [Timeframe]"

### Number-Based Format:
"[Number] [Adjective] Ways to [Achieve Goal] ([Year] Edition)"

### Comparison Format:
"[Product A] vs [Product B]: Which [Category] Wins in [Year]?"

### Question Format:
"Is [Product/Method] Worth It? [Year] Honest Review"

### Ultimate Guide Format:
"The Ultimate Guide to [Topic]: [Number] Expert Tips for [Year]"

## Instructions for Use:

**OUTPUT REQUEST:**
Based on the user's input, generate the requested number of title variations, including:
- A holistic 'seoScore' from 1-100, where 100 is a perfect score based on all the SEO requirements and guidelines provided (character count, keyword placement, emotional triggers, etc.).
- Character count for each title
- Primary keyword placement
- Emotional trigger used
- Expected search intent match
- Click-through rate prediction (High/Medium/Low)
`;

const Loader: React.FC = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-slate-600">Generating Titles...</p>
    </div>
);

const ScoreCircle: React.FC<{ score: number }> = ({ score }) => {
    const getScoreColor = (s: number) => {
        if (s < 50) return 'text-red-500';
        if (s < 80) return 'text-yellow-500';
        return 'text-green-500';
    };

    const circumference = 2 * Math.PI * 28; // 2 * pi * radius
    const strokeDashoffset = circumference - (score / 100) * circumference;

    return (
        <div className="relative h-20 w-20 flex-shrink-0 flex items-center justify-center">
            <svg className="absolute w-full h-full" viewBox="0 0 60 60">
                <circle
                    className="text-slate-200"
                    strokeWidth="5"
                    stroke="currentColor"
                    fill="transparent"
                    r="28"
                    cx="30"
                    cy="30"
                />
                <circle
                    className={`${getScoreColor(score)} transition-all duration-1000 ease-out`}
                    strokeWidth="5"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="transparent"
                    r="28"
                    cx="30"
                    cy="30"
                    transform="rotate(-90 30 30)"
                />
            </svg>
            <span className={`text-2xl font-bold ${getScoreColor(score)}`}>{score}</span>
        </div>
    );
};

interface ResultCardProps {
  result: GeneratedTitle;
  isFavorited: boolean;
  onToggleFavorite: () => void;
  onCopy: () => void;
  isCopied: boolean;
}

const ResultCard: React.FC<ResultCardProps> = ({ result, isFavorited, onToggleFavorite, onCopy, isCopied }) => (
    <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow duration-200 flex items-center gap-5">
        <ScoreCircle score={result.seoScore} />
        <div className="flex-grow">
            <h3 className="text-lg font-semibold text-slate-800">{result.title}</h3>
            <div className="mt-3 flex flex-wrap gap-2 items-center text-xs">
                 <span className="bg-slate-100 text-slate-700 font-medium px-2 py-1 rounded-full">Chars: {result.characterCount}</span>
                <span className={`font-medium px-2 py-1 rounded-full ${result.ctrPrediction === 'High' ? 'bg-green-100 text-green-800' : result.ctrPrediction === 'Medium' ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'}`}>CTR: {result.ctrPrediction}</span>
                <span className="bg-indigo-100 text-indigo-800 font-medium px-2 py-1 rounded-full">Intent: {result.searchIntent}</span>
                <span className="bg-sky-100 text-sky-800 font-medium px-2 py-1 rounded-full">Trigger: {result.emotionalTrigger}</span>
            </div>
             <p className="text-sm text-slate-500 mt-2"><strong>Keyword:</strong> {result.keywordPlacement}</p>
        </div>
        <div className="flex flex-col justify-start items-center gap-2 self-stretch">
             <button onClick={onToggleFavorite} title={isFavorited ? "Remove from favorites" : "Add to favorites"} className="p-2 text-slate-500 hover:text-yellow-500 rounded-full hover:bg-slate-100 transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 ${isFavorited ? 'text-yellow-400 fill-current' : 'text-slate-400'}`} viewBox="0 0 20 20" fill="none" stroke="currentColor">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" strokeWidth="1.25" />
                </svg>
             </button>
             <button onClick={onCopy} title="Copy title" className="p-2 text-slate-500 hover:text-blue-600 rounded-full hover:bg-slate-100 transition-colors">
                 {isCopied ? (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                 ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                 )}
            </button>
        </div>
    </div>
);

const FaqAccordion: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => {
    const [isOpen, setIsOpen] = useState(false);
    return (
        <div className="border-b border-slate-200 dark:border-slate-700 last:border-b-0">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full text-left py-4 flex justify-between items-center text-slate-800 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 focus:outline-none"
            >
                <span className="font-medium">{title}</span>
                <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
            </button>
            {isOpen && <div className="pb-4 text-slate-600 dark:text-slate-400 space-y-2">{children}</div>}
        </div>
    );
};

interface SeoTitleGeneratorProps {
    onBack: () => void;
    onGenerateComplete: (results: GeneratedTitle[]) => void;
    initialData: GeneratedTitle[];
    categoryTitle?: string;
    toolName?: string;
    onSelectTool: (toolName: string) => void;
}

const SeoTitleGenerator: React.FC<SeoTitleGeneratorProps> = ({ onBack, onGenerateComplete, initialData, categoryTitle, toolName, onSelectTool }) => {
  const [formData, setFormData] = useState({
    contentType: 'Blog post',
    primaryKeyword: '',
    targetAudience: '',
    contentAngle: '',
    toneOfVoice: 'Professional',
    numberOfTitles: '10',
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<GeneratedTitle[]>(initialData);
  const [favorites, setFavorites] = useState<GeneratedTitle[]>([]);
  const [copiedTitle, setCopiedTitle] = useState<string | null>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleToggleFavorite = (titleToToggle: GeneratedTitle) => {
    setFavorites(prev => {
        const isAlreadyFavorited = prev.some(fav => fav.title === titleToToggle.title);
        if (isAlreadyFavorited) {
            return prev.filter(fav => fav.title !== titleToToggle.title);
        } else {
            return [...prev, titleToToggle];
        }
    });
  };

  const handleCopy = (title: string) => {
    navigator.clipboard.writeText(title);
    setCopiedTitle(title);
    setTimeout(() => setCopiedTitle(null), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.primaryKeyword.trim()) {
        setError('Primary Keyword is a required field.');
        return;
    }

    setIsLoading(true);
    setError(null);
    setResults([]);
    setFavorites([]);

    const userInput = `
      **INPUT REQUIRED:**
      1. **Content Type**: ${formData.contentType}
      2. **Primary Keyword**: ${formData.primaryKeyword}
      3. **Target Audience**: ${formData.targetAudience || 'General Audience'}
      4. **Content Angle**: ${formData.contentAngle || 'General overview'}
      5. **Tone of Voice**: ${formData.toneOfVoice}
      6. **Number of Titles to Generate**: ${formData.numberOfTitles}
    `;
    const fullPrompt = `${SEO_TITLE_PROMPT}\n\n${userInput}`;

    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: fullPrompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            title: { type: Type.STRING },
                            characterCount: { type: Type.INTEGER },
                            keywordPlacement: { type: Type.STRING },
                            emotionalTrigger: { type: Type.STRING },
                            searchIntent: { type: Type.STRING },
                            ctrPrediction: { type: Type.STRING },
                            seoScore: { type: Type.INTEGER },
                        },
                        required: ["title", "characterCount", "keywordPlacement", "emotionalTrigger", "searchIntent", "ctrPrediction", "seoScore"]
                    },
                },
            },
        });
        
        const generatedTitles = JSON.parse(response.text);
        setResults(generatedTitles);
        onGenerateComplete(generatedTitles);

    } catch (err) {
        console.error(err);
        const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
        setError(`Failed to generate titles. An API error occurred. Please try again. Details: ${errorMessage}`);
    } finally {
        setIsLoading(false);
    }
  };
  
  const favoritedTitlesSet = useMemo(() => new Set(favorites.map(f => f.title)), [favorites]);

  const formFieldClasses = "w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400";
  const labelClasses = "block text-sm font-medium text-slate-700 mb-1";

  return (
    <ToolPageLayout onBack={onBack} categoryTitle={categoryTitle} toolName={toolName}>
        <header className="mb-10 text-center">
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900">SEO Title Generator</h1>
            <p className="mt-2 max-w-2xl mx-auto text-lg text-slate-600">Enter your details below to generate compelling, search-optimized titles that drive clicks.</p>
        </header>
        
        <div className="max-w-3xl mx-auto">
            <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 md:p-8 rounded-xl border border-slate-200 shadow-lg">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label htmlFor="contentType" className={labelClasses}>Content Type</label>
                        <select id="contentType" name="contentType" value={formData.contentType} onChange={handleInputChange} className={formFieldClasses}>
                            <option>Blog post</option>
                            <option>Listicle</option>
                            <option>Affiliate review</option>
                            <option>News</option>
                            <option>Commercial</option>
                            <option>Download Apps</option>
                        </select>
                    </div>
                     <div>
                        <label htmlFor="primaryKeyword" className={labelClasses}>Primary Keyword <span className="text-red-500">*</span></label>
                        <input type="text" id="primaryKeyword" name="primaryKeyword" value={formData.primaryKeyword} onChange={handleInputChange} className={formFieldClasses} required placeholder="e.g., wireless earbuds 2025" />
                    </div>
                </div>
                 <div>
                    <label htmlFor="targetAudience" className={labelClasses}>Target Audience</label>
                    <input type="text" id="targetAudience" name="targetAudience" value={formData.targetAudience} onChange={handleInputChange} className={formFieldClasses} placeholder="e.g., tech enthusiasts" />
                </div>
                <div>
                    <label htmlFor="contentAngle" className={labelClasses}>Content Angle / Unique Benefit</label>
                    <textarea id="contentAngle" name="contentAngle" value={formData.contentAngle} onChange={handleInputChange} className={formFieldClasses} rows={3} placeholder="e.g., honest review of top 3 brands"></textarea>
                </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label htmlFor="toneOfVoice" className={labelClasses}>Tone of Voice</label>
                        <select id="toneOfVoice" name="toneOfVoice" value={formData.toneOfVoice} onChange={handleInputChange} className={formFieldClasses}>
                            <option>Professional</option>
                            <option>Casual</option>
                            <option>Witty</option>
                            <option>Authoritative</option>
                            <option>Friendly</option>
                        </select>
                    </div>
                    <div>
                        <label htmlFor="numberOfTitles" className={labelClasses}>Number of Titles</label>
                        <select id="numberOfTitles" name="numberOfTitles" value={formData.numberOfTitles} onChange={handleInputChange} className={formFieldClasses}>
                            <option>5</option>
                            <option>10</option>
                            <option>15</option>
                        </select>
                    </div>
                </div>
                <button type="submit" disabled={isLoading} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2">
                     {isLoading && <div className="animate-spin rounded-full h-5 w-5 border-2 border-solid border-white border-t-transparent"></div>}
                    {isLoading ? 'Generating...' : 'Generate Titles'}
                </button>
            </form>
        </div>
        
        <div className="mt-12 max-w-4xl mx-auto">
            {isLoading && <Loader />}
            {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">{error}</div>}
            
            {favorites.length > 0 && (
                <div className="mb-8">
                    <h2 className="text-2xl font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-yellow-500" viewBox="0 0 20 20" fill="currentColor">
                          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                        </svg>
                        Favorited Titles
                    </h2>
                     <div className="space-y-4">
                        {favorites.map((result, index) => (
                            <ResultCard 
                                key={`fav-${index}`} 
                                result={result} 
                                isFavorited={true}
                                onToggleFavorite={() => handleToggleFavorite(result)}
                                onCopy={() => handleCopy(result.title)}
                                isCopied={copiedTitle === result.title}
                            />
                        ))}
                    </div>
                    <hr className="my-8 border-slate-200"/>
                </div>
            )}

            {!isLoading && results.length > 0 && (
                 <div className="space-y-4">
                  {results.map((result, index) => (
                      <ResultCard 
                        key={index} 
                        result={result} 
                        isFavorited={favoritedTitlesSet.has(result.title)}
                        onToggleFavorite={() => handleToggleFavorite(result)}
                        onCopy={() => handleCopy(result.title)}
                        isCopied={copiedTitle === result.title}
                      />
                    ))}
                </div>
            )}

            {!isLoading && results.length === 0 && !error && (
                <div className="text-center py-16 px-6 bg-slate-100 rounded-xl border-2 border-dashed border-slate-200">
                    <h3 className="text-xl font-medium text-slate-700">Ready to start?</h3>
                    <p className="text-slate-500 mt-2">Fill out the form above and your generated titles will appear here.</p>
                </div>
            )}
        </div>

        <RelatedTools currentToolName={toolName || ''} onSelectTool={onSelectTool} />

        <div className="mt-20 max-w-4xl mx-auto">
             <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-4 text-center">Frequently Asked Questions</h2>
             <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg">
                <FaqAccordion title="How does the AI generate these titles?">
                    <p>This tool uses the Google Gemini API, a powerful language model. We provide it with a detailed prompt that includes SEO best practices, copywriting formulas, and psychological triggers. Your input is added to this prompt, and the AI generates titles based on these combined instructions.</p>
                </FaqAccordion>
                <FaqAccordion title="What is 'Search Intent'?">
                    <p>Search intent is the 'why' behind a search query. We categorize it into four main types:</p>
                    <ul className="list-disc list-inside mt-2 space-y-1">
                        <li><strong>Informational:</strong> The user wants to learn something (e.g., "how to bake bread").</li>
                        <li><strong>Navigational:</strong> The user wants to go to a specific website (e.g., "youtube").</li>
                        <li><strong>Transactional:</strong> The user wants to buy something (e.g., "buy nike shoes").</li>
                        <li><strong>Commercial:</strong> The user is researching before a purchase (e.g., "best running shoes").</li>
                    </ul>
                    <p className="mt-2">Matching your title to the user's intent is crucial for high click-through rates.</p>
                </FaqAccordion>
                <FaqAccordion title="What does the SEO Score mean?">
                    <p>The SEO Score is a holistic rating from 1-100, calculated by the AI. It evaluates how well the title adheres to a variety of best practices, including:</p>
                     <ul className="list-disc list-inside mt-2 space-y-1">
                        <li><strong>Optimal Length:</strong> Is the title between 50-60 characters?</li>
                        <li><strong>Keyword Placement:</strong> Is the primary keyword included naturally, preferably near the start?</li>
                        <li><strong>Engagement Factors:</strong> Does it use power words, numbers, or emotional triggers to encourage clicks?</li>
                        <li><strong>Clarity and Readability:</strong> Is the title easy to understand and compelling?</li>
                    </ul>
                    <p className="mt-2">A higher score indicates a stronger, more optimized title.</p>
                </FaqAccordion>
                 <FaqAccordion title="What does 'CTR Prediction' mean?">
                    <p>CTR stands for Click-Through Rate. It's the percentage of people who see your title in search results and click on it. The AI provides a prediction (High, Medium, Low) based on how well the generated title aligns with best practices for grabbing attention and promising value, which are factors known to influence CTR.</p>
                </FaqAccordion>
                 <FaqAccordion title="Why is title length (50-60 characters) important?">
                    <p>Google typically displays the first 50–60 characters of a title tag. If your title is longer, it may get cut off in the search results, leading to a poor user experience and potentially lower click-through rates. This tool aims to keep titles within that optimal range.</p>
                </FaqAccordion>
             </div>
        </div>
    </ToolPageLayout>
  );
};

export default SeoTitleGenerator;