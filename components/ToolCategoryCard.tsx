

import React from 'react';
import type { Category } from '../types';
import SubCategorySection from './SubCategorySection';

interface ToolCategoryCardProps {
  category: Category;
  onSelectTool: (toolName: string) => void;
}

const ToolCategoryCard: React.FC<ToolCategoryCardProps> = ({ category, onSelectTool }) => {
  return (
    <section className="bg-white border border-slate-200 rounded-2xl shadow-lg p-6 md:p-8">
      <h2 className="text-3xl font-bold mb-6 flex items-center gap-4">
        <span className={`w-12 h-12 rounded-full flex items-center justify-center ${category.color.bg}`}>
          <i className={`${category.icon} fa-lg ${category.color.text}`}></i>
        </span>
        <span className={category.color.text}>{category.title}</span>
      </h2>
      <div className="space-y-8">
        {category.subCategories.map((subCategory, index) => (
          <SubCategorySection 
            key={index} 
            subCategory={subCategory} 
            onSelectTool={onSelectTool} 
            borderColor={category.color.border}
            textColor={category.color.text}
          />
        ))}
      </div>
    </section>
  );
};

export default ToolCategoryCard;
