
import React from 'react';
import { Category } from '../types';
import ToolItem from './ToolItem';

interface MegaMenuProps {
  onSelectTool: (toolName: string) => void;
  categories: Category[];
  title: string;
}

const MegaMenu: React.FC<MegaMenuProps> = ({ onSelectTool, categories, title }) => {
  return (
    <div 
      className="absolute top-full left-0 right-0 mt-0 bg-white rounded-b-2xl shadow-2xl border-b border-x border-slate-200 overflow-hidden animate-fade-in-down"
    >
      <div className="container mx-auto px-4 py-6">
        <h2 className="text-sm font-bold uppercase text-blue-600 tracking-wider mb-4">
            {title}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-1 max-h-[75vh] overflow-y-auto">
          {categories.map(category => (
            <div key={category.title} className="space-y-3 mb-4">
              <h3 className="text-md font-bold text-slate-900 flex items-center gap-3 px-2">
                <span className={`w-8 h-8 rounded-lg flex items-center justify-center ${category.color.bg}`}>
                    <i className={`${category.icon} ${category.color.text}`}></i>
                </span>
                <span>{category.title}</span>
              </h3>
              <ul className="space-y-1">
                {category.subCategories.flatMap(sub => sub.tools).map(tool => (
                  <li key={tool.name}>
                    <ToolItem tool={tool} onSelectTool={onSelectTool} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default MegaMenu;
