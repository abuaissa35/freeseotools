
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { getSeoToolsData } from '../constants';
import { Tool } from '../types';
import { useTranslation } from 'react-i18next';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTool: (toolKey: string) => void;
}

const SearchModal: React.FC<SearchModalProps> = ({ isOpen, onClose, onSelectTool }) => {
  const { t } = useTranslation();
  const [searchTerm, setSearchTerm] = useState('');
  const modalRef = useRef<HTMLDivElement>(null);
  
  const allTools = useMemo(() => {
    const seoToolsData = getSeoToolsData(t);
    return seoToolsData.flatMap(category => 
      category.subCategories.flatMap(sub => sub.tools)
    );
  }, [t]);

  const filteredTools = useMemo(() => {
    if (!searchTerm) return [];
    const lowercasedTerm = searchTerm.toLowerCase();
    return allTools.filter(
      tool =>
        tool.name.toLowerCase().includes(lowercasedTerm) ||
        tool.description.toLowerCase().includes(lowercasedTerm)
    );
  }, [searchTerm, allTools]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);
  
  useEffect(() => {
    if (isOpen) {
      setSearchTerm('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[100] flex items-start justify-center p-4 pt-[15vh]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        ref={modalRef}
        className="relative w-full max-w-2xl bg-white rounded-xl shadow-2xl border border-slate-200"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center gap-4 p-4 border-b border-slate-200">
          <i className="fa-solid fa-magnifying-glass text-slate-400"></i>
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder={t('search.placeholder')}
            className="w-full bg-transparent focus:outline-none text-slate-900"
            autoFocus
          />
        </div>
        <div className="max-h-[50vh] overflow-y-auto">
          {searchTerm && filteredTools.length === 0 && (
            <div className="p-10 text-center text-slate-500">
              {t('search.noResults', { searchTerm })}
            </div>
          )}
          <ul>
            {filteredTools.map(tool => (
              <li key={tool.key}>
                <button
                  onClick={() => onSelectTool(tool.key)}
                  className="w-full text-left p-4 hover:bg-slate-100 transition-colors flex items-center gap-4"
                >
                  <div className="flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-lg bg-blue-100 text-blue-600">
                    <i className={tool.icon}></i>
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-800">{tool.name}</h3>
                    <p className="text-sm text-slate-600">{tool.description}</p>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default SearchModal;
