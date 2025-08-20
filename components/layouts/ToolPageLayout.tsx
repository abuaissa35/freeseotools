
import React from 'react';
import Breadcrumb from '../Breadcrumb';

interface ToolPageLayoutProps {
    children: React.ReactNode;
    onBack: () => void;
    categoryTitle?: string;
    toolName?: string;
}

const ToolPageLayout: React.FC<ToolPageLayoutProps> = ({ children, onBack, categoryTitle, toolName }) => {
    return (
        <div className="pb-16">
            {categoryTitle && toolName && (
                <Breadcrumb categoryTitle={categoryTitle} toolName={toolName} onBack={onBack} />
            )}
            
            {children}
        </div>
    );
};

export default ToolPageLayout;
