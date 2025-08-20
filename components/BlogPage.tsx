
import React from 'react';
import { useTranslation, Trans } from 'react-i18next';
import { TOOL_KEY_TO_TRANSLATION_MAP } from '../constants';

interface BlogPageProps {
    onBack: () => void;
    onSelectTool: (toolKey: string) => void;
}

const ToolLink: React.FC<{ toolKey: string; onSelectTool: (key: string) => void; children?: React.ReactNode }> = ({ toolKey, onSelectTool, children }) => {
    const { t } = useTranslation();
    const translationKey = TOOL_KEY_TO_TRANSLATION_MAP[toolKey];
    const toolName = translationKey ? t(translationKey) : toolKey;
    return (
        <button onClick={() => onSelectTool(toolKey)} className="text-blue-600 font-bold hover:underline p-0 m-0 bg-transparent border-none cursor-pointer">
            {children || toolName}
        </button>
    );
};

export const BlogPage: React.FC<BlogPageProps> = ({ onBack, onSelectTool }) => {
    const { t } = useTranslation();
    const toolLinkProps = { onSelectTool };

    return (
        <div className="max-w-4xl mx-auto bg-white p-8 md:p-12 rounded-2xl border border-slate-200 shadow-lg">
            <button onClick={onBack} className="text-blue-600 hover:underline mb-6 text-sm">
                ← {t('userGuide.backToTools')}
            </button>

            <article className="prose prose-slate max-w-none prose-h1:text-4xl prose-h1:md:text-5xl prose-h2:text-3xl prose-h3:text-slate-800 prose-h4:text-slate-700 prose-table:text-sm">
                <h1><Trans i18nKey="userGuide.mainTitle" /></h1>
                <p className="text-lg text-slate-600"><Trans i18nKey="userGuide.mainSubtitle" /></p>
                <p><Trans i18nKey="userGuide.welcome" /></p>

                <h2><Trans i18nKey="userGuide.howItWorks.title" /></h2>
                <ol>
                    <li><strong><Trans i18nKey="userGuide.howItWorks.step1.title" /></strong>: <Trans i18nKey="userGuide.howItWorks.step1.description" /></li>
                    <li><strong><Trans i18nKey="userGuide.howItWorks.step2.title" /></strong>: <Trans i18nKey="userGuide.howItWorks.step2.description" /></li>
                    <li><strong><Trans i18nKey="userGuide.howItWorks.step3.title" /></strong>: <Trans i18nKey="userGuide.howItWorks.step3.description" /></li>
                    <li><strong><Trans i18nKey="userGuide.howItWorks.step4.title" /></strong>: <Trans i18nKey="userGuide.howItWorks.step4.description" /></li>
                </ol>

                <hr />

                <h3><Trans i18nKey="userGuide.category1.title" /></h3>
                <p><Trans i18nKey="userGuide.category1.description" /></p>
                <h4><Trans i18nKey="userGuide.category1.example.title" /></h4>
                <ul>
                    <li><strong><Trans i18nKey="userGuide.category1.example.inputLabel" /></strong> <Trans i18nKey="userGuide.category1.example.input" /></li>
                    <li><strong><Trans i18nKey="userGuide.category1.example.analysisLabel" /></strong> <Trans i18nKey="userGuide.category1.example.analysis" /></li>
                    <li><strong><Trans i18nKey="userGuide.category1.example.outputLabel" /></strong> <Trans i18nKey="userGuide.category1.example.output" /></li>
                </ul>

                <h4><Trans i18nKey="userGuide.category1.otherTools" /></h4>
                <table>
                    <thead>
                        <tr>
                            <th><Trans i18nKey="userGuide.tableHeaders.toolName" /></th>
                            <th><Trans i18nKey="userGuide.tableHeaders.function" /></th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><ToolLink {...toolLinkProps} toolKey="metaDescriptionGenerator" /></td>
                            <td><Trans i18nKey="userGuide.category1.tool1.function" /></td>
                        </tr>
                        <tr>
                            <td><ToolLink {...toolLinkProps} toolKey="seoSlugGenerator" /></td>
                            <td><Trans i18nKey="userGuide.category1.tool2.function" /></td>
                        </tr>
                        <tr>
                            <td><ToolLink {...toolLinkProps} toolKey="altTextGenerator" /></td>
                            <td><Trans i18nKey="userGuide.category1.tool3.function" /></td>
                        </tr>
                    </tbody>
                </table>
                <hr/>
                
                <h3><Trans i18nKey="userGuide.category2.title" /></h3>
                <p><Trans i18nKey="userGuide.category2.description" /></p>
                <h4><Trans i18nKey="userGuide.category2.example.title" /></h4>
                <p><Trans i18nKey="userGuide.category2.example.intro" /></p>
                 <ul>
                    <li><strong><Trans i18nKey="userGuide.category2.example.inputLabel" /></strong> <Trans i18nKey="userGuide.category2.example.input" /></li>
                    <li><strong><Trans i18nKey="userGuide.category2.example.analysisLabel" /></strong> <Trans i18nKey="userGuide.category2.example.analysis" /></li>
                    <li><strong><Trans i18nKey="userGuide.category2.example.outputLabel" /></strong> <Trans i18nKey="userGuide.category2.example.output" /></li>
                </ul>

                <h4><Trans i18nKey="userGuide.category2.otherTools" /></h4>
                <table>
                    <thead>
                        <tr>
                             <th><Trans i18nKey="userGuide.tableHeaders.toolName" /></th>
                            <th><Trans i18nKey="userGuide.tableHeaders.function" /></th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><ToolLink {...toolLinkProps} toolKey="keywordClusteringTool" /></td>
                            <td><Trans i18nKey="userGuide.category2.tool1.function" /></td>
                        </tr>
                        <tr>
                            <td><ToolLink {...toolLinkProps} toolKey="questionKeywordsGenerator" /></td>
                            <td><Trans i18nKey="userGuide.category2.tool2.function" /></td>
                        </tr>
                        <tr>
                            <td><ToolLink {...toolLinkProps} toolKey="competitorKeywordsAnalyzer" /></td>
                            <td><Trans i18nKey="userGuide.category2.tool3.function" /></td>
                        </tr>
                    </tbody>
                </table>
                <hr/>
                
                <h3><Trans i18nKey="userGuide.category3.title" /></h3>
                <p><Trans i18nKey="userGuide.category3.description" /></p>
                <h4><Trans i18nKey="userGuide.category3.example.title" /></h4>
                <p><Trans i18nKey="userGuide.category3.example.intro" /></p>
                 <ul>
                    <li><strong><Trans i18nKey="userGuide.category3.example.inputLabel" /></strong> <Trans i18nKey="userGuide.category3.example.input" /></li>
                    <li><strong><Trans i18nKey="userGuide.category3.example.analysisLabel" /></strong> <Trans i18nKey="userGuide.category3.example.analysis" /></li>
                    <li><strong><Trans i18nKey="userGuide.category3.example.outputLabel" /></strong> <Trans i18nKey="userGuide.category3.example.output" /></li>
                </ul>

                <h4><Trans i18nKey="userGuide.category3.otherTools" /></h4>
                <table>
                    <thead>
                        <tr>
                             <th><Trans i18nKey="userGuide.tableHeaders.toolName" /></th>
                            <th><Trans i18nKey="userGuide.tableHeaders.function" /></th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><ToolLink {...toolLinkProps} toolKey="seoArticleWriter" /></td>
                            <td><Trans i18nKey="userGuide.category3.tool1.function" /></td>
                        </tr>
                        <tr>
                            <td><ToolLink {...toolLinkProps} toolKey="contentExpander" /></td>
                             <td><Trans i18nKey="userGuide.category3.tool2.function" /></td>
                        </tr>
                    </tbody>
                </table>
                <hr/>

                <h3><Trans i18nKey="userGuide.category4.title" /></h3>
                <p><Trans i18nKey="userGuide.category4.description" /></p>
                <h4><Trans i18nKey="userGuide.category4.example.title" /></h4>
                 <ul>
                    <li><strong><Trans i18nKey="userGuide.category4.example.inputLabel" /></strong> <Trans i18nKey="userGuide.category4.example.input" /></li>
                    <li><strong><Trans i18nKey="userGuide.category4.example.outputLabel" /></strong> <Trans i18nKey="userGuide.category4.example.output" /></li>
                    <li><strong><Trans i18nKey="userGuide.category4.example.resultLabel" /></strong> <Trans i18nKey="userGuide.category4.example.result" /></li>
                </ul>

                 <h4><Trans i18nKey="userGuide.category4.otherTools" /></h4>
                 <table>
                    <thead>
                        <tr>
                             <th><Trans i18nKey="userGuide.tableHeaders.toolName" /></th>
                            <th><Trans i18nKey="userGuide.tableHeaders.function" /></th>
                        </tr>
                    </thead>
                    <tbody>
                         <tr>
                            <td><ToolLink {...toolLinkProps} toolKey="articleSchemaGenerator" /></td>
                            <td><Trans i18nKey="userGuide.category4.tool1.function" /></td>
                        </tr>
                        <tr>
                            <td><ToolLink {...toolLinkProps} toolKey="howToSchemaGenerator" /></td>
                            <td><Trans i18nKey="userGuide.category4.tool2.function" /></td>
                        </tr>
                        <tr>
                           <td><ToolLink {...toolLinkProps} toolKey="productSchemaGenerator" /></td>
                            <td><Trans i18nKey="userGuide.category4.tool3.function" /></td>
                        </tr>
                    </tbody>
                </table>
                <hr/>

                <h2><Trans i18nKey="userGuide.bestPractices.title" /></h2>
                <div className="my-6 p-4 bg-blue-50 border-s-4 border-blue-400 text-blue-800 rounded-e-lg prose-ul:my-0 prose-li:my-1">
                    <ul>
                        <li><strong><Trans i18nKey="userGuide.bestPractices.tip1.title" /></strong>: <Trans i18nKey="userGuide.bestPractices.tip1.description" /></li>
                        <li><strong><Trans i18nKey="userGuide.bestPractices.tip2.title" /></strong>: <Trans i18nKey="userGuide.bestPractices.tip2.description" /></li>
                        <li><strong><Trans i18nKey="userGuide.bestPractices.tip3.title" /></strong>: <Trans i18nKey="userGuide.bestPractices.tip3.description" /></li>
                        <li><strong><Trans i18nKey="userGuide.bestPractices.tip4.title" /></strong>: <Trans i18nKey="userGuide.bestPractices.tip4.description" /></li>
                    </ul>
                </div>

            </article>
        </div>
    );
};
