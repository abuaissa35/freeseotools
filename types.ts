
export interface Tool {
  key: string;
  name: string;
  description: string;
  icon: string;
}

export interface SubCategory {
  title: string;
  tools: Tool[];
}

export interface Category {
  key: string;
  icon: string;
  color: {
    bg: string;
    text: string;
    border: string;
  };
  title: string;
  subCategories: SubCategory[];
}

export interface GeneratedTitle {
  title: string;
  characterCount: number;
  keywordPlacement: string;
  emotionalTrigger: string;
  searchIntent: string;
  ctrPrediction: string;
  seoScore: number;
}

// Types for Headline Analyzer
export interface ScoreMetric {
    score: number;
    maxScore: number;
    feedback: string;
}

export interface SeoScoreBreakdown {
    keywordAnalysis: ScoreMetric;
    lengthOptimization: ScoreMetric;
    searchIntent: ScoreMetric;
}

export interface EngagementScoreBreakdown {
    emotionalImpact: ScoreMetric;
    readabilityClarity: ScoreMetric;
    clickWorthiness: ScoreMetric;
}

export interface Recommendation {
    suggestion: string;
    reasoning: string;
}

export interface AlternativeHeadline {
    headline: string;
    reasoning: string;
}

export interface HeadlineAnalysisResult {
    overallScore: number;
    seoScore: {
        total: number;
        breakdown: SeoScoreBreakdown;
    };
    engagementScore: {
        total: number;
        breakdown: EngagementScoreBreakdown;
    };
    recommendations: Recommendation[];
    alternativeHeadlines: AlternativeHeadline[];
}

// Types for A/B Title Variations
export interface AbTitleVariation {
  title: string;
  strategy: string;
  engagementScore: number;
  characterCount: number;
}

export interface PlatformLimits {
  google: number;
  twitter: number;

  facebook: number;
}

// Types for Long-tail Title Generator
export interface LongTailTitle {
  title: string;
  competitionScore: number;
  competitionLevel: 'Low' | 'Medium' | 'High';
  reasoning: string;
}

// Types for Emotional Title Generator
export interface EmotionalTitle {
  title: string;
  triggerUsed: string;
  impactScore: number;
  characterCount: number;
}

// Types for Listicle Title Generator
export interface ListicleTitle {
  title: string;
  formatUsed: string;
  engagementScore: number;
  characterCount: number;
}

export interface QuestionTitle {
  title: string;
  category: 'How to' | 'What is' | 'Why does';
  engagementScore: number;
  characterCount: number;
}

// Types for Meta Description Generator
export interface MetaDescription {
  description: string;
  char_count: number;
}

// Types for Meta Description Optimizer
export interface MetaDescriptionAnalysis {
  strengths: string[];
  improvements: string[];
}

export interface OptimizedVariation {
  strategy: string;
  description: string;
  characterCount: number;
  rationale: string;
}

export interface MetaDescriptionOptimizationResult {
  analysis: MetaDescriptionAnalysis;
  variations: OptimizedVariation[];
}

// Types for CTA Meta Description Creator
export interface CtaMetaDescription {
  description: string;
  characterCount: number;
  ctaUsed: string;
  actionScore: number;
}

// Types for Local Meta Description Generator
export interface LocalMetaDescription {
  description: string;
  characterCount: number;
  localSeoScore: number;
}

// Types for E-commerce Product Description Generator
export interface EcommerceProductDescription {
  metaTitle: string;
  metaDescription: string;
  shortDescription: string;
  longDescription: string; // Markdown formatted
  bulletPoints: string[];
}

// Types for SEO Slug Generator
export interface SeoSlug {
  slug: string;
  reasoning: string;
  seoScore: number;
}

// Types for Slug Variations Generator
export interface SlugVariation {
  slug: string;
  strategy: string;
  seoScore: number;
}

// Types for Breadcrumb Text Generator
export interface BreadcrumbResult {
  path: string;
  reasoning: string;
  seoScore: number;
}

// Types for LSI Keywords Generator
export interface LsiKeyword {
  term: string;
  relevance: string;
  importance: 'High' | 'Medium' | 'Low';
}

export interface LsiKeywordCategory {
  categoryName: string;
  keywords: LsiKeyword[];
}

// Types for Long-tail Keyword Expander
export interface LongTailKeyword {
  term: string;
  searchVolume: string;
  competition: 'Low' | 'Medium' | 'High';
}

export interface LongTailKeywordCategory {
  categoryName: string;
  keywords: LongTailKeyword[];
}

// Types for Question Keywords Generator
export interface QuestionKeyword {
  question: string;
  intent: 'Informational' | 'Commercial' | 'Navigational' | 'Transactional';
  searchVolume: 'Low' | 'Medium' | 'High';
}

export interface QuestionKeywordCategory {
  categoryName: string; // e.g., "What Questions", "Why Questions"
  keywords: QuestionKeyword[];
}

// Types for Local Keywords Generator
export interface LocalKeyword {
  term: string;
  searchVolume: 'Low' | 'Medium' | 'High';
  competition: 'Low' | 'Medium' | 'High';
}

export interface LocalKeywordCategory {
  categoryName: string; // e.g., "Service in [Location]", "[Location] + Keyword"
  keywords: LocalKeyword[];
}

// Types for Competitor Keywords Analyzer
export interface CompetitorKeyword {
  term: string;
  type: 'Primary' | 'Question' | 'Long-tail';
  occurrences: number;
}

export interface CompetitorKeywordCategory {
  categoryName: string;
  keywords: CompetitorKeyword[];
}

// Types for Keyword Clustering Tool
export interface KeywordCluster {
  clusterName: string;
  keywords: string[];
}

// Types for Seasonal Keywords Generator
export interface SeasonalKeyword {
  term: string;
  searchVolume: 'Low' | 'Medium' | 'High';
  competition: 'Low' | 'Medium' | 'High';
  peakMonth: string; // e.g., "December", "June-August"
}

export interface SeasonalKeywordCategory {
  categoryName: string; // e.g., "Gift Ideas", "Seasonal Activities"
  keywords: SeasonalKeyword[];
}

// Types for Keyword Difficulty Estimator
export interface KeywordDifficultyAnalysis {
  intentComplexity: string;
  contentDepth: string;
  authorityRequired: string;
}

export interface ActionableTip {
  tip: string;
  reasoning: string;
}

export interface KeywordDifficultyResult {
  difficultyScore: number;
  difficultyLevel: 'Easy' | 'Medium' | 'Hard' | 'Very Hard';
  analysis: KeywordDifficultyAnalysis;
  actionableTips: ActionableTip[];
}

// Types for Search Intent Analyzer
export interface SearchIntentResult {
  keyword: string;
  intent: 'Informational' | 'Navigational' | 'Commercial' | 'Transactional';
  confidence: number;
  reasoning: string;
}

// Types for Commercial Intent Detector
export interface CommercialIntentResult {
  keyword: string;
  commercialScore: number; // 0-100
  intentLevel: 'High' | 'Medium' | 'Low' | 'None';
  reasoning: string;
}

// Types for Keyword Opportunity Finder
export interface KeywordOpportunity {
  term: string;
  searchVolume: 'Low' | 'Medium' | 'High';
  competition: 'Low' | 'Medium' | 'High';
  opportunityScore: number; // 0-100
  reasoning: string;
}

// Types for Article Ideas Generator
export interface ArticleIdea {
  title: string;
  contentType: 'Blog Post' | 'Listicle' | 'How-to Guide' | 'Comparison' | 'Review' | 'Case Study' | 'Beginner Guide';
  angle: 'Informational' | 'Commercial' | 'Transactional' | 'Problem-Solving' | 'Inspirational' | 'Trend-Based';
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  wordCount: number;
  reasoning: string;
}

// Types for Content Gap Analyzer
export interface ContentGapOpportunity {
    topic: string;
    keywordCluster: string[];
    estimatedVolume: 'Low' | 'Medium' | 'High';
    difficulty: 'Easy' | 'Medium' | 'Hard';
    rationale: string;
}

// Types for Trending Topics Generator
export interface TrendingTopic {
    topic: string;
    trendingScore: number; // 0-100
    sentiment: 'Positive' | 'Neutral' | 'Negative';
    relatedKeywords: string[];
    contentAngle: string;
}

// Types for FAQ Generator
export interface FaqItem {
  question: string;
  answer: string;
  difficulty: 'Basic' | 'Intermediate' | 'Advanced';
  category: string;
}

// Types for Content Brief Creator
export interface KeywordStrategy {
    primaryKeywords: string[];
    secondaryKeywords: string[];
    lsiKeywords: string[];
}

export interface OutlineItem {
    heading: string; // e.g., "H2: The Importance of..."
    keyPoints: string[];
}

export interface SeoChecklistItem {
    task: string;
    completed: boolean;
}

export interface ContentBrief {
    title: string;
    targetAudience: {
        persona: string;
        painPoints: string[];
    };
    primaryGoal: string;
    keywordStrategy: KeywordStrategy;
    contentOutline: OutlineItem[];
    seoChecklist: SeoChecklistItem[];
}

// Types for Topic Cluster Planner
export interface ClusterTopic {
  title: string;
  contentType: 'Blog Post' | 'Guide' | 'Infographic' | 'Video' | 'Case Study';
  searchIntent: 'Informational' | 'Commercial' | 'Navigational' | 'Transactional';
}

export interface TopicCluster {
  pillarTopic: string;
  clusterTopics: ClusterTopic[];
}

// Types for Content Angle Generator
export interface ContentAngle {
  angleName: string;
  description: string;
  category: string;
  suggestedFormat: 'Blog Post' | 'Video' | 'Infographic' | 'Podcast' | 'Case Study';
}

// Types for Blog Outline Generator
export interface MetaData {
    seoTitle: string;
    metaDescription: string;
    slug: string;
}

export interface SubHeading {
    heading: string; // H3
    keyPoints: string[];
}
export interface OutlineSection {
    heading: string; // H2
    keyPoints: string[];
    subHeadings: SubHeading[];
}

export interface FaqSection {
    question: string;
    answer: string;
}

export interface BlogOutline {
    metaData: MetaData;
    introduction: {
        hook: string;
        body: string;
        thesis: string;
    };
    mainBody: OutlineSection[];
    conclusion: {
        summary: string;
        callToAction: string;
    };
    faqSection: FaqSection[];
}

// Types for Heading Generator
export interface GeneratedH3Heading {
    heading: string;
    seoScore: number;
    reasoning: string;
}

export interface GeneratedH2Heading {
    heading: string;
    subHeadings: GeneratedH3Heading[];
}

// Types for Table of Contents Creator
export interface TocItem {
  level: number;
  text: string;
  children: TocItem[];
}

// Types for Introduction Generator
export interface Introduction {
  fullText: string;
  hook: string;
  hookType: 'Question' | 'Statistic' | 'Storytelling' | 'Bold Statement' | 'Relatable';
  engagementScore: number;
}

// Types for Conclusion Generator
export interface Conclusion {
  fullText: string;
  strategy: string;
  impactScore: number;
}

// Types for Facebook Post Generator
export interface FacebookPost {
  postText: string;
  hashtags: string[];
  suggestedEmoji: string[];
  callToAction: string;
  tone: string;
}

// Types for Facebook Ad Headline Optimizer
export interface FacebookAdHeadline {
  headline: string;
  score: number;
  characterCount: number;
  psychologicalTrigger: string;
  reasoning: string;
}

// Types for Facebook Page Bio Generator
export interface FacebookPageBio {
  bioText: string;
  characterCount: number;
  seoScore: number;
  callToAction: string;
}

// Types for Instagram Caption SEO Optimizer
export interface InstagramCaption {
  captionText: string;
  hashtags: string[];
  suggestedEmoji: string[];
  readabilityScore: number;
  callToAction: string;
}

// Types for Instagram Reels Title & Hashtag Generator
export interface HashtagGroups {
  high: string[];
  medium: string[];
  niche: string[];
}

export interface InstagramReelContent {
  title: string;
  hashtags: HashtagGroups;
}

// Types for Instagram Bio SEO Assistant
export interface InstagramBio {
  bioText: string;
  searchabilityScore: number;
  hashtags: string[];
  emojis: string[];
  callToAction: string;
}

// Types for YouTube Video Description Generator
export interface YouTubeVideoDescription {
  description: string;
  hashtags: string[];
  seoScore: number;
  characterCount: number;
  keywordPlacement: string;
  hookStrength: 'Strong' | 'Medium' | 'Weak';
}

// Types for YouTube Channel Name Ideas
export interface YouTubeChannelNameIdea {
  name: string;
  explanation: string;
  characterCount: number;
  popularity: 'Low' | 'Medium' | 'High';
  strategy: string;
}

// Types for YouTube Video Title Optimizer
export interface YouTubeVideoTitle {
  title: string;
  score: number;
  characterCount: number;
  emotionalTrigger: string;
  reasoning: string;
}

// Types for YouTube Shorts Hashtag Generator
export interface HashtagGroup {
  trending: string[];
  broad: string[];
  niche: string[];
}

export interface YouTubeShortsHashtagSet {
  hook: string;
  hashtags: HashtagGroup;
  viralityScore: number;
}

// Types for Twitter/X Headline Generator
export interface TwitterXHeadline {
  headline: string;
  hookType: string;
  engagementScore: number;
  characterCount: number;
  reasoning: string;
}

// Types for LinkedIn Post SEO Tool
export interface LinkedInPost {
  postText: string;
  hashtags: string[];
  engagementScore: number;
  readabilityLevel: string;
  hookStrength: 'Strong' | 'Medium' | 'Weak';
}

// Types for Pinterest Pin Description Generator
export interface PinterestPinDescription {
  description: string;
  hashtags: string[];
  seoScore: number;
  characterCount: number;
  callToActionStrength: 'Strong' | 'Medium' | 'Weak';
}

// Types for Quora Answer SEO Optimizer
export interface QuoraAnswerOptimizationResult {
  analysis: {
    strengths: string[];
    improvements: string[];
  };
  variations: {
    strategy: string;
    optimizedAnswer: string;
    readabilityScore: number;
    engagementScore: number;
  }[];
}

// Types for Reddit Post Title & Flair Generator
export interface RedditPostSuggestion {
  title: string;
  flair: string;
  engagementScore: number;
  characterCount: number;
  strategy: string;
}

// Types for Tumblr Post Tag Generator
export interface TumblrTag {
  tag: string;
  popularity: 'Low' | 'Medium' | 'High';
}

export interface TumblrTagCategory {
  categoryName: string;
  tags: TumblrTag[];
}

// Types for Hashtag Suggestion Tool
export interface Hashtag {
  tag: string;
  popularity: 'Low' | 'Medium' | 'High';
}

export interface HashtagCategory {
  categoryName: string;
  tags: Hashtag[];
}

// Types for Post Preview Snippet Generator
export interface PostPreviewSnippet {
  title: string;
  description: string;
  seoScore: number;
  reasoning: string;
}

// Types for Subheading Optimizer
export interface OptimizedSubheading {
    optimizedHeading: string;
    seoScore: number;
    reasoning: string;
}

export interface SubheadingAnalysis {
    originalHeading: string;
    level: number;
    feedback: string;
    suggestions: OptimizedSubheading[];
}

export interface SubheadingOptimizationResult {
    overallFeedback: string;
    analysis: SubheadingAnalysis[];
}

// Types for SEO Article Writer
export interface SEOArticle {
  metaTitle: string;
  metaDescription: string;
  articleContent: string; // Markdown formatted
}

// Types for Content Expander
export interface ContentExpansionResult {
  expandedContent: string;
}

// Types for Content Paraphraser
export interface ParaphrasedVariation {
  rewrittenText: string;
  style: string;
  uniquenessScore: number;
}

// Types for Paragraph Generator
export interface ParagraphResult {
  paragraphText: string;
  wordCount: number;
  readabilityScore: number;
}

// Types for Bullet Point Generator
export interface BulletPointResult {
  title: string;
  points: string[];
}

// Types for Content Summarizer
export interface ContentSummaryResult {
    title: string;
    summary: string;
    wordCount: number;
    readingTimeReduction: number;
}

// Types for Content Tone Adjuster
export interface ContentToneResult {
  adjustedText: string;
  tone: string;
  analysis: string;
}

// Types for Readability Optimizer
export interface ReadabilityAnalysis {
    gradeLevel: string;
    score: number;
    issues: {
        passiveVoice: number;
        complexWords: number;
    };
}

export interface OptimizationSuggestion {
    originalSentence: string;
    suggestedSentence: string;
    reasoning: string;
}

export interface ReadabilityOptimizationResult {
    analysis: ReadabilityAnalysis;
    optimizedText: string;
    suggestions: OptimizationSuggestion[];
}

// Types for Keyword Density Optimizer
export interface KeywordDensityInfo {
    keyword: string;
    count: number;
    density: number; // as a percentage
}

export interface KeywordDensityResult {
    analysis: KeywordDensityInfo[];
    optimizedText: string;
    feedback: string;
}

// Types for Content Quality Scorer
export interface ScoreBreakdown {
    eatScore: number; // Expertise, Authoritativeness, Trustworthiness
    readabilityScore: number;
    engagementScore: number;
}

export interface ContentQualityResult {
    overallScore: number;
    scoreBreakdown: ScoreBreakdown;
    strengths: string[];
    suggestions: string[];
}

// Types for Duplicate Content Detector
export interface DuplicateContentAnalysis {
    similarityScore: number; // 0-100
    duplicateSentenceCount: number;
    analysisSummary: string;
    suggestions: string[];
}

// Types for Content Freshness Analyzer
export interface UpdateSuggestion {
    suggestion: string;
    reasoning: string;
}

export interface ContentFreshnessAnalysis {
    freshnessScore: number; // 0-100
    updatePriority: 'Critical' | 'High' | 'Medium' | 'Low';
    analysisSummary: string;
    suggestions: UpdateSuggestion[];
}

// Types for E-A-T Content Enhancer
export interface EatScoreBreakdown {
    expertise: number;
    authoritativeness: number;
    trustworthiness: number;
}

export interface EatAnalysisResult {
    overallEatScore: number;
    scoreBreakdown: EatScoreBreakdown;
    strengths: string[];
    suggestions: string[];
    enhancedContent: string;
}

// Types for Content vs Keyword Matcher
export interface KeywordMatchAnalysis {
    keyword: string;
    count: number;
    density: number; // percentage
    locations: string[]; // e.g., ["Introduction", "H2: Section Title", "Body"]
}

export interface ContentVsKeywordMatcherResult {
    overallScore: number; // 0-100
    analysisSummary: string;
    keywordAnalysis: KeywordMatchAnalysis[];
    missingKeywords: string[];
    improvementSuggestions: string[];
}

// Types for Topic Coverage Analyzer
export interface CoveredSubtopic {
    subtopic: string;
    coverageDetail: string;
}

export interface MissingSubtopic {
    subtopic: string;
    reasoning: string;
}

export interface TopicCoverageAnalysis {
    coverageScore: number;
    summary: string;
    coveredSubtopics: CoveredSubtopic[];
    missingSubtopics: MissingSubtopic[];
    suggestions: string[];
}

// Types for Semantic Analysis Tool
export interface SemanticTopic {
    topic: string;
    keywords: string[];
    relevance: number; // 0-1
}

export interface SemanticEntity {
    entity: string;
    type: string; // e.g., "Person", "Organization", "Location"
    count: number;
}

export interface SemanticSentiment {
    score: number; // -1 to 1
    magnitude: number;
    classification: 'Positive' | 'Neutral' | 'Negative' | 'Mixed';
}

export interface SemanticAnalysisResult {
    relevanceScore: number;
    summary: string;
    topicModeling: SemanticTopic[];
    entityRecognition: SemanticEntity[];
    sentimentAnalysis: SemanticSentiment;
    optimizationSuggestions: string[];
}

// Types for Content Competitor Comparison
export interface CompetitorAnalysis {
    seoScore: number;
    readabilityScore: number;
    keywordDensity: number;
    positivePoints: string[];
    negativePoints: string[];
}

export interface ContentComparisonResult {
    userAnalysis: CompetitorAnalysis;
    competitorAnalysis: CompetitorAnalysis;
    contentGapAnalysis: string[];
    actionableRecommendations: string[];
}

// Types for SERP Content Analyzer
export interface SerpAnalysisMetrics {
    averageWordCount: number;
    averageReadabilityScore: number;
    commonKeywords: string[];
    commonQuestions: string[];
    contentStructureAnalysis: string;
}

export interface SerpContentAnalysisResult {
    analysisSummary: string;
    metrics: SerpAnalysisMetrics;
    strategicRecommendations: string[];
}

// Types for Competitor Content Analyzer
export interface CompetitorContentAnalysis {
    overallStrategy: string;
    keyTopics: string[];
    primaryKeywords: string[];
    contentFormat: string;
    toneAndAudience: string;
    contentGapsAndOpportunities: string[];
    actionableTakeaways: string[];
}

// Types for Content Performance Predictor
export interface PerformanceMetric {
    name: 'Engagement' | 'Reach' | 'Conversions';
    score: number; // 0-100
    potential: string; // e.g., "High", "Medium", "Low"
    analysis: string; // Brief reasoning
}

export interface ContentPerformancePrediction {
    overallScore: number;
    predictionSummary: string;
    performanceBreakdown: PerformanceMetric[];
    suggestions: string[];
}

// Types for Advanced Trend Analysis
export interface ContentIdea {
    title: string;
    format: string;
    angle: string;
}

export interface AdvancedTrendAnalysisResult {
    topic: string;
    trendScore: number;
    trajectory: 'Rising' | 'Peaking' | 'Falling' | 'Stable';
    sentiment: 'Positive' | 'Neutral' | 'Negative' | 'Mixed';
    keyDemographics: string;
    analysisSummary: string;
    contentIdeas: ContentIdea[];
}

// Types for Market Research Generator
export interface AudiencePersona {
    name: string;
    demographics: string;
    painPoints: string[];
    goals: string[];
}

export interface ContentOpportunity {
    topic: string;
    format: string;
    angle: string;
    rationale: string;
}

export interface MarketResearchReport {
    marketOverview: string;
    swotAnalysis: {
        strengths: string[];
        weaknesses: string[];
        opportunities: string[];
        threats: string[];
    };
    targetAudience: AudiencePersona[];
    contentOpportunities: ContentOpportunity[];
}

// Types for Editorial Calendar Generator
export interface CalendarEntry {
  day: string;
  platform: string;
  topicIdea: string;
  contentFormat: string;
  keywords: string[];
  notes: string;
}

export type EditorialCalendarResult = CalendarEntry[];

// Types for Repurposing Ideas Generator
export interface RepurposingIdea {
  newFormat: string;
  platform: string;
  title: string;
  strategy: string;
}

export type RepurposingIdeasResult = RepurposingIdea[];

// Types for Content Update Scheduler
export interface UpdateTask {
  contentTitle: string;
  task: string;
  reasoning: string;
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  suggestedTiming: string;
  seoOpportunity: string;
}

export type ContentUpdateSchedule = UpdateTask[];

// Types for Content Series Planner
export interface SeriesPart {
  partNumber: number;
  title: string;
  format: 'Blog Post' | 'Video' | 'Podcast Episode' | 'Infographic';
  description: string;
}

export interface ContentSeriesPlan {
  seriesTitle: string;
  seriesDescription: string;
  parts: SeriesPart[];
}

// Types for Service Page Content Generator
export interface ServiceProcessStep {
  step: string;
  description: string;
}

export interface WhyChooseUsPoint {
  point: string;
  explanation: string;
}

export interface ServicePageFaq {
  question: string;
  answer: string;
}

export interface ServicePageContent {
  metaTitle: string;
  metaDescription: string;
  headline: string;
  introduction: string;
  serviceProcess: ServiceProcessStep[];
  whyChooseUs: WhyChooseUsPoint[];
  callToAction: string;
  faqs: ServicePageFaq[];
}

// Types for About Page Generator
export interface TeamMember {
  name: string;
  role: string;
  bio: string;
}

export interface CompanyValue {
  value: string;
  description: string;
}

export interface AboutPageContent {
  metaTitle: string;
  metaDescription: string;
  companyStory: {
    heading: string;
    body: string;
  };
  missionStatement: string;
  visionStatement: string;
  coreValues: CompanyValue[];
  teamMembers: TeamMember[];
  callToAction: string;
}

// Types for Landing Page Copy Generator
export interface ValuePropositionPoint {
  point: string;
  explanation: string;
}

export interface FeaturePoint {
  feature: string;
  benefit: string;
}

export interface Testimonial {
  quote: string;
  author: string;
}

export interface LandingPageContent {
  metaTitle: string;
  metaDescription: string;
  headline: string;
  subheadline: string;
  heroBody: string;
  valuePropositions: ValuePropositionPoint[];
  features: FeaturePoint[];
  socialProof: {
    heading: string;
    testimonials: Testimonial[];
  };
  callToAction: {
    heading: string;
    buttonText: string;
  };
}

// Types for Email Subject Line Generator
export interface EmailSubjectLine {
  subjectLine: string;
  strategy: string;
  openRatePrediction: number; // Score 0-100
  characterCount: number;
  suggestedEmoji: string[];
}

// Types for Social Media Caption Generator
export interface SocialMediaCaption {
  platform: string;
  captionText: string;
  hashtags: string[];
  suggestedEmoji: string[];
  engagementScore: number;
  strategy: string;
}

// Types for Press Release Generator
export interface PressReleaseContent {
  metaTitle: string;
  metaDescription: string;
  headline: string;
  dateline: string; // e.g., "CITY, State – Month Day, Year –"
  introduction: string; // The first paragraph (lead)
  body: string; // Markdown formatted body content
  boilerplate: string; // About the company
  mediaContact: {
    name: string;
    email: string;
    phone: string;
  };
}

// Types for How-to Guide Articles Generator
export interface HowToGuidePrerequisite {
    item: string;
    type: 'Tool' | 'Material' | 'Skill';
}
  
export interface HowToGuideStep {
    step: number;
    title: string;
    description: string;
}
  
export interface HowToGuideTroubleshooting {
    problem: string;
    solution: string;
}
  
export interface HowToGuideFaq {
    question: string;
    answer: string;
}
  
export interface HowToGuideArticle {
    metaTitle: string;
    metaDescription: string;
    headline: string;
    introduction: string;
    prerequisites: HowToGuidePrerequisite[];
    steps: HowToGuideStep[];
    troubleshooting: HowToGuideTroubleshooting[];
    faqs: HowToGuideFaq[];
    conclusion: string;
}

// Types for List Article Generator
export interface ListItem {
    title: string;
    description: string;
}

export interface ListArticleContent {
    metaTitle: string;
    metaDescription: string;
    headline: string;
    introduction: string;
    listItems: ListItem[];
    conclusion: string;
}

// Types for A vs B Comparison Article Generator
export interface FeatureComparison {
    feature: string;
    itemA: string;
    itemB: string;
}

export interface ProsCons {
    itemAPros: string[];
    itemACons: string[];
    itemBPros: string[];
    itemBCons: string[];
}

export interface UseCase {
    userProfile: string;
    recommendation: 'Item A' | 'Item B' | 'Either';
    reasoning: string;
}

export interface ComparisonArticleContent {
    metaTitle: string;
    metaDescription: string;
    headline: string;
    introduction: string;
    executiveSummary: {
        itemAName: string;
        itemBName: string;
        verdict: string;
    };
    featureComparison: FeatureComparison[];
    prosCons: ProsCons;
    useCases: UseCase[];
    conclusion: string;
}

// Types for Review Article Generator
export interface FeatureSection {
    feature: string;
    analysis: string;
}

export interface ReviewArticleContent {
    metaTitle: string;
    metaDescription: string;
    headline: string;
    introduction: string;
    featureAnalysis: FeatureSection[];
    pros: string[];
    cons: string[];
    verdict: {
        summary: string;
        starRating: number; // 1-5
    };
    faqSection: {
        question: string;
        answer: string;
    }[];
}

// Types for Case Study Generator
export interface CaseStudyMetric {
  value: string;
  label: string;
}

export interface CaseStudyContent {
  metaTitle: string;
  metaDescription: string;
  executiveSummary: string;
  challenge: string;
  solution: string;
  results: {
    body: string;
    keyMetrics: CaseStudyMetric[];
  };
  clientQuote: {
    quote: string;
    author: string;
  };
  conclusion: string;
}

// Types for Interview Questions Generator
export interface InterviewQuestion {
  question: string;
  rationale: string;
}

export interface InterviewQuestionCategory {
  categoryName: string;
  questions: InterviewQuestion[];
}

export type InterviewQuestionsResult = InterviewQuestionCategory[];

// Types for FAQ Schema Generator
export interface FaqPair {
  question: string;
  answer: string;
}

// Types for How-to Schema Generator
export interface HowToSupplyOrTool {
  name: string;
}

export interface HowToStep {
  name: string;
  text: string;
  imageUrl: string;
}

// Types for Review Schema Generator
export type ReviewItemType = 'Product' | 'Book' | 'Movie' | 'Recipe' | 'SoftwareApplication' | 'LocalBusiness';

export interface ReviewSchemaData {
    itemType: ReviewItemType;
    itemName: string;
    authorName: string;
    ratingValue: number; // 1-5
    reviewBody: string;
    // Optional fields
    brand?: string;
    sku?: string;
    isbn?: string;
    director?: string;
    recipeCuisine?: string;
    operatingSystem?: string;
    address?: string;
}

// Types for Article Schema Generator
export type ArticleType = 'Article' | 'NewsArticle' | 'BlogPosting';

export interface ArticleSchemaData {
    articleType: ArticleType;
    headline: string;
    authorName: string;
    publisherName: string;
    publisherLogoUrl: string;
    imageUrl: string;
    datePublished: string;
    dateModified: string;
}

// Types for Recipe Schema Generator
export interface RecipeIngredient {
    text: string;
}

export interface RecipeInstruction {
    text: string;
}

export interface RecipeNutrition {
    calories: string;
}

export interface RecipeSchemaData {
    name: string;
    description: string;
    authorName: string;
    datePublished: string;
    imageUrl: string;
    prepTime: string;
    cookTime: string;
    totalTime: string;
    recipeCategory: string;
    recipeCuisine: string;
    recipeYield: string;
    keywords: string;
    recipeIngredient: RecipeIngredient[];
    recipeInstructions: RecipeInstruction[];
    aggregateRating: {
        ratingValue: number;
        reviewCount: number;
    };
    nutrition: RecipeNutrition;
    videoUrl: string;
}

// Types for Product Schema Generator
export interface ProductOffer {
    priceCurrency: string;
    price: string;
    availability: string; // e.g., https://schema.org/InStock
}

export interface AggregateRating {
    ratingValue: string;
    reviewCount: string;
}

export interface ProductSchemaData {
    name: string;
    brand: string;
    description: string;
    sku: string;
    imageUrl: string;
    offer: ProductOffer;
    aggregateRating: AggregateRating;
}

// Types for Event Schema Generator
export type EventType = 'Event' | 'MusicFestival' | 'ComedyEvent' | 'TheaterEvent' | 'SportsEvent' | 'BusinessEvent' | 'EducationEvent' | 'SocialEvent';

export interface EventLocation {
    name: string;
    address: string;
}

export interface EventOffer {
    url: string;
    price: string;
    priceCurrency: string;
    availability: string;
}

export interface EventPerformer {
    name: string;
}

export interface EventSchemaData {
    eventType: EventType;
    eventName: string;
    description: string;
    startDate: string;
    endDate: string;
    isOnline: boolean;
    location: EventLocation;
    onlineUrl?: string;
    imageUrl: string;
    offers: EventOffer[];
    performers: EventPerformer[];
}

// Types for Local Business Schema Generator
export interface OpeningHours {
    dayOfWeek: string;
    opens: string;
    closes: string;
}

export interface GeoCoordinates {
    latitude: string;
    longitude: string;
}

export interface PostalAddress {
    streetAddress: string;
    addressLocality: string;
    addressRegion: string;
    postalCode: string;
    addressCountry: string;
}

export interface LocalBusinessSchemaData {
    name: string;
    businessType: string;
    description: string;
    telephone: string;
    email: string;
    url: string;
    logoUrl: string;
    address: PostalAddress;
    geo: GeoCoordinates;
    openingHours: OpeningHours[];
}

// Types for Job Posting Schema Generator
export type EmploymentType = "FULL_TIME" | "PART_TIME" | "CONTRACTOR" | "TEMPORARY" | "INTERN" | "VOLUNTEER" | "PER_DIEM" | "OTHER";

export interface MonetaryAmount {
    currency: string;
    value: {
        minValue?: string;
        maxValue?: string;
        unitText: "HOUR" | "DAY" | "WEEK" | "MONTH" | "YEAR";
    }
}

export interface JobLocation {
    streetAddress: string;
    addressLocality: string;
    addressRegion: string;
    postalCode: string;
    addressCountry: string;
}

export interface HiringOrganization {
    name: string;
    website: string;
    logo: string;
}

export interface JobPostingSchemaData {
    title: string;
    description: string;
    employmentType: EmploymentType[];
    datePosted: string;
    validThrough: string;
    hiringOrganization: HiringOrganization;
    jobLocation: JobLocation;
    isRemote: boolean;
    baseSalary?: MonetaryAmount;
}

// Types for Course Schema Generator
export interface CourseProvider {
    name: string;
    url: string;
}

export interface CourseInstructor {
    name: string;
    title: string;
}

export interface CourseSchemaData {
    courseName: string;
    description: string;
    provider: CourseProvider;
    instructor: CourseInstructor;
}

// Types for Video Schema Generator
export interface VideoPublisher {
    name: string;
    logoUrl: string;
}

export interface VideoSchemaData {
    name: string;
    description: string;
    thumbnailUrl: string;
    uploadDate: string;
    duration: string; // ISO 8601 format, e.g., PT2M30S
    contentUrl: string;
    publisher: VideoPublisher;
}

// Types for Person Schema Generator
export interface PersonWorksFor {
    name: string;
    url: string;
}

export interface PersonSchemaData {
    personType: 'Person' | 'Author';
    name: string;
    url: string;
    image: string;
    description: string;
    jobTitle: string;
    worksFor: PersonWorksFor;
    knowsAbout: string; // Comma-separated
    award: string; // Comma-separated
    alumniOf: string;
    sameAs: string[];
    publishingPrinciples: string;
}

// Types for Alt Text Generator
export interface AltTextResult {
  text: string;
  seoScore: number;
  strategy: string; // e.g., "Descriptive", "Keyword-focused"
}

// Types for Title Tag Variations Generator
export interface TitleTagVariation {
  title: string;
  strategy: string; // e.g., "SEO-Optimized", "Click-Worthy"
  score: number; // 0-100
  characterCount: number;
  rationale: string;
}

// Types for Internal Link Anchor Text Generator
export interface InternalLinkAnchorText {
  anchorText: string;
  type: 'Exact Match' | 'Partial Match' | 'Branded' | 'Descriptive' | 'Generic' | 'Naked URL';
  relevanceScore: number; // 0-100
  reasoning: string;
  placementContext?: string;
  htmlCode?: string;
}

// Types for Personalization & Engagement Suite
export interface AudienceRewriterResult {
  rewrittenText: string;
  analysis: {
    toneShift: string;
    vocabularyChanges: string;
    complexityAdjustment: string;
  };
}

export interface LocalizationNote {
  changeType: 'Translation' | 'Cultural Adaptation' | 'Formatting' | 'Legal' | 'Sensitivity';
  original: string;
  localized: string;
  reasoning: string;
}

export interface LocalizationResult {
  localizedText: string;
  notes: LocalizationNote[];
}

export interface Hook {
  hookText: string;
  hookType: string;
  platform: string;
  psychologicalTrigger: string;
  engagementScore: number;
}

export interface StoryResult {
  title: string;
  framework: 'Hero\'s Journey' | 'Problem-Solution' | 'Before-After' | 'Customer Success';
  storyContent: string; // Markdown formatted
  emotionalArcAnalysis: string;
}

export interface CallToAction {
  ctaText: string;
  platform: string;
  goal: string;
  psychologicalPrinciple: string;
  conversionScore: number;
  emotionalTrigger: string;
  placementSuggestion: string;
  designSuggestion: string;
  urgency: string;
}

// Engagement & Interaction Tools
export interface IcebreakerQuestion {
  question: string;
  category: string;
  difficulty: 'Light' | 'Medium' | 'Deep';
  engagementScore: number; // 1-10
}

export interface PollContentRecommendation {
    title: string;
    format: string; // e.g., "Blog Post", "Instagram Reel", "YouTube Video"
    rationale: string;
}

export interface UserPollAnalysisResult {
    overallSummary: string;
    sentimentAnalysis: string;
    audienceInsights: string[];
    contentRecommendations: PollContentRecommendation[];
}

export interface PollScheduleEntry {
  day: string;
  platform: string;
  question: string;
  options: string[];
  optimalTime: string;
  rationale: string;
  notes?: string; // Optional field for A/B testing ideas, etc.
}

export interface EngagementCaption {
  captionText: string;
  hashtags: string[];
  suggestedEmoji: string[];
  engagementScore: number;
  strategy: string;
}

export interface StoryInteractionIdea {
  title: string;
  interactionType: 'Poll' | 'Quiz' | 'Q&A' | 'Slider' | 'This or That';
  description: string;
  example: string;
  engagementPotential: number; // Score 1-10
}

export interface ReactionEmojiResult {
  emojis: string[];
  matchedTone: string;
  rationale: string;
  engagementScore: number;
}

export interface AudienceQuestion {
  question: string;
  category: string;
  questionType: 'Open-Ended' | 'Specific' | 'Opinion-Based' | 'Fun';
  rationale: string;
}

export interface AudienceQuestionCategory {
  categoryName: string;
  questions: AudienceQuestion[];
}
