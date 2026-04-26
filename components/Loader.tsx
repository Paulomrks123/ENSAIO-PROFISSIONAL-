import React from 'react';

interface LoaderProps {
  status: string;
}

export const Loader: React.FC<LoaderProps> = ({ status }) => {
  return (
    <div className="fixed inset-0 bg-white/80 dark:bg-black/70 backdrop-blur-sm flex flex-col items-center justify-center z-50 transition-opacity duration-300">
      <div className="w-16 h-16 border-4 border-pink-300 border-t-pink-500 rounded-full animate-spin"></div>
      <p className="mt-6 text-lg font-semibold text-gray-700 dark:text-gray-200">{status}</p>
      <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">Isso pode levar um minuto ou dois.</p>
    </div>
  );
};
