import React from 'react';
import { useTranslation } from 'react-i18next';
import Logo from './Logo';

interface FooterProps {
    onSelectTool: (toolKey: string) => void;
    onNavigatePath: (path: 'home' | 'blog') => void;
}

const Footer: React.FC<FooterProps> = ({ onSelectTool, onNavigatePath }) => {
    const { t } = useTranslation();

    const essentialTools = [
        { key: 'seoTitleGenerator', name: t('footer.tools.tool1') },
        { key: 'metaDescriptionOptimizer', name: t('footer.tools.tool2') },
        { key: 'keywordClusteringTool', name: t('footer.tools.tool3') },
        { key: 'lsiKeywordsGenerator', name: t('footer.tools.tool4') },
        { key: 'headlineAnalyzer', name: t('footer.tools.tool5') },
    ];

    const importantPages = [
        { name: t('footer.pages.privacy'), href: '#' },
        { name: t('footer.pages.terms'), href: '#' },
        { name: t('footer.pages.contact'), href: '#' },
        { name: t('footer.pages.about'), href: '#' },
    ];

    const FooterLink: React.FC<{ onClick: () => void; children: React.ReactNode }> = ({ onClick, children }) => (
        <button onClick={onClick} className="text-slate-400 hover:text-blue-400 hover:underline transition-colors duration-200">
            {children}
        </button>
    );
     const PageLink: React.FC<{ href: string; children: React.ReactNode }> = ({ href, children }) => (
        <a href={href} className="text-slate-400 hover:text-blue-400 hover:underline transition-colors duration-200">
            {children}
        </a>
    );

    return (
        <footer className="bg-slate-900 text-slate-300">
            <div className="container mx-auto px-4 py-12">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {/* Column 1: Logo and Tagline */}
                    <div className="space-y-4">
                        <Logo textColor="text-white" />
                        <p className="text-sm text-slate-400 max-w-xs">{t('footer.tagline')}</p>
                    </div>

                    {/* Column 2: Essential Tools */}
                    <div>
                        <h3 className="text-lg font-bold text-white mb-4">{t('footer.tools.title')}</h3>
                        <ul className="space-y-2 text-sm">
                            {essentialTools.map(tool => (
                                <li key={tool.key}>
                                    <FooterLink onClick={() => onSelectTool(tool.key)}>{tool.name}</FooterLink>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Column 3: Important Pages */}
                    <div>
                        <h3 className="text-lg font-bold text-white mb-4">{t('footer.pages.title')}</h3>
                        <ul className="space-y-2 text-sm">
                            {importantPages.map(page => (
                                <li key={page.name}>
                                    <PageLink href={page.href}>{page.name}</PageLink>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>

                {/* Bottom Row: Copyright */}
                <div className="mt-8 pt-6 border-t border-slate-700 text-center text-xs text-slate-500">
                    <p>{t('footer.copyright')}</p>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
