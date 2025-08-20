import React from 'react';
import { useTranslation } from 'react-i18next';

const Header: React.FC = () => {
  const { t } = useTranslation();

  return (
    <header className="text-center space-y-4">
      <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight">
        <span className="bg-gradient-to-r from-cyan-400 to-blue-600 bg-clip-text text-transparent">
          {t('header.title')}
        </span>
      </h1>
      <p className="max-w-3xl mx-auto text-lg text-slate-600">
        {t('header.subtitle')}
      </p>
    </header>
  );
};

export default Header;