import React, { useState, useEffect, useRef } from 'react';
import { X, Loader2, Command, CornerDownLeft, Sparkles } from 'lucide-react';
import { Priority } from '../types';
import { parseNaturalLanguageTask } from '../services/geminiService';
import { useToast } from '../context/ToastContext';

interface QuickAddModalProps {
    isOpen: boolean;
    onClose: () => void;
    addTask: (title: string, priority: Priority, description: string, dueDate: string) => void;
}

export const QuickAddModal: React.FC<QuickAddModalProps> = ({ isOpen, onClose, addTask }) => {
    const { addToast } = useToast();
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (isOpen) {
            const timer = setTimeout(() => inputRef.current?.focus(), 50);
            return () => clearTimeout(timer);
        }
    }, [isOpen]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim()) return;
        
        setIsLoading(true);
        try {
            const result = await parseNaturalLanguageTask(input);
            
            if (result && result.title) {
                let priority = Priority.MEDIUM;
                const p = Object.values(Priority).find(v => v.toLowerCase() === result.priority?.toLowerCase());
                if (p) priority = p;

                addTask(result.title, priority, result.description || '', result.dueDate || '');
                addToast("Task created via AI", "ai");
            } else {
                addTask(input, Priority.MEDIUM, '', '');
                addToast("AI parsing failed. Added as simple task.", "info");
            }
            setInput('');
            onClose();
        } catch (error) {
             addTask(input, Priority.MEDIUM, '', '');
             addToast("Task added (AI offline)", "info");
             setInput('');
             onClose();
        }
        setIsLoading(false);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[60] flex items-start justify-center pt-[15vh] bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200" onClick={onClose}>
            <div 
                className="w-full max-w-2xl bg-white/95 backdrop-blur-xl rounded-2xl shadow-2xl overflow-hidden border border-white/20 animate-in zoom-in-95 slide-in-from-top-4 duration-200 ring-1 ring-black/5"
                onClick={e => e.stopPropagation()}
            >
                <form onSubmit={handleSubmit} className="relative group p-1">
                    <div className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors">
                        {isLoading ? <Loader2 className="animate-spin text-indigo-500" size={24} /> : <Command size={24} />}
                    </div>
                    <input
                        ref={inputRef}
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Describe your task..."
                        className="w-full pl-16 pr-32 py-6 text-xl bg-transparent outline-none placeholder:text-slate-300 text-slate-800 font-medium"
                        autoFocus
                        disabled={isLoading}
                    />
                    <div className="absolute right-6 top-1/2 -translate-y-1/2 flex items-center gap-4">
                        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-indigo-50 rounded-lg text-xs font-semibold text-indigo-600 border border-indigo-100">
                             <Sparkles size={12} />
                             <span>AI Process</span>
                             <CornerDownLeft size={12} className="opacity-50 ml-1" />
                        </div>
                        <button type="button" onClick={onClose} className="p-2 text-slate-300 hover:text-slate-500 hover:bg-slate-100 rounded-full transition-colors">
                            <X size={20} />
                        </button>
                    </div>
                </form>
                
                {/* Hints / Footer */}
                <div className="px-6 py-3 bg-slate-50/50 border-t border-slate-100 text-[10px] text-slate-400 flex gap-4 font-medium uppercase tracking-wide">
                    <span>Try: "Call mom tomorrow at 5pm !high"</span>
                    <span>•</span>
                    <span>"Review Q3 report #work next friday"</span>
                </div>
            </div>
        </div>
    );
};
