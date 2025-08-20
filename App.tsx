
import React, { useState, useEffect, useMemo } from 'react';
import { getSeoToolsData } from './constants';
import { Tool, Category } from './types';
import SeoTitleGenerator from './components/generators/SeoTitleGenerator';
import HeadlineAnalyzer from './components/generators/HeadlineAnalyzer';
import AbTitleVariations from './components/generators/AbTitleVariations';
import LongTailTitleGenerator from './components/generators/LongTailTitleGenerator';
import EmotionalTitleGenerator from './components/generators/EmotionalTitleGenerator';
import ListicleTitleGenerator from './components/generators/ListicleTitleGenerator';
import QuestionbasedTitleGenerator from './components/generators/QuestionbasedTitleGenerator';
import MetaDescriptionGenerator from './components/generators/MetaDescriptionGenerator';
import MetaDescriptionOptimizer from './components/generators/MetaDescriptionOptimizer';
import CtaMetaDescriptionCreator from './components/generators/CtaMetaDescriptionCreator';
import LocalMetaDescriptionGenerator from './components/generators/LocalMetaDescriptionGenerator';
import EcommerceProductDescriptionGenerator from './components/generators/EcommerceProductDescriptionGenerator';
import SeoSlugGenerator from './components/generators/SeoSlugGenerator';
import SlugVariationsGenerator from './components/generators/SlugVariationsGenerator';
import BreadcrumbTextGenerator from './components/generators/BreadcrumbTextGenerator';
import LsiKeywordsGenerator from './components/generators/LsiKeywordsGenerator';
import LongTailKeywordExpander from './components/generators/LongTailKeywordExpander';
import QuestionKeywordsGenerator from './components/generators/QuestionKeywordsGenerator';
import LocalKeywordsGenerator from './components/generators/LocalKeywordsGenerator';
import CompetitorKeywordsAnalyzer from './components/generators/CompetitorKeywordsAnalyzer';
import KeywordClusteringTool from './components/generators/KeywordClusteringTool';
import SeasonalKeywordsGenerator from './components/generators/SeasonalKeywordsGenerator';
import KeywordDifficultyEstimator from './components/generators/KeywordDifficultyEstimator';
import SearchIntentAnalyzer from './components/generators/SearchIntentAnalyzer';
import CommercialIntentDetector from './components/generators/CommercialIntentDetector';
import KeywordOpportunityFinder from './components/generators/KeywordOpportunityFinder';
import ArticleIdeasGenerator from './components/generators/ArticleIdeasGenerator';
import ContentGapAnalyzer from './components/generators/ContentGapAnalyzer';
import TrendingTopicsGenerator from './components/generators/TrendingTopicsGenerator';
import FaqGenerator from './components/generators/FaqGenerator';
import ContentBriefCreator from './components/generators/ContentBriefCreatorTool';
import TopicClusterPlanner from './components/generators/TopicClusterPlanner';
import ContentAngleGenerator from './components/generators/ContentAngleGenerator';
import BlogOutlineGenerator from './components/generators/BlogOutlineGenerator';
import HeadingGeneratorTools from './components/generators/HeadingGeneratorTools';
import TableContentsCreator from './components/generators/TableContentsCreator';
import IntroductionGenerator from './components/generators/IntroductionGenerator';
import ConclusionGenerator from './components/generators/ConclusionGenerator';
import SubheadingOptimizerTool from './components/generators/SubheadingOptimizerTool';
import FacebookPostGenerator from './components/generators/FacebookPostGenerator';
import FacebookAdHeadlineOptimizer from './components/generators/FacebookAdHeadlineOptimizer';
import FacebookPageBioGenerator from './components/generators/FacebookPageBioGenerator';
import InstagramCaptionSEOOptimizer from './components/generators/InstagramCaptionSEOOptimizer';
import InstagramReelsTitleHashtagGenerator from './components/generators/InstagramReelsTitleHashtagGenerator';
import InstagramBioSEOAssistant from './components/generators/InstagramBioSEOAssistant';
import YouTubeVideoDescriptionGenerator from './components/generators/YouTubeVideoDescriptionGenerator';
import YouTubeChannelNameIdeas from './components/generators/YouTubeChannelNameIdeas';
import YouTubeVideoTitleOptimizer from './components/generators/YouTubeVideoTitleOptimizer';
import YouTubeShortsHashtagGenerator from './components/generators/YouTubeShortsHashtagGenerator';
import TwitterXHeadlineGenerator from './components/generators/TwitterXHeadlineGenerator';
import LinkedInPostSEOTool from './components/generators/LinkedInPostSEOTool';
import PinterestPinDescriptionGenerator from './components/generators/PinterestPinDescriptionGenerator';
import QuoraAnswerSEOOptimizer from './components/generators/QuoraAnswerSEOOptimizer';
import RedditPostTitleFlairGenerator from './components/generators/RedditPostTitleFlairGenerator';
import TumblrPostTagGenerator from './components/generators/TumblrPostTagGenerator';
import HashtagSuggestionTool from './components/generators/HashtagSuggestionTool';
import PostPreviewSnippetGenerator from './components/generators/PostPreviewSnippetGenerator';
import SEOArticleWriter from './components/generators/SEOArticleWriter';
import ContentExpanderTool from './components/generators/ContentExpanderTool';
import ContentParaphraserTool from './components/generators/ContentParaphraserTool';
import ParagraphGenerator from './components/generators/ParagraphGenerator';
import BulletPointGenerator from './components/generators/BulletPointGenerator';
import ContentSummarizerTool from './components/generators/ContentSummarizerTool';
import ContentToneAdjuster from './components/generators/ContentToneAdjuster';
import ReadabilityOptimizerTool from './components/generators/ReadabilityOptimizerTool';
import KeywordDensityOptimizer from './components/generators/KeywordDensityOptimizer';
import ContentQualityScorer from './components/generators/ContentQualityScorer';
import DuplicateContentDetector from './components/generators/DuplicateContentDetector';
import ContentFreshnessAnalyzer from './components/generators/ContentFreshnessAnalyzer';
import EatContentEnhancerTool from './components/generators/EatContentEnhancerTool';
import ContentVsKeywordMatcher from './components/generators/ContentVsKeywordMatcher';
import TopicCoverageAnalyzer from './components/generators/TopicCoverageAnalyzer';
import SemanticAnalysisTool from './components/generators/SemanticAnalysisTool';
import ContentCompetitorComparison from './components/generators/ContentCompetitorComparison';
import SerpContentAnalyzer from './components/generators/SerpContentAnalyzer';
import CompetitorContentAnalyzer from './components/generators/CompetitorContentAnalyzer';
import ContentPerformancePredictor from './components/generators/ContentPerformancePredictor';
import AdvancedTrendAnalysis from './components/generators/AdvancedTrendAnalysis';
import MarketResearchGenerator from './components/generators/MarketResearchGenerator';
import EditorialCalendarGenerator from './components/generators/EditorialCalendarGenerator';
import RepurposingIdeasGenerator from './components/generators/RepurposingIdeasGenerator';
import ContentUpdateScheduler from './components/generators/ContentUpdateScheduler';
import ContentSeriesPlanner from './components/generators/ContentSeriesPlanner';
import ServicePageContentGenerator from './components/generators/ServicePageContentGenerator';
import AboutPageGenerator from './components/generators/AboutPageGenerator';
import LandingPageCopyGenerator from './components/generators/LandingPageCopyGenerator';
import EmailSubjectLineGenerator from './components/generators/EmailSubjectLineGenerator';
import SocialMediaCaptionGenerator from './components/generators/SocialMediaCaptionGenerator';
import PressReleaseGenerator from './components/generators/PressReleaseGenerator';
import HowToGuideArticlesGenerator from './components/generators/HowToGuideArticlesGenerator';
import ListArticleGenerator from './components/generators/ListArticleGenerator';
import ComparisonArticleGenerator from './components/generators/ComparisonArticleGenerator';
import ReviewArticleGenerator from './components/generators/ReviewArticleGenerator';
import CaseStudyGenerator from './components/generators/CaseStudyGenerator';
import InterviewQuestionsGenerator from './components/generators/InterviewQuestionsGenerator';
import FAQSchemaGenerator from './components/generators/FAQSchemaGenerator';
import HowToSchemaGenerator from './components/generators/HowToSchemaGenerator';
import ReviewSchemaGenerator from './components/generators/ReviewSchemaGenerator';
import ArticleSchemaGenerator from './components/generators/ArticleSchemaGenerator';
import RecipeSchemaGenerator from './components/generators/RecipeSchemaGenerator';
import ProductSchemaGenerator from './components/generators/ProductSchemaGenerator';
import EventSchemaGenerator from './components/generators/EventSchemaGenerator';
import BusinessSchemaGenerator from './components/generators/BusinessSchemaGenerator';
import JobPostingSchemaGenerator from './components/generators/JobPostingSchemaGenerator';
import CourseSchemaGenerator from './components/generators/CourseSchemaGenerator';
import VideoSchemaGenerator from './components/generators/VideoSchemaGenerator';
import PersonSchemaGenerator from './components/generators/PersonSchemaGenerator';
import AltTextGenerator from './components/generators/AltTextGenerator';
import CaptionGenerator from './components/generators/CaptionGenerator';
import TitleTagVariationsGenerator from './components/generators/TitleTagVariationsGenerator';
import InternalLinkAnchorTextGenerator from './components/generators/InternalLinkAnchorTextGenerator';
import AudienceSpecificRewriter from './components/generators/AudienceSpecificRewriter';
import LocalizationAssistant from './components/generators/LocalizationAssistant';
import HookGenerator from './components/generators/HookGenerator';
import StoryGenerator from './components/generators/StoryGenerator';
import CallToActionGenerator from './components/generators/CallToActionGenerator';
import IcebreakerQuestionGenerator from './components/generators/IcebreakerQuestionGenerator';
import UserPollAnalyzer from './components/generators/UserPollAnalyzer';
import CommunityPollScheduler from './components/generators/CommunityPollScheduler';
import EngagementCaptionGenerator from './components/generators/EngagementCaptionGenerator';
import StoryInteractionIdeasGenerator from './components/generators/StoryInteractionIdeasGenerator';
import ReactionEmojiGenerator from './components/generators/ReactionEmojiGenerator';
import { GeneratedTitle } from './types';
import Navbar from './components/Navbar';
import { BlogPage } from './components/BlogPage';
import AudienceQAGenerator from './components/generators/AudienceQAGenerator';
import { useTranslation } from 'react-i18next';
import SettingsModal from './components/SettingsModal';
import Footer from './components/Footer';
import HomePage from './components/HomePage';

type View = 'home' | 'tool' | 'blog';

const App: React.FC = () => {
  const { t, i18n } = useTranslation();
  
  const [currentView, setCurrentView] = useState<View>('home');
  const [selectedToolKey, setSelectedToolKey] = useState<string | null>(null);
  const [lastResults, setLastResults] = useState<GeneratedTitle[]>([]);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [selectedCategoryKey, setSelectedCategoryKey] = useState<string | null>(null);

  const SEO_TOOLS_DATA = useMemo(() => getSeoToolsData(t), [t]);

  const toolKeyToInfoMap = useMemo(() => {
    const map = new Map<string, { tool: Tool; category: Category }>();
    SEO_TOOLS_DATA.forEach(category => {
        category.subCategories.forEach(sub => {
            sub.tools.forEach(tool => {
                map.set(tool.key, { tool, category });
            });
        });
    });
    return map;
  }, [SEO_TOOLS_DATA]);

  useEffect(() => {
    document.documentElement.lang = i18n.language;
    document.documentElement.dir = i18n.dir(i18n.language);
  }, [i18n, i18n.language]);

  // Scroll to top on view change
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [currentView, selectedToolKey]);
  
  // Set initial category for the new home page
  useEffect(() => {
    if (SEO_TOOLS_DATA.length > 0 && !selectedCategoryKey) {
        setSelectedCategoryKey(SEO_TOOLS_DATA[0].key);
    }
  }, [SEO_TOOLS_DATA, selectedCategoryKey]);

  const navigateTo = (view: 'home' | 'blog') => {
    setCurrentView(view);
    setSelectedToolKey(null);
  };
  
  const handleSelectTool = (toolKey: string) => {
    if (toolKeyToInfoMap.has(toolKey)) {
        setSelectedToolKey(toolKey);
        setCurrentView('tool');
    } else {
        console.warn(`Could not find tool with key: ${toolKey}`);
        navigateTo('home');
    }
  };

  const handleSetResults = (results: GeneratedTitle[]) => {
    setLastResults(results);
  }

  const handleClearResults = () => {
    setLastResults([]);
  }

  const handleEditResults = () => {
    handleSelectTool('seoTitleGenerator');
  }

  const handleBack = () => {
    navigateTo('home');
  }
  
  const handleSelectCategory = (categoryKey: string) => {
    setSelectedCategoryKey(categoryKey);
  };
  
  const getToolComponent = (toolKey: string, categoryTitle: string, toolName: string) => {
    const props = {
        onBack: handleBack,
        categoryTitle,
        toolName,
        onSelectTool: handleSelectTool,
    };

    const toolMap: { [key: string]: React.ReactElement } = {
        'seoTitleGenerator': <SeoTitleGenerator {...props} onGenerateComplete={handleSetResults} initialData={lastResults} />,
        'headlineAnalyzer': <HeadlineAnalyzer {...props} />,
        'abTitleVariations': <AbTitleVariations {...props} />,
        'longTailTitleGenerator': <LongTailTitleGenerator {...props} />,
        'emotionalTitleGenerator': <EmotionalTitleGenerator {...props} />,
        'listicleTitleGenerator': <ListicleTitleGenerator {...props} />,
        'questionBasedTitleGenerator': <QuestionbasedTitleGenerator {...props} />,
        'metaDescriptionGenerator': <MetaDescriptionGenerator {...props} />,
        'metaDescriptionOptimizer': <MetaDescriptionOptimizer {...props} />,
        'ctaMetaDescriptionCreator': <CtaMetaDescriptionCreator {...props} />,
        'localMetaDescriptionGenerator': <LocalMetaDescriptionGenerator {...props} />,
        'ecommerceMetaGenerator': <EcommerceProductDescriptionGenerator {...props} />,
        'seoSlugGenerator': <SeoSlugGenerator {...props} />,
        'slugVariationsGenerator': <SlugVariationsGenerator {...props} />,
        'breadcrumbTextGenerator': <BreadcrumbTextGenerator {...props} />,
        'facebookPostGenerator': <FacebookPostGenerator {...props} />,
        'facebookAdHeadlineOptimizer': <FacebookAdHeadlineOptimizer {...props} />,
        'facebookPageBioGenerator': <FacebookPageBioGenerator {...props} />,
        'instagramCaptionSeoOptimizer': <InstagramCaptionSEOOptimizer {...props} />,
        'instagramReelsTitleHashtagGenerator': <InstagramReelsTitleHashtagGenerator {...props} />,
        'instagramBioSeoAssistant': <InstagramBioSEOAssistant {...props} />,
        'youtubeVideoDescriptionGenerator': <YouTubeVideoDescriptionGenerator {...props} />,
        'youtubeChannelNameIdeas': <YouTubeChannelNameIdeas {...props} />,
        'youtubeVideoTitleOptimizer': <YouTubeVideoTitleOptimizer {...props} />,
        'youtubeShortsHashtagGenerator': <YouTubeShortsHashtagGenerator {...props} />,
        'twitterXHeadlineGenerator': <TwitterXHeadlineGenerator {...props} />,
        'linkedinPostSeoTool': <LinkedInPostSEOTool {...props} />,
        'pinterestPinDescriptionGenerator': <PinterestPinDescriptionGenerator {...props} />,
        'quoraAnswerSeoOptimizer': <QuoraAnswerSEOOptimizer {...props} />,
        'redditPostTitleFlairGenerator': <RedditPostTitleFlairGenerator {...props} />,
        'tumblrPostTagGenerator': <TumblrPostTagGenerator {...props} />,
        'postPreviewSnippetGenerator': <PostPreviewSnippetGenerator {...props} />,
        'lsiKeywordsGenerator': <LsiKeywordsGenerator {...props} />,
        'longTailKeywordExpander': <LongTailKeywordExpander {...props} />,
        'questionKeywordsGenerator': <QuestionKeywordsGenerator {...props} />,
        'localKeywordsGenerator': <LocalKeywordsGenerator {...props} />,
        'competitorKeywordsAnalyzer': <CompetitorKeywordsAnalyzer {...props} />,
        'keywordClusteringTool': <KeywordClusteringTool {...props} />,
        'seasonalKeywordsGenerator': <SeasonalKeywordsGenerator {...props} />,
        'keywordDifficultyEstimator': <KeywordDifficultyEstimator {...props} />,
        'searchIntentAnalyzer': <SearchIntentAnalyzer {...props} />,
        'commercialIntentDetector': <CommercialIntentDetector {...props} />,
        'keywordOpportunityFinder': <KeywordOpportunityFinder {...props} />,
        'articleIdeasGenerator': <ArticleIdeasGenerator {...props} />,
        'contentGapAnalyzer': <ContentGapAnalyzer {...props} />,
        'trendingTopicsGenerator': <TrendingTopicsGenerator {...props} />,
        'faqGenerator': <FaqGenerator {...props} />,
        'contentBriefCreator': <ContentBriefCreator {...props} />,
        'topicClusterPlanner': <TopicClusterPlanner {...props} />,
        'contentAngleGenerator': <ContentAngleGenerator {...props} />,
        'blogOutlineGenerator': <BlogOutlineGenerator {...props} />,
        'headingGenerator': <HeadingGeneratorTools {...props} />,
        'tableOfContentsCreator': <TableContentsCreator {...props} />,
        'introductionGenerator': <IntroductionGenerator {...props} />,
        'conclusionGenerator': <ConclusionGenerator {...props} />,
        'subheadingOptimizer': <SubheadingOptimizerTool {...props} />,
        'seoArticleWriter': <SEOArticleWriter {...props} />,
        'contentExpander': <ContentExpanderTool {...props} />,
        'contentParaphraser': <ContentParaphraserTool {...props} />,
        'paragraphGenerator': <ParagraphGenerator {...props} />,
        'bulletPointGenerator': <BulletPointGenerator {...props} />,
        'contentSummarizer': <ContentSummarizerTool {...props} />,
        'contentToneAdjuster': <ContentToneAdjuster {...props} />,
        'readabilityOptimizer': <ReadabilityOptimizerTool {...props} />,
        'keywordDensityOptimizer': <KeywordDensityOptimizer {...props} />,
        'contentQualityScorer': <ContentQualityScorer {...props} />,
        'duplicateContentDetector': <DuplicateContentDetector {...props} />,
        'contentFreshnessAnalyzer': <ContentFreshnessAnalyzer {...props} />,
        'eatContentEnhancer': <EatContentEnhancerTool {...props} />,
        'contentVsKeywordMatcher': <ContentVsKeywordMatcher {...props} />,
        'topicCoverageAnalyzer': <TopicCoverageAnalyzer {...props} />,
        'semanticAnalysisTool': <SemanticAnalysisTool {...props} />,
        'contentCompetitorComparison': <ContentCompetitorComparison {...props} />,
        'serpContentAnalyzer': <SerpContentAnalyzer {...props} />,
        'competitorContentAnalyzer': <CompetitorContentAnalyzer {...props} />,
        'contentPerformancePredictor': <ContentPerformancePredictor {...props} />,
        'advancedTrendAnalysis': <AdvancedTrendAnalysis {...props} />,
        'marketResearchGenerator': <MarketResearchGenerator {...props} />,
        'editorialCalendarGenerator': <EditorialCalendarGenerator {...props} />,
        'contentSeriesPlanner': <ContentSeriesPlanner {...props} />,
        'repurposingIdeasGenerator': <RepurposingIdeasGenerator {...props} />,
        'contentUpdateScheduler': <ContentUpdateScheduler {...props} />,
        'ecommerceProductDescriptionGenerator': <EcommerceProductDescriptionGenerator {...props} />,
        'servicePageContentGenerator': <ServicePageContentGenerator {...props} />,
        'aboutPageGenerator': <AboutPageGenerator {...props} />,
        'landingPageCopyGenerator': <LandingPageCopyGenerator {...props} />,
        'emailSubjectLineGenerator': <EmailSubjectLineGenerator {...props} />,
        'socialMediaCaptionGenerator': <SocialMediaCaptionGenerator {...props} />,
        'pressReleaseGenerator': <PressReleaseGenerator {...props} />,
        'howToGuideGenerator': <HowToGuideArticlesGenerator {...props} />,
        'listArticleGenerator': <ListArticleGenerator {...props} />,
        'comparisonArticleGenerator': <ComparisonArticleGenerator {...props} />,
        'reviewArticleGenerator': <ReviewArticleGenerator {...props} />,
        'caseStudyGenerator': <CaseStudyGenerator {...props} />,
        'interviewQuestionsGenerator': <InterviewQuestionsGenerator {...props} />,
        'faqSchemaGenerator': <FAQSchemaGenerator {...props} />,
        'howToSchemaGenerator': <HowToSchemaGenerator {...props} />,
        'reviewSchemaGenerator': <ReviewSchemaGenerator {...props} />,
        'articleSchemaGenerator': <ArticleSchemaGenerator {...props} />,
        'recipeSchemaGenerator': <RecipeSchemaGenerator {...props} />,
        'productSchemaGenerator': <ProductSchemaGenerator {...props} />,
        'eventSchemaGenerator': <EventSchemaGenerator {...props} />,
        'localBusinessSchemaGenerator': <BusinessSchemaGenerator {...props} />,
        'jobPostingSchemaGenerator': <JobPostingSchemaGenerator {...props} />,
        'courseSchemaGenerator': <CourseSchemaGenerator {...props} />,
        'videoSchemaGenerator': <VideoSchemaGenerator {...props} />,
        'personSchemaGenerator': <PersonSchemaGenerator {...props} />,
        'altTextGenerator': <AltTextGenerator {...props} />,
        'captionGenerator': <CaptionGenerator {...props} />,
        'titleTagVariations': <TitleTagVariationsGenerator {...props} />,
        'internalLinkAnchorText': <InternalLinkAnchorTextGenerator {...props} />,
        'audienceSpecificRewriter': <AudienceSpecificRewriter {...props} />,
        'localizationAssistant': <LocalizationAssistant {...props} />,
        'contentHookGenerator': <HookGenerator {...props} />,
        'storyGenerator': <StoryGenerator {...props} />,
        'callToActionPhraseGenerator': <CallToActionGenerator {...props} />,
        'icebreakerQuestionGenerator': <IcebreakerQuestionGenerator {...props} />,
        'hashtagSuggestionTool': <HashtagSuggestionTool {...props} />,
        'userPollAnalyzer': <UserPollAnalyzer {...props} />,
        'communityPollScheduler': <CommunityPollScheduler {...props} />,
        'engagementCaptionGenerator': <EngagementCaptionGenerator {...props} />,
        'storyInteractionIdeasGenerator': <StoryInteractionIdeasGenerator {...props} />,
        'reactionEmojiGenerator': <ReactionEmojiGenerator {...props} />,
        'audienceQ&AGenerator': <AudienceQAGenerator {...props} />,
    };
    
    return toolMap[toolKey] || null;
  }

  const renderContent = () => {
    switch (currentView) {
      case 'tool':
        if (selectedToolKey) {
          const toolInfo = toolKeyToInfoMap.get(selectedToolKey);
          if (toolInfo) {
              const ToolComponent = getToolComponent(selectedToolKey, toolInfo.category.title, toolInfo.tool.name);
              return ToolComponent || <div>Tool not found: {toolInfo.tool.name}</div>;
          }
        }
        // Fallback to home if tool is somehow not set
        navigateTo('home');
        return null;

      case 'blog':
        return <BlogPage onBack={() => navigateTo('home')} onSelectTool={handleSelectTool} />;
      
      case 'home':
      default:
        const selectedCategory = SEO_TOOLS_DATA.find(c => c.key === selectedCategoryKey) || SEO_TOOLS_DATA[0];
        return (
          <HomePage
            categories={SEO_TOOLS_DATA}
            selectedCategory={selectedCategory}
            onSelectCategory={handleSelectCategory}
            onSelectTool={handleSelectTool}
            lastResults={lastResults}
            onClearLastResults={handleClearResults}
            onEditLastResults={handleEditResults}
          />
        );
    }
  };

  return (
    <div className="bg-slate-50 min-h-screen flex flex-col">
      <Navbar onNavigatePath={navigateTo} onSelectTool={handleSelectTool} onOpenSettings={() => setIsSettingsOpen(true)} />
      <main className="container mx-auto px-4 py-24 flex-grow">
        {renderContent()}
      </main>
      <Footer onNavigatePath={navigateTo} onSelectTool={handleSelectTool} />
      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
    </div>
  );
};

export default App;
