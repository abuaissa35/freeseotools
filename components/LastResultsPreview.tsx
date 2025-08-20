
import React from 'react';
import { GeneratedTitle } from '../types';
import { useTranslation } from 'react-i18next';

interface LastResultsPreviewProps {
    results: GeneratedTitle[];
    onClear: () => void;
    onEdit: () => void;
}

const getScoreColorClass = (score: number) => {
    if (score < 50) return 'text-red-600';
    if (score < 80) return 'text-yellow-600';
    return 'text-green-600';
};


const LastResultsPreview: React.FC<LastResultsPreviewProps> = ({ results, onClear, onEdit }) => {
    const { t } = useTranslation();
    return (
        <div className="mt-12 bg-blue-50 border-2 border-blue-200 rounded-xl p-6 shadow-md">
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold text-slate-800">{t('lastResults.title')}</h2>
                <div className="flex gap-2">
                    <button 
                        onClick={onEdit}
                        className="bg-blue-600 text-white font-semibold py-2 px-4 rounded-md hover:bg-blue-700 transition-colors text-sm flex items-center gap-2"
                    >
                         <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                            <path d="M17.414 2.586a2 2 0 00-2.828 0L7 10.172V13h2.828l7.586-7.586a2 2 0 000-2.828z" />
                            <path fillRule="evenodd" d="M2 6a2 2 0 012-2h4a1 1 0 010 2H4v10h10v-4a1 1 0 112 0v4a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" clipRule="evenodd" />
                        </svg>
                        {t('lastResults.editAndGenerate')}
                    </button>
                    <button 
                        onClick={onClear} 
                        className="bg-slate-200 text-slate-700 font-semibold py-2 px-4 rounded-md hover:bg-slate-300 transition-colors text-sm"
                    >
                        {t('lastResults.clear')}
                    </button>
                </div>
            </div>
            <div className="max-h-60 overflow-y-auto pr-2 space-y-2">
                {results.map((result, index) => (
                    <div key={index} className="bg-white p-3 rounded-md border border-slate-200 text-sm flex justify-between items-center">
                        <p className="font-medium text-slate-800 flex-grow pr-4">{result.title}</p>
                        <div className="flex items-center gap-2 flex-shrink-0">
                            <span className="text-xs text-slate-500">{t('lastResults.score')}:</span>
                            <span className={`font-bold text-lg ${getScoreColorClass(result.seoScore)}`}>{result.seoScore}</span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default LastResultsPreview;