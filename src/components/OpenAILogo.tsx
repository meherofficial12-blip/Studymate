import React from 'react';

export const OpenAILogo: React.FC<{ className?: string }> = ({
  className = 'w-6 h-6',
}) => {
  const hasRadius = /\brounded(-|\b)/.test(className);
  return (
    <img
      src="/logo-mark.png"
      alt="Sovix AI"
      draggable={false}
      className={`${className} ${
        hasRadius ? '' : 'rounded-xl'
      } bg-black object-cover select-none shrink-0`}
    />
  );
};
