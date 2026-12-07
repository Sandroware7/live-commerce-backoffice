import React from 'react';
import { Loader2 } from 'lucide-react';

export const Spinner: React.FC<{ texto?: string }> = ({ texto = 'Cargando...' }) => (
  <div className="flex flex-col items-center justify-center py-12 text-slate-500 gap-2">
    <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
    <span className="text-sm font-medium">{texto}</span>
  </div>
);