import React from 'react';

interface LogoProps {
  textColor?: string;
}

const Logo: React.FC<LogoProps> = ({ textColor = 'text-slate-900' }) => {
  return (
    <div className="flex items-center gap-2" aria-label="free seo tools Home">
      <svg
        width="32"
        height="32"
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="text-blue-600"
      >
        <rect width="40" height="40" rx="8" fill="currentColor" />
        <path
          d="M13 27L13 13M20 27L20 13M27 27L27 13"
          stroke="white"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="13" cy="19" r="2" fill="white" />
        <circle cx="20" cy="21" r="2" fill="white" />
        <circle cx="27" cy="17" r="2" fill="white" />
      </svg>
      <span className={`font-bold text-xl ${textColor}`}>
        free seo tools
      </span>
    </div>
  );
};

export default Logo;
