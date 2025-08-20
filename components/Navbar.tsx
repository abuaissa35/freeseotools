
import React, { useState, useEffect, useRef } from 'react';
import { getNavbarMenuData, SEO_TOOLS_STRUCTURE } from '../constants';
import Logo from './Logo';
import SearchModal from './SearchModal';
import MegaMenu from './MegaMenu';
import { useTranslation } from 'react-i18next';

interface NavbarProps {
  onNavigatePath: (view: 'home' | 'blog') => void;
  onSelectTool: (toolKey: string) => void;
  onOpenSettings: () => void;
}

const categoryIcons: { [key: string]: string } = {
  'blogSeoTools': 'fa-solid fa-blog',
  'socialMediaSeoTools': 'fa-solid fa-share-nodes',
  'keywordResearchAnalysis': 'fa-solid fa-magnifying-glass-chart',
  'contentPlanningCreation': 'fa-solid fa-lightbulb',
  'contentOptimizationTools': 'fa-solid fa-wrench',
  'contentStrategyTools': 'fa-solid fa-sitemap',
  'specializedContentGenerators': 'fa-solid fa-wand-magic-sparkles',
  'technicalContentTools': 'fa-solid fa-code',
  'creativeAdvancedAiTools': 'fa-solid fa-brain',
};

const LanguageSwitcher: React.FC = () => {
    const { i18n } = useTranslation();
    const [isOpen, setIsOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    const languages = [
        { code: 'en', name: 'English', flag: '🇺🇸' },
        { code: 'es', name: 'Español', flag: '🇪🇸' },
        { code: 'fr', name: 'Français', flag: '🇫🇷' },
        { code: 'ar', name: 'العربية', flag: '🇸🇦' },
    ];

    const currentLanguage = languages.find(lang => lang.code === i18n.language) || languages[0];

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const changeLanguage = (code: string) => {
        i18n.changeLanguage(code);
        setIsOpen(false);
    };

    return (
        <div className="relative" ref={menuRef}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="flex items-center gap-2 text-slate-500 hover:text-blue-600 transition-colors"
                aria-label="Change language"
            >
                <i className="fa-solid fa-globe"></i>
                <span className="hidden lg:inline text-sm font-medium">{currentLanguage.name}</span>
            </button>
            {isOpen && (
                 <div className="absolute end-0 mt-2 w-40 bg-white rounded-md shadow-lg border border-slate-200 z-10 animate-fade-in-down" style={{animationDuration: '100ms'}}>
                    {languages.map(lang => (
                        <button
                            key={lang.code}
                            onClick={() => changeLanguage(lang.code)}
                            className="w-full text-start px-4 py-2 text-sm text-slate-700 hover:bg-slate-100 flex items-center gap-3"
                        >
                            <span className="text-lg">{lang.flag}</span>
                            <span>{lang.name}</span>
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};


const Navbar: React.FC<NavbarProps> = ({ onNavigatePath, onSelectTool, onOpenSettings }) => {
  const { t } = useTranslation();
  const NAVBAR_MENU_DATA = getNavbarMenuData(t);
  
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeMenu, setActiveMenu] = useState<keyof typeof NAVBAR_MENU_DATA | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const megaMenuRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);

  const handleToolSelection = (toolKey: string) => {
    onSelectTool(toolKey);
    setIsMobileMenuOpen(false);
    setActiveMenu(null);
    setIsSearchOpen(false);
  };
  
  const handleMenuToggle = (menu: keyof typeof NAVBAR_MENU_DATA) => {
    setActiveMenu(prev => (prev === menu ? null : menu));
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === 'k') {
        event.preventDefault();
        setIsSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        megaMenuRef.current &&
        !megaMenuRef.current.contains(event.target as Node) &&
        navRef.current &&
        !navRef.current.contains(event.target as Node)
      ) {
        setActiveMenu(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    document.body.style.overflow = isMobileMenuOpen ? 'hidden' : 'unset';
  }, [isMobileMenuOpen]);

  // Mobile menu component
  const MobileMenu = () => {
    const [openMobileDropdown, setOpenMobileDropdown] = useState<string | null>(SEO_TOOLS_STRUCTURE[0].key);

    return (
      <div className="fixed inset-0 bg-white z-40 md:hidden animate-fade-in-down" style={{animationDuration: '200ms'}}>
        <div className="pt-16 h-full overflow-y-auto">
          <div className="p-4 space-y-2">
             <button onClick={() => { setIsSearchOpen(true); setIsMobileMenuOpen(false); }} className="flex items-center justify-between w-full px-4 py-3 text-left bg-slate-100 rounded-lg text-slate-600">
                <span>{t('search.placeholder')}</span>
                <span className="text-xs font-mono p-1 bg-slate-200 rounded">Ctrl+K</span>
            </button>
          </div>
          <nav className="px-2 pb-8">
            {SEO_TOOLS_STRUCTURE.map(category => (
              <div key={category.key} className="border-b border-slate-200">
                <button onClick={() => setOpenMobileDropdown(openMobileDropdown === category.key ? null : category.key)} className="w-full flex justify-between items-center font-bold text-slate-800 p-2 text-lg">
                  <span className="flex items-center gap-3">
                    <i className={`${categoryIcons[category.key]} w-6 text-center text-blue-600`}></i> 
                    <span>{t(`categories.${category.key}.title`)}</span>
                  </span>
                  <i className={`fa-solid fa-chevron-down fa-sm transition-transform ${openMobileDropdown === category.key ? 'rotate-180' : ''}`}></i>
                </button>
                {openMobileDropdown === category.key && (
                  <div className="pb-2 ltr:pl-2 rtl:pr-2">
                    {category.subCategories.map(sub => (
                       <div key={sub.key} className="py-2">
                          <h4 className="font-semibold text-blue-600 mb-2 ltr:pl-2 rtl:pr-2">{t(`categories.${category.key}.subcategories.${sub.key}.title`)}</h4>
                           <ul className="space-y-1">
                            {sub.tools.map(tool => (
                              <li key={tool.key}>
                                <button
                                  onClick={() => handleToolSelection(tool.key)}
                                  className="flex items-start text-left gap-4 p-4 rounded-lg w-full bg-slate-50 hover:bg-blue-50"
                                >
                                  <div className="flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-lg bg-blue-100 text-blue-600">
                                    <i className={`${tool.icon} fa-lg`}></i>
                                  </div>
                                  <div className="flex-grow">
                                    <h4 className="font-semibold text-slate-800">{t(`categories.${category.key}.subcategories.${sub.key}.tools.${tool.key}.name`)}</h4>
                                    <p className="text-sm text-slate-600">{t(`categories.${category.key}.subcategories.${sub.key}.tools.${tool.key}.description`)}</p>
                                  </div>
                                </button>
                              </li>
                            ))}
                          </ul>
                       </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
            <button onClick={() => { onNavigatePath('blog'); setIsMobileMenuOpen(false); }} className="flex items-center gap-3 font-bold text-slate-800 p-2 text-lg border-b border-slate-200 w-full">
              <i className="fa-solid fa-rocket w-6 text-center text-blue-600"></i>
              <span>{t('nav.quickstart')}</span>
            </button>
            <button onClick={() => { onOpenSettings(); setIsMobileMenuOpen(false); }} className="flex items-center gap-3 font-bold text-slate-800 p-2 text-lg border-b border-slate-200 w-full">
              <i className="fa-solid fa-gear w-6 text-center text-blue-600"></i>
              <span>{t('settings.title')}</span>
            </button>
          </nav>
        </div>
      </div>
    );
  }

  const NavButton: React.FC<{ menuKey: keyof typeof NAVBAR_MENU_DATA; children: React.ReactNode; }> = ({ menuKey, children }) => (
    <button onClick={() => handleMenuToggle(menuKey as any)} className={`font-medium transition-colors flex items-center gap-2 ${activeMenu === menuKey ? 'text-blue-600' : 'text-slate-600 hover:text-blue-600'}`}>
        {children}
    </button>
  );

  return (
    <>
      <nav ref={navRef} className="fixed top-0 left-0 right-0 bg-white/80 backdrop-blur-sm border-b border-slate-200 z-50">
        <div className="container mx-auto px-4">
            {/* Mobile View */}
            <div className="flex items-center justify-between h-16 md:hidden">
                <button onClick={() => onNavigatePath('home')}>
                    <Logo />
                </button>
                <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="md:hidden text-slate-600 z-50">
                    <i className={`fa-solid ${isMobileMenuOpen ? 'fa-xmark' : 'fa-bars'} fa-lg`}></i>
                </button>
            </div>

            {/* Desktop View */}
            <div className="hidden md:flex items-center justify-between h-16">
                <div className="flex items-center gap-8">
                    <button onClick={() => onNavigatePath('home')}>
                        <Logo />
                    </button>
                    <div className="flex items-center gap-4 text-sm">
                        <NavButton menuKey="content">
                            <i className="fa-solid fa-file-lines fa-fw"></i>
                            <span>{NAVBAR_MENU_DATA.content.title}</span>
                        </NavButton>
                        <NavButton menuKey="keywords">
                            <i className="fa-solid fa-key fa-fw"></i>
                            <span>{NAVBAR_MENU_DATA.keywords.title}</span>
                        </NavButton>
                        <NavButton menuKey="advanced">
                            <i className="fa-solid fa-cogs fa-fw"></i>
                            <span>{NAVBAR_MENU_DATA.advanced.title}</span>
                        </NavButton>
                        <button onClick={() => onNavigatePath('blog')} className="font-medium text-slate-600 hover:text-blue-600 transition-colors flex items-center gap-2">
                            <i className="fa-solid fa-rocket fa-fw"></i>
                            <span>{t('nav.quickstart')}</span>
                        </button>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => setIsSearchOpen(true)}
                        className="flex items-center justify-between w-60 text-sm text-slate-500 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg px-3 py-1.5 transition-colors"
                    >
                        <span className="flex items-center gap-2">
                            <i className="fa-solid fa-magnifying-glass"></i>
                            {t('search.placeholder')}
                        </span>
                        <span className="text-xs font-mono p-1 bg-white border border-slate-300 rounded">Ctrl+K</span>
                    </button>
                    <LanguageSwitcher />
                    <button onClick={onOpenSettings} className="text-slate-500 hover:text-blue-600 transition-colors" aria-label={t('settings.title')}>
                        <i className="fa-solid fa-gear fa-lg"></i>
                    </button>
                </div>
            </div>
        </div>
        <div ref={megaMenuRef}>
          {activeMenu && (
             <MegaMenu 
                key={activeMenu}
                title={NAVBAR_MENU_DATA[activeMenu].title}
                categories={NAVBAR_MENU_DATA[activeMenu].categories}
                onSelectTool={handleToolSelection} 
            />
          )}
        </div>
      </nav>
      {isMobileMenuOpen && <MobileMenu />}
      <SearchModal 
        isOpen={isSearchOpen} 
        onClose={() => setIsSearchOpen(false)} 
        onSelectTool={handleToolSelection} 
      />
    </>
  );
};

export default Navbar;
