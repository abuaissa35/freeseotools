
import React from 'react';
import { Category, GeneratedTitle } from '../types';
import CategorySidebar from './CategorySidebar';
import ToolDisplay from './ToolDisplay';
import Header from './Header';
import LastResultsPreview from './LastResultsPreview';

interface HomePageProps {
    categories: Category[];
    selectedCategory: Category;
    onSelectCategory: (categoryKey: string) => void;
    onSelectTool: (toolKey: string) => void;
    lastResults: GeneratedTitle[];
    onClearLastResults: () => void;
    onEditLastResults: () => void;
}

const HomePage: React.FC<HomePageProps> = ({
    categories,
    selectedCategory,
    onSelectCategory,
    onSelectTool,
    lastResults,
    onClearLastResults,
    onEditLastResults
}) => {
    return (
        <>
            <Header />
            {lastResults.length > 0 && 
                <LastResultsPreview 
                    results={lastResults} 
                    onClear={onClearLastResults} 
                    onEdit={onEditLastResults}
                />
            }
            <div className="mt-12 flex flex-col md:flex-row gap-8">
                <aside className="md:w-1/4 lg:w-1/5">
                    <CategorySidebar
                        categories={categories}
                        selectedCategoryKey={selectedCategory.key}
                        onSelectCategory={onSelectCategory}
                    />
                </aside>
                <div className="flex-1">
                    <ToolDisplay
                        key={selectedCategory.key} // Add key to force re-render on category change
                        category={selectedCategory}
                        onSelectTool={onSelectTool}
                    />
                </div>
            </div>
        </>
    );
};

export default HomePage;
