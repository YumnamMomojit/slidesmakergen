
import React from 'react';

export const Loader: React.FC = () => {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-10">
      <div className="w-12 h-12 border-4 border-slate-600 border-t-sky-500 rounded-full animate-spin"></div>
      <p className="text-slate-400">AI is thinking...</p>
    </div>
  );
};
