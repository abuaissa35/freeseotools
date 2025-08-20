
import { Category, Tool } from './types';

export const SEO_TOOLS_STRUCTURE = [
  {
    key: 'blogSeoTools',
    icon: 'fa-solid fa-blog',
    color: { bg: 'bg-sky-100', text: 'text-sky-600', border: 'border-sky-500/50' },
    subCategories: [
      {
        key: 'titleGenerators',
        tools: [
          { key: 'seoTitleGenerator', icon: 'fa-solid fa-heading' },
          { key: 'headlineAnalyzer', icon: 'fa-solid fa-magnifying-glass-chart' },
          { key: 'abTitleVariations', icon: 'fa-solid fa-right-left' },
          { key: 'longTailTitleGenerator', icon: 'fa-solid fa-wand-magic-sparkles' },
          { key: 'emotionalTitleGenerator', icon: 'fa-solid fa-face-laugh-beam' },
          { key: 'listicleTitleGenerator', icon: 'fa-solid fa-list-ol' },
          { key: 'questionBasedTitleGenerator', icon: 'fa-solid fa-circle-question' },
        ],
      },
      {
        key: 'metaDescriptionTools',
        tools: [
          { key: 'metaDescriptionGenerator', icon: 'fa-solid fa-file-lines' },
          { key: 'metaDescriptionOptimizer', icon: 'fa-solid fa-rocket' },
          { key: 'ctaMetaDescriptionCreator', icon: 'fa-solid fa-bullhorn' },
          { key: 'localMetaDescriptionGenerator', icon: 'fa-solid fa-map-pin' },
          { key: 'ecommerceMetaGenerator', icon: 'fa-solid fa-cart-shopping' },
        ],
      },
      {
        key: 'urlSlugOptimization',
        tools: [
          { key: 'seoSlugGenerator', icon: 'fa-solid fa-link' },
          { key: 'slugVariationsGenerator', icon: 'fa-solid fa-shuffle' },
          { key: 'breadcrumbTextGenerator', icon: 'fa-solid fa-route' },
        ],
      },
    ],
  },
  {
    key: 'socialMediaSeoTools',
    icon: 'fa-solid fa-share-nodes',
    color: { bg: 'bg-rose-100', text: 'text-rose-600', border: 'border-rose-500/50' },
    subCategories: [
      {
        key: 'facebookTools',
        tools: [
          { key: 'facebookPostGenerator', icon: 'fa-brands fa-facebook' },
          { key: 'facebookAdHeadlineOptimizer', icon: 'fa-brands fa-facebook' },
          { key: 'facebookPageBioGenerator', icon: 'fa-solid fa-address-card' },
        ],
      },
      {
        key: 'instagramTools',
        tools: [
          { key: 'instagramCaptionSeoOptimizer', icon: 'fa-brands fa-instagram' },
          { key: 'instagramReelsTitleHashtagGenerator', icon: 'fa-solid fa-clapperboard' },
          { key: 'instagramBioSeoAssistant', icon: 'fa-solid fa-user-pen' },
        ],
      },
      {
        key: 'youtubeTools',
        tools: [
          { key: 'youtubeVideoDescriptionGenerator', icon: 'fa-brands fa-youtube' },
          { key: 'youtubeChannelNameIdeas', icon: 'fa-solid fa-lightbulb' },
          { key: 'youtubeVideoTitleOptimizer', icon: 'fa-solid fa-heading' },
          { key: 'youtubeShortsHashtagGenerator', icon: 'fa-solid fa-bolt' },
        ],
      },
      {
        key: 'otherPlatforms',
        tools: [
          { key: 'twitterXHeadlineGenerator', icon: 'fa-brands fa-x-twitter' },
          { key: 'linkedinPostSeoTool', icon: 'fa-brands fa-linkedin' },
          { key: 'pinterestPinDescriptionGenerator', icon: 'fa-brands fa-pinterest' },
          { key: 'quoraAnswerSeoOptimizer', icon: 'fa-brands fa-quora' },
          { key: 'redditPostTitleFlairGenerator', icon: 'fa-brands fa-reddit-alien' },
          { key: 'tumblrPostTagGenerator', icon: 'fa-brands fa-tumblr' },
        ],
      },
      {
        key: 'universalTools',
        tools: [
          { key: 'postPreviewSnippetGenerator', icon: 'fa-solid fa-eye' },
        ]
      }
    ],
  },
  {
    key: 'keywordResearchAnalysis',
    icon: 'fa-solid fa-magnifying-glass-chart',
    color: { bg: 'bg-amber-100', text: 'text-amber-600', border: 'border-amber-500/50' },
    subCategories: [
      {
        key: 'keywordGeneration',
        tools: [
          { key: 'lsiKeywordsGenerator', icon: 'fa-solid fa-sitemap' },
          { key: 'longTailKeywordExpander', icon: 'fa-solid fa-arrows-left-right-to-line' },
          { key: 'questionKeywordsGenerator', icon: 'fa-solid fa-person-circle-question' },
          { key: 'localKeywordsGenerator', icon: 'fa-solid fa-location-dot' },
          { key: 'competitorKeywordsAnalyzer', icon: 'fa-solid fa-user-secret' },
          { key: 'keywordClusteringTool', icon: 'fa-solid fa-object-group' },
          { key: 'seasonalKeywordsGenerator', icon: 'fa-solid fa-calendar-days' },
        ],
      },
      {
        key: 'keywordAnalysis',
        tools: [
          { key: 'keywordDifficultyEstimator', icon: 'fa-solid fa-mountain-sun' },
          { key: 'searchIntentAnalyzer', icon: 'fa-solid fa-lightbulb' },
          { key: 'commercialIntentDetector', icon: 'fa-solid fa-dollar-sign' },
          { key: 'keywordOpportunityFinder', icon: 'fa-solid fa-key' },
        ],
      },
    ],
  },
  {
    key: 'contentPlanningCreation',
    icon: 'fa-solid fa-lightbulb',
    color: { bg: 'bg-indigo-100', text: 'text-indigo-600', border: 'border-indigo-500/50' },
    subCategories: [
      {
        key: 'contentIdeasPlanning',
        tools: [
          { key: 'articleIdeasGenerator', icon: 'fa-solid fa-brain' },
          { key: 'contentGapAnalyzer', icon: 'fa-solid fa-magnifying-glass-minus' },
          { key: 'trendingTopicsGenerator', icon: 'fa-solid fa-arrow-trend-up' },
          { key: 'faqGenerator', icon: 'fa-solid fa-circle-question' },
          { key: 'contentBriefCreator', icon: 'fa-solid fa-clipboard-list' },
          { key: 'topicClusterPlanner', icon: 'fa-solid fa-network-wired' },
          { key: 'contentAngleGenerator', icon: 'fa-solid fa-compass-drafting' },
        ],
      },
      {
        key: 'contentStructure',
        tools: [
          { key: 'blogOutlineGenerator', icon: 'fa-solid fa-list-check' },
          { key: 'headingGenerator', icon: 'fa-solid fa-align-left' },
          { key: 'tableOfContentsCreator', icon: 'fa-solid fa-book-bookmark' },
          { key: 'introductionGenerator', icon: 'fa-solid fa-paragraph' },
          { key: 'conclusionGenerator', icon: 'fa-solid fa-flag-checkered' },
          { key: 'subheadingOptimizer', icon: 'fa-solid fa-wrench' },
        ],
      },
      {
        key: 'contentWritingEnhancement',
        tools: [
          { key: 'seoArticleWriter', icon: 'fa-solid fa-pen-nib' },
          { key: 'contentExpander', icon: 'fa-solid fa-up-right-and-down-left-from-center' },
          { key: 'contentParaphraser', icon: 'fa-solid fa-arrows-rotate' },
          { key: 'paragraphGenerator', icon: 'fa-solid fa-indent' },
          { key: 'bulletPointGenerator', icon: 'fa-solid fa-list-ul' },
          { key: 'contentSummarizer', icon: 'fa-solid fa-compress' },
          { key: 'contentToneAdjuster', icon: 'fa-solid fa-sliders' },
        ],
      },
    ],
  },
  {
    key: 'contentOptimizationTools',
    icon: 'fa-solid fa-wrench',
    color: { bg: 'bg-teal-100', text: 'text-teal-600', border: 'border-teal-500/50' },
    subCategories: [
      {
        key: 'textAnalysisImprovement',
        tools: [
          { key: 'readabilityOptimizer', icon: 'fa-solid fa-book-open-reader' },
          { key: 'keywordDensityOptimizer', icon: 'fa-solid fa-percent' },
          { key: 'contentQualityScorer', icon: 'fa-solid fa-award' },
          { key: 'duplicateContentDetector', icon: 'fa-solid fa-clone' },
          { key: 'contentFreshnessAnalyzer', icon: 'fa-solid fa-clock-rotate-left' },
          { key: 'eatContentEnhancer', icon: 'fa-solid fa-shield-halved' },
        ],
      },
      {
        key: 'seoContentAnalysis',
        tools: [
          { key: 'contentVsKeywordMatcher', icon: 'fa-solid fa-bullseye' },
          { key: 'topicCoverageAnalyzer', icon: 'fa-solid fa-chart-pie' },
          { key: 'semanticAnalysisTool', icon: 'fa-solid fa-atom' },
          { key: 'contentCompetitorComparison', icon: 'fa-solid fa-scale-balanced' },
          { key: 'serpContentAnalyzer', icon: 'fa-solid fa-table-list' },
        ],
      },
    ],
  },
  {
    key: 'contentStrategyTools',
    icon: 'fa-solid fa-sitemap',
    color: { bg: 'bg-purple-100', text: 'text-purple-600', border: 'border-purple-500/50' },
    subCategories: [
      {
        key: 'competitiveAnalysis',
        tools: [
          { key: 'competitorContentAnalyzer', icon: 'fa-solid fa-binoculars' },
          { key: 'contentPerformancePredictor', icon: 'fa-solid fa-chart-line' },
          { key: 'advancedTrendAnalysis', icon: 'fa-solid fa-chart-simple' },
          { key: 'marketResearchGenerator', icon: 'fa-solid fa-globe' },
        ],
      },
      {
        key: 'contentPlanning',
        tools: [
          { key: 'editorialCalendarGenerator', icon: 'fa-regular fa-calendar-days' },
          { key: 'contentSeriesPlanner', icon: 'fa-solid fa-layer-group' },
          { key: 'repurposingIdeasGenerator', icon: 'fa-solid fa-recycle' },
          { key: 'contentUpdateScheduler', icon: 'fa-solid fa-bell' },
        ],
      },
    ],
  },
  {
    key: 'specializedContentGenerators',
    icon: 'fa-solid fa-wand-magic-sparkles',
    color: { bg: 'bg-pink-100', text: 'text-pink-600', border: 'border-pink-500/50' },
    subCategories: [
      {
        key: 'industrySpecificGenerators',
        tools: [
          { key: 'ecommerceProductDescriptionGenerator', icon: 'fa-solid fa-tag' },
          { key: 'servicePageContentGenerator', icon: 'fa-solid fa-concierge-bell' },
          { key: 'aboutPageGenerator', icon: 'fa-solid fa-address-card' },
          { key: 'landingPageCopyGenerator', icon: 'fa-solid fa-file-powerpoint' },
          { key: 'emailSubjectLineGenerator', icon: 'fa-solid fa-envelope' },
          { key: 'socialMediaCaptionGenerator', icon: 'fa-solid fa-hashtag' },
          { key: 'pressReleaseGenerator', icon: 'fa-solid fa-newspaper' },
        ],
      },
      {
        key: 'formatSpecificTools',
        tools: [
          { key: 'howToGuideGenerator', icon: 'fa-solid fa-book-open' },
          { key: 'listArticleGenerator', icon: 'fa-solid fa-list-numeric' },
          { key: 'comparisonArticleGenerator', icon: 'fa-solid fa-code-compare' },
          { key: 'reviewArticleGenerator', icon: 'fa-solid fa-star' },
          { key: 'caseStudyGenerator', icon: 'fa-solid fa-file-contract' },
          { key: 'interviewQuestionsGenerator', icon: 'fa-solid fa-microphone-lines' },
        ],
      },
    ],
  },
  {
    key: 'technicalContentTools',
    icon: 'fa-solid fa-code',
    color: { bg: 'bg-slate-100', text: 'text-slate-600', border: 'border-slate-500/50' },
    subCategories: [
        {
            key: 'schemaStructuredData',
            tools: [
                { key: 'faqSchemaGenerator', icon: 'fa-solid fa-comments' },
                { key: 'howToSchemaGenerator', icon: 'fa-solid fa-list-check' },
                { key: 'reviewSchemaGenerator', icon: 'fa-solid fa-star-half-stroke' },
                { key: 'articleSchemaGenerator', icon: 'fa-solid fa-file-code' },
                { key: 'recipeSchemaGenerator', icon: 'fa-solid fa-utensils' },
                { key: 'productSchemaGenerator', icon: 'fa-solid fa-box-archive' },
                { key: 'eventSchemaGenerator', icon: 'fa-solid fa-ticket' },
                { key: 'localBusinessSchemaGenerator', icon: 'fa-solid fa-store' },
                { key: 'jobPostingSchemaGenerator', icon: 'fa-solid fa-briefcase' },
                { key: 'courseSchemaGenerator', icon: 'fa-solid fa-graduation-cap' },
                { key: 'videoSchemaGenerator', icon: 'fa-solid fa-video' },
                { key: 'personSchemaGenerator', icon: 'fa-solid fa-user-tie' },
            ],
        },
        {
            key: 'optimizationTools',
            tools: [
                { key: 'altTextGenerator', icon: 'fa-solid fa-image' },
                { key: 'captionGenerator', icon: 'fa-solid fa-closed-captioning' },
                { key: 'titleTagVariations', icon: 'fa-solid fa-pen-to-square' },
                { key: 'internalLinkAnchorText', icon: 'fa-solid fa-anchor' },
            ],
        },
    ],
  },
  {
    key: 'creativeAdvancedAiTools',
    icon: 'fa-solid fa-brain',
    color: { bg: 'bg-cyan-100', text: 'text-cyan-600', border: 'border-cyan-500/50' },
    subCategories: [
        {
            key: 'personalizationEngagement',
            tools: [
                { key: 'audienceSpecificRewriter', icon: 'fa-solid fa-users-viewfinder' },
                { key: 'localizationAssistant', icon: 'fa-solid fa-language' },
                { key: 'storyGenerator', icon: 'fa-solid fa-book-journal-whills' },
            ],
        },
        {
            key: 'engagementInteractionTools',
            tools: [
              { key: 'icebreakerQuestionGenerator', icon: 'fa-regular fa-comments' },
              { key: 'hashtagSuggestionTool', icon: 'fa-solid fa-hashtag' },
              { key: 'contentHookGenerator', icon: 'fa-solid fa-magnet' },
              { key: 'callToActionPhraseGenerator', icon: 'fa-solid fa-hand-point-up' },
              { key: 'userPollAnalyzer', icon: 'fa-solid fa-magnifying-glass-chart' },
              { key: 'communityPollScheduler', icon: 'fa-solid fa-calendar-week' },
              { key: 'engagementCaptionGenerator', icon: 'fa-solid fa-comment-dots' },
              { key: 'storyInteractionIdeasGenerator', icon: 'fa-solid fa-wand-magic-sparkles' },
              { key: 'reactionEmojiGenerator', icon: 'fa-solid fa-face-grin-stars' },
              { key: 'audienceQ&AGenerator', icon: 'fa-solid fa-person-chalkboard' },
            ]
        },
    ],
  },
];

export const getSeoToolsData = (t: (key: string) => string): Category[] => {
  return SEO_TOOLS_STRUCTURE.map(category => ({
    ...category,
    title: t(`categories.${category.key}.title`),
    subCategories: category.subCategories.map(sub => ({
      title: t(`categories.${category.key}.subcategories.${sub.key}.title`),
      tools: sub.tools.map(tool => ({
        ...tool,
        name: t(`categories.${category.key}.subcategories.${sub.key}.tools.${tool.key}.name`),
        description: t(`categories.${category.key}.subcategories.${sub.key}.tools.${tool.key}.description`),
      }))
    }))
  }));
};

export const getNavbarMenuData = (t: (key: string) => string) => {
    const seoToolsData = getSeoToolsData(t);

    const contentKeys = ['blogSeoTools', 'contentPlanningCreation', 'contentOptimizationTools'];
    const keywordKeys = ['keywordResearchAnalysis', 'contentStrategyTools', 'socialMediaSeoTools'];
    const advancedKeys = ['specializedContentGenerators', 'technicalContentTools', 'creativeAdvancedAiTools'];

    const contentCategories = seoToolsData.filter(c => contentKeys.includes(c.key));
    const keywordCategories = seoToolsData.filter(c => keywordKeys.includes(c.key));
    const advancedCategories = seoToolsData.filter(c => advancedKeys.includes(c.key));

    return {
        content: { title: t('nav.content'), categories: contentCategories },
        keywords: { title: t('nav.keywords'), categories: keywordCategories },
        advanced: { title: t('nav.advanced'), categories: advancedCategories },
    };
};

export const TOOL_KEY_TO_TRANSLATION_MAP: Record<string, string> = {};
SEO_TOOLS_STRUCTURE.forEach(category => {
  category.subCategories.forEach(sub => {
    sub.tools.forEach(tool => {
      TOOL_KEY_TO_TRANSLATION_MAP[tool.key] = `categories.${category.key}.subcategories.${sub.key}.tools.${tool.key}.name`;
    });
  });
});
