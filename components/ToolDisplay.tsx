
import React from 'react';
import { Category } from '../types';
import ToolItem from './ToolItem';

interface ToolDisplayProps {
    category: Category;
    onSelectTool: (toolKey: string) => void;
}

const ToolDisplay: React.FC<ToolDisplayProps> = ({ category, onSelectTool }) => {
    return (
        <section className="animate-fade-in-down" style={{animationDuration: '200ms'}}>
            <h2 className="text-3xl font-bold mb-6 flex items-center gap-4">
                <span className={`w-12 h-12 rounded-full flex items-center justify-center ${category.color.bg}`}>
                    <i className={`${category.icon} fa-lg ${category.color.text}`}></i>
                </span>
                <span className={category.color.text}>{category.title}</span>
            </h2>
            <div className="space-y-8">
                {category.subCategories.map((subCategory) => (
                    <div key={subCategory.title} className={`border-l-4 ${category.color.border} pl-6`}>
                        <h3 className={`text-xl font-semibold mb-4 ${category.color.text}`}>{subCategory.title}</h3>
                        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                            {subCategory.tools.map((tool) => (
                                <ToolItem key={tool.key} tool={tool} onSelectTool={onSelectTool} />
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </section>
    );
};

export default ToolDisplay;
