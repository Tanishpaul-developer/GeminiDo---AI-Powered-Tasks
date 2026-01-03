import React, { createContext, useContext, useState, useCallback } from 'react';
import { X, CheckCircle2, AlertCircle, Info, Sparkles } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info' | 'ai';

interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastContextType {
  addToast: (message: string, type: ToastType) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = useCallback((message: string, type: ToastType) => {
    const id = Date.now().toString() + Math.random().toString();
    setToasts(prev => [...prev, { id, message, type }]);
    
    // Auto remove after 4 seconds
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = (id: string) => {
      setToasts(prev => prev.filter(t => t.id !== id));
  };

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[100] flex flex-col gap-2 w-full max-w-sm pointer-events-none px-4">
        {toasts.map(toast => (
          <div 
            key={toast.id}
            className={`
                pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-2xl shadow-xl border backdrop-blur-md animate-in slide-in-from-bottom-4 fade-in duration-300
                ${toast.type === 'success' ? 'bg-white/90 border-green-200 text-slate-800 shadow-green-900/5' : ''}
                ${toast.type === 'error' ? 'bg-white/90 border-red-200 text-slate-800 shadow-red-900/5' : ''}
                ${toast.type === 'info' ? 'bg-white/90 border-indigo-200 text-slate-800 shadow-indigo-900/5' : ''}
                ${toast.type === 'ai' ? 'bg-gradient-to-r from-indigo-50/95 to-purple-50/95 border-purple-200 text-slate-800 shadow-purple-900/5' : ''}
            `}
          >
            {toast.type === 'success' && <CheckCircle2 size={20} className="text-green-500 shrink-0" />}
            {toast.type === 'error' && <AlertCircle size={20} className="text-red-500 shrink-0" />}
            {toast.type === 'info' && <Info size={20} className="text-indigo-500 shrink-0" />}
            {toast.type === 'ai' && <Sparkles size={20} className="text-purple-500 shrink-0" />}
            
            <span className="text-sm font-medium flex-1 leading-snug">{toast.message}</span>
            
            <button onClick={() => removeToast(toast.id)} className="text-slate-400 hover:text-slate-600 p-1 rounded-full hover:bg-black/5 transition-colors">
                <X size={16} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within a ToastProvider');
  return context;
};
