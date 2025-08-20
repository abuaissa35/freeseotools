
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { getSeoToolsData } from '../constants';
import { SubCategory, Tool, Category } from '../types';
import ToolItem from './ToolItem';

interface RelatedToolsProps {
  currentToolName: string; // Keep this for display, but logic will use key
  onSelectTool: (toolKey: string) => void;
}

const RelatedTools: React.FC<RelatedToolsProps> = ({ currentToolName, onSelectTool }) => {
  const { t } = useTranslation();
  const SEO_TOOLS_DATA = useMemo(() => getSeoToolsData(t), [t]);
  
  const relatedToolsAndSubCategory = useMemo(() => {
    if (!currentToolName) return null;

    let foundCategory: Category | undefined;
    let foundSubCategory: SubCategory | undefined;
    let foundTool: Tool | undefined;

    for (const category of SEO_TOOLS_DATA) {
        for (const sub of category.subCategories) {
            const tool = sub.tools.find(t => t.name === currentToolName);
            if (tool) {
                foundCategory = category;
                foundSubCategory = sub;
                foundTool = tool;
                break;
            }
        }
        if (foundTool) break;
    }

    if (!foundSubCategory || !foundTool) {
      return null;
    }
    
    const related = foundSubCategory.tools.filter(
      tool => tool && tool.key !== foundTool?.key
    );

    if (related.length === 0) {
      return null;
    }

    return {
      subCategoryTitle: foundSubCategory.title,
      relatedTools: related
    };

  }, [currentToolName, SEO_TOOLS_DATA]);

  if (!relatedToolsAndSubCategory) {
    return null;
  }

  const { subCategoryTitle, relatedTools } = relatedToolsAndSubCategory;

  return (
    <div className="mt-20 max-w-5xl mx-auto bg-slate-100 p-8 rounded-2xl border border-slate-200">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-slate-800">
          Related Tools in "{subCategoryTitle}"
        </h2>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {relatedTools.map((tool, index) => (
          tool && tool.name ? (
            <ToolItem 
              key={index}
              tool={tool} 
              onSelectTool={onSelectTool} 
            />
          ) : null
        ))}
      </div>
    </div>
  );
};

export default RelatedTools;
