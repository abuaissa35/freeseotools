import React, { useState, useEffect } from 'react';
import { useApi } from './ApiProvider';
import { useTranslation } from 'react-i18next';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const { apiKey, setApiKey } = useApi();
  const { t } = useTranslation();
  const [localApiKey, setLocalApiKey] = useState(apiKey);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saved'>('idle');
  const [showKey, setShowKey] = useState(false);

  useEffect(() => {
    setLocalApiKey(apiKey);
  }, [apiKey, isOpen]);

  const handleSave = () => {
    setApiKey(localApiKey);
    setSaveStatus('saved');
    setTimeout(() => {
        setSaveStatus('idle');
        onClose();
    }, 1000);
  };

  const handleClear = () => {
    setLocalApiKey('');
    setApiKey('');
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[100] flex items-start justify-center p-4 pt-[10vh] animate-fade-in-down"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
    >
      <div
        className="relative w-full max-w-2xl bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <div className="grid md:grid-cols-3">
            {/* Left Panel */}
            <div className="hidden md:block md:col-span-1 bg-blue-50 p-6 border-r border-slate-200">
                <div className="text-center">
                    <div className="mx-auto bg-blue-100 text-blue-600 w-12 h-12 rounded-full flex items-center justify-center">
                        <i className="fa-solid fa-key fa-lg"></i>
                    </div>
                    <h3 className="text-lg font-bold text-slate-800 mt-4">{t('settings.leftTitle')}</h3>
                    <p className="text-sm text-slate-600 mt-2">
                        {t('settings.leftDescription')}
                    </p>
                </div>
            </div>

            {/* Right Panel */}
            <div className="md:col-span-2 p-6">
                <div className="flex justify-between items-start">
                    <div>
                        <h2 id="settings-title" className="text-xl font-bold text-slate-800">{t('settings.title')}</h2>
                        <p className="text-sm text-slate-500 mt-1">{t('settings.subtitle')}</p>
                    </div>
                     <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100">
                        <i className="fa-solid fa-xmark fa-lg"></i>
                    </button>
                </div>
                
                <div className="mt-6 space-y-4">
                     <div>
                        <label htmlFor="gemini-key" className="block text-sm font-bold text-slate-700 mb-2">
                            {t('settings.geminiKeyLabel')}
                        </label>
                        <div className="relative">
                            <input
                                id="gemini-key"
                                type={showKey ? 'text' : 'password'}
                                value={localApiKey}
                                onChange={(e) => setLocalApiKey(e.target.value)}
                                placeholder={t('settings.geminiKeyPlaceholder')}
                                className="w-full ps-3 pe-20 py-2 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-slate-800 placeholder:text-slate-400"
                            />
                             <div className="absolute inset-y-0 end-0 flex items-center pe-3 gap-2">
                                <button type="button" onClick={() => setShowKey(!showKey)} className="text-xs font-semibold text-slate-500 hover:text-blue-600">
                                    {showKey ? t('settings.hideKey') : t('settings.showKey')}
                                </button>
                                {apiKey && <span className="text-green-500" title={t('settings.keyIsSet')}><i className="fa-solid fa-circle-check"></i></span>}
                            </div>
                        </div>
                        <p className="text-xs text-slate-500 mt-2">
                            {t('settings.keyStorageInfo')}{' '}
                            <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">{t('settings.getKeyLink')} <i className="fa-solid fa-arrow-up-right-from-square fa-xs"></i></a>.
                        </p>
                        {apiKey && (
                            <button onClick={handleClear} className="text-xs text-red-500 hover:underline mt-2 font-semibold">
                                {t('settings.clearKey')}
                            </button>
                        )}
                    </div>
                </div>

                <div className="mt-8 pt-4 border-t border-slate-200 flex justify-end gap-3">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 text-sm font-semibold bg-white border border-slate-300 text-slate-700 rounded-md hover:bg-slate-50"
                    >
                        {t('buttons.cancel')}
                    </button>
                    <button
                        onClick={handleSave}
                        className={`px-4 py-2 text-sm font-semibold text-white rounded-md transition-colors w-24 ${saveStatus === 'saved' ? 'bg-green-500' : 'bg-blue-600 hover:bg-blue-700'}`}
                    >
                        {saveStatus === 'saved' ? (
                             <span className="flex items-center justify-center gap-2">
                                <i className="fa-solid fa-check"></i>
                                {t('buttons.saved')}
                             </span>
                        ) : (
                            t('buttons.save')
                        )}
                    </button>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
