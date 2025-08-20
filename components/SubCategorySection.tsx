
import React from 'react';
import type { SubCategory } from '../types';
import ToolItem from './ToolItem';

interface SubCategorySectionProps {
  subCategory: SubCategory;
  onSelectTool: (toolName: string) => void;
  borderColor: string;
  textColor: string;
}

const SubCategorySection: React.FC<SubCategorySectionProps> = ({ subCategory, onSelectTool, borderColor, textColor }) => {
  if (!subCategory || !subCategory.tools) {
    return null;
  }
  
  return (
    <div className={`border-l-4 ${borderColor} pl-6`}>
      <h3 className={`text-xl font-semibold mb-4 ${textColor}`}>{subCategory.title}</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {subCategory.tools.map((tool, index) => (
          tool && tool.name ? <ToolItem key={index} tool={tool} onSelectTool={onSelectTool} /> : null
        ))}
      </div>
    </div>
  );
};

export default SubCategorySection;