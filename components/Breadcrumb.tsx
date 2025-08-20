

import React from 'react';
import { useTranslation } from 'react-i18next';

interface BreadcrumbProps {
    categoryTitle: string;
    toolName: string;
    onBack: () => void;
}

const Breadcrumb: React.FC<BreadcrumbProps> = ({ categoryTitle, toolName, onBack }) => {
    const { t } = useTranslation();

    const Separator = () => (
        <li className="px-2 text-slate-400" aria-hidden="true">
            /
        </li>
    );

    return (
        <nav aria-label="Breadcrumb" className="mb-6 text-sm">
            <ol className="flex items-center" itemScope itemType="https://schema.org/BreadcrumbList">
                <li itemProp="itemListElement" itemScope itemType="https://schema.org/ListItem">
                    <button onClick={() => onBack()} itemProp="item" className="text-slate-500 hover:text-blue-600 hover:underline transition-colors">
                        <span itemProp="name">{t('breadcrumb.home')}</span>
                    </button>
                    <meta itemProp="position" content="1" />
                </li>
                
                <Separator />

                <li itemProp="itemListElement" itemScope itemType="https://schema.org/ListItem">
                     <button onClick={() => onBack()} itemProp="item" className="text-slate-500 hover:text-blue-600 hover:underline transition-colors">
                        <span itemProp="name">{categoryTitle}</span>
                    </button>
                    <meta itemProp="position" content="2" />
                </li>

                <Separator />

                <li itemProp="itemListElement" itemScope itemType="https://schema.org/ListItem">
                     <span itemProp="name" className="font-semibold text-slate-700" aria-current="page">
                        {toolName}
                    </span>
                    <meta itemProp="position" content="3" />
                </li>
            </ol>
        </nav>
    );
};

export default Breadcrumb;