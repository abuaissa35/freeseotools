import React from 'react';

const SimpleMarkdownRenderer: React.FC<{ content: string }> = ({ content }) => {
    const renderContent = () => {
        const processLine = (line: string) => {
            // Links [text](url) -> <a ...>text</a>
            line = line.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" class="text-blue-600 hover:underline">$1</a>');
            // Bold **text** -> <strong>text</strong>
            line = line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
            return { __html: line };
        };

        const blocks = content.split('\n\n'); // Split by double newline for paragraphs/blocks

        const elements: JSX.Element[] = [];

        for (let i = 0; i < blocks.length; i++) {
            const block = blocks[i];
            if (block.startsWith('### ')) {
                elements.push(<h3 key={i} className="text-xl font-bold mt-4 mb-2" dangerouslySetInnerHTML={processLine(block.substring(4))} />);
            } else if (block.startsWith('## ')) {
                elements.push(<h2 key={i} className="text-2xl font-bold mt-6 mb-3 border-b pb-2" dangerouslySetInnerHTML={processLine(block.substring(3))} />);
            } else if (block.startsWith('* ')) {
                const listItems = block.split('\n').map((item, index) => (
                    <li key={index} dangerouslySetInnerHTML={processLine(item.replace(/^\*\s*/, ''))} />
                ));
                elements.push(<ul key={i} className="list-disc list-inside space-y-2 my-4 pl-4">{listItems}</ul>);
            } else if (block.match(/^\d+\.\s/)) {
                const listItems = block.split('\n').map((item, index) => (
                    <li key={index} dangerouslySetInnerHTML={processLine(item.replace(/^\d+\.\s*/, ''))} />
                ));
                elements.push(<ol key={i} className="list-decimal list-inside space-y-2 my-4 pl-4">{listItems}</ol>);
            } else if (block.trim() !== '') {
                elements.push(<p key={i} className="my-4" dangerouslySetInnerHTML={processLine(block)} />);
            }
        }

        return elements;
    };

    return <div>{renderContent()}</div>;
};

export default SimpleMarkdownRenderer;
