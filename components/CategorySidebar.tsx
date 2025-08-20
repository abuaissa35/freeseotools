
import React, { useState } from 'react';
import { Category } from '../types';
import { useTranslation } from 'react-i18next';

interface CategorySidebarProps {
    categories: Category[];
    selectedCategoryKey: string;
    onSelectCategory: (categoryKey: string) => void;
}

const CategorySidebar: React.FC<CategorySidebarProps> = ({ categories, selectedCategoryKey, onSelectCategory }) => {
    const { t } = useTranslation();
    const [isMobileOpen, setIsMobileOpen] = useState(false);
    const selectedCategory = categories.find(c => c.key === selectedCategoryKey);

    return (
        <>
            {/* Mobile Dropdown */}
            <div className="md:hidden mb-4">
                <button
                    onClick={() => setIsMobileOpen(!isMobileOpen)}
                    className="w-full flex items-center justify-between p-4 bg-white border border-slate-200 rounded-lg shadow-sm text-left"
                >
                    <div className="flex items-center gap-3">
                        {selectedCategory && (
                            <>
                                <i className={`${selectedCategory.icon} ${selectedCategory.color.text}`}></i>
                                <span className="font-semibold text-slate-800">{selectedCategory.title}</span>
                            </>
                        )}
                    </div>
                     <i className={`fa-solid fa-chevron-down fa-sm transition-transform ${isMobileOpen ? 'rotate-180' : ''}`}></i>
                </button>
                {isMobileOpen && (
                    <div className="mt-2 bg-white border border-slate-200 rounded-lg shadow-lg animate-fade-in-down" style={{animationDuration: '150ms'}}>
                        {categories.map(category => (
                            <button
                                key={category.key}
                                onClick={() => {
                                    onSelectCategory(category.key);
                                    setIsMobileOpen(false);
                                }}
                                className={`w-full flex items-center gap-3 p-3 text-left transition-colors ${
                                    selectedCategoryKey === category.key
                                        ? 'bg-blue-50 text-blue-600 font-semibold'
                                        : 'text-slate-600 hover:bg-slate-50'
                                }`}
                            >
                                <i className={`${category.icon} w-6 text-center ${category.color.text}`}></i>
                                <span>{category.title}</span>
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* Desktop Sidebar */}
            <nav className="hidden md:block sticky top-24">
                <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-2 px-2">Categories</h3>
                <ul className="space-y-1">
                    {categories.map(category => (
                        <li key={category.key}>
                            <button
                                onClick={() => onSelectCategory(category.key)}
                                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-left transition-colors ${
                                    selectedCategoryKey === category.key
                                        ? 'bg-blue-100 text-blue-700 font-bold'
                                        : 'text-slate-600 hover:bg-slate-100'
                                }`}
                            >
                                <i className={`${category.icon} w-6 text-center ${category.color.text}`}></i>
                                <span className="text-sm">{category.title}</span>
                            </button>
                        </li>
                    ))}
                </ul>
            </nav>
        </>
    );
};

export default CategorySidebar;
