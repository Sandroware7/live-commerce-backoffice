import React from 'react';

type BadgeColor = 'gray' | 'amber' | 'blue' | 'emerald' | 'rose' | 'indigo';

interface BadgeProps {
  children: React.ReactNode;
  color?: BadgeColor;
}

const colorClasses: Record<BadgeColor, string> = {
  gray: 'bg-slate-100 text-slate-700 border-slate-200',
  amber: 'bg-amber-100 text-amber-800 border-amber-200',
  blue: 'bg-sky-100 text-sky-800 border-sky-200',
  emerald: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  rose: 'bg-rose-100 text-rose-800 border-rose-200',
  indigo: 'bg-indigo-100 text-indigo-800 border-indigo-200',
};

export const Badge: React.FC<BadgeProps> = ({ children, color = 'gray' }) => {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${colorClasses[color]}`}
    >
      {children}
    </span>
  );
};