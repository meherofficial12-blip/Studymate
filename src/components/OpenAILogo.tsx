import React from 'react';

export const OpenAILogo: React.FC<{ className?: string }> = ({
  className = 'w-6 h-6',
}) => {
  const hasRadius = /\brounded(-|\b)/.test(className);
  return (
    <img
      src="/logo-mark.png"
      alt="StudyMate Icon"
      draggable={false}
      className={`${className} ${
        hasRadius ? '' : 'rounded-xl'
      } bg-white object-contain select-none shrink-0 shadow-xs`}
    />
  );
};
