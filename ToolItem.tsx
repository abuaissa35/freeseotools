
import React from 'react';
import type { Tool } from '../types';

interface ToolItemProps {
  tool: Tool;
  onSelectTool: (toolName: string) => void;
}

const ToolItem: React.FC<ToolItemProps> = ({ tool, onSelectTool }) => {
  // Re-enabling all tools as per user's requests to build out the application.
  const isEnabled = true;

  return (
    <button
      onClick={() => isEnabled && onSelectTool(tool.name)}
      disabled={!isEnabled}
      className={`relative flex items-start text-left gap-4 p-4 rounded-lg transition-all duration-200 w-full ${
        isEnabled
          ? 'bg-slate-50 hover:bg-blue-50 hover:shadow-md border border-transparent hover:border-blue-200 cursor-pointer'
          : 'bg-slate-100 cursor-not-allowed opacity-60'
      }`}
      aria-label={isEnabled ? tool.name : `${tool.name} (coming soon)`}
    >
      <div className={`flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-lg ${isEnabled ? 'bg-blue-100 text-blue-600' : 'bg-slate-200 text-slate-500'}`}>
        <i className={`${tool.icon} fa-lg`}></i>
      </div>
      <div className="flex-grow">
        <h4 className={`font-semibold ${isEnabled ? 'text-slate-800' : 'text-slate-600'}`}>{tool.name}</h4>
        <p className={`text-sm ${isEnabled ? 'text-slate-600' : 'text-slate-500'}`}>{tool.description}</p>
      </div>
       {!isEnabled && (
        <span className="absolute top-2 right-2 text-xs font-bold bg-slate-500 text-white px-2 py-0.5 rounded-full">
            SOON
        </span>
      )}
    </button>
  );
};

export default ToolItem;