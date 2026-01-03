import React, { useState } from 'react';
import { Plus, Sparkles, Loader2, Calendar, Flag } from 'lucide-react';
import { Priority } from '../types';
import { enhanceTaskDetails } from '../services/geminiService';
import { useToast } from '../context/ToastContext';

interface TaskInputProps {
  addTask: (title: string, priority: Priority, description: string, dueDate: string) => void;
}

export const TaskInput: React.FC<TaskInputProps> = ({ addTask }) => {
  const { addToast } = useToast();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState<Priority>(Priority.MEDIUM);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isEnhancing, setIsEnhancing] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addTask(title, priority, description, dueDate);
    addToast("Task added to your list", "success");
    resetForm();
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setDueDate('');
    setPriority(Priority.MEDIUM);
    setIsExpanded(false);
  };

  const handleEnhance = async () => {
    if (!title.trim()) return;
    setIsEnhancing(true);
    try {
        const suggestion = await enhanceTaskDetails(title);
        if (suggestion) {
        setDescription(suggestion.description);
        const p = Object.values(Priority).find(val => val.toLowerCase() === suggestion.priority.toLowerCase());
        if (p) setPriority(p);
        if (suggestion.dueDate) {
            setDueDate(suggestion.dueDate);
        }
        setIsExpanded(true);
        addToast("Task details auto-filled by AI", "ai");
        }
    } catch (err) {
        addToast("Failed to fetch AI suggestions", "error");
    }
    setIsEnhancing(false);
  };

  return (
    <form 
        onSubmit={handleSubmit} 
        className={`bg-white rounded-2xl shadow-sm border border-slate-200/60 p-1 mb-8 transition-all duration-300 
            ${isExpanded ? 'ring-4 ring-indigo-500/5 shadow-xl' : 'hover:shadow-md hover:border-slate-300'}
        `}
    >
      <div className="flex gap-4 items-center p-3">
        <div className={`p-2.5 rounded-xl transition-colors duration-300 ${isExpanded ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
           <Plus size={22} />
        </div>
        <input 
          type="text"
          placeholder="Add a new task..."
          className="flex-1 text-lg bg-transparent outline-none placeholder:text-slate-400 text-slate-800 font-medium"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onFocus={() => setIsExpanded(true)}
        />
        {title.trim().length > 3 && (
            <button
                type="button"
                onClick={handleEnhance}
                disabled={isEnhancing}
                className="group relative flex items-center justify-center p-2 rounded-xl transition-all hover:bg-purple-50"
                title="AI Auto-Fill Details"
            >
                {isEnhancing ? (
                    <Loader2 size={20} className="text-purple-600 animate-spin" />
                ) : (
                    <>
                        <Sparkles size={20} className="text-purple-400 group-hover:text-purple-600 transition-colors" />
                        <span className="absolute -top-8 right-0 bg-slate-800 text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                            Auto-Fill
                        </span>
                    </>
                )}
            </button>
        )}
      </div>

      {isExpanded && (
        <div className="px-4 pb-4 pt-2 border-t border-slate-100/80 grid gap-4 animate-in slide-in-from-top-2 fade-in duration-200">
           <textarea
             placeholder="Description or notes (optional)"
             className="w-full text-sm text-slate-600 bg-slate-50/50 p-3 rounded-xl resize-none outline-none border border-slate-200 focus:border-indigo-300 focus:bg-white focus:ring-2 focus:ring-indigo-500/10 transition-all placeholder:text-slate-400"
             rows={2}
             value={description}
             onChange={(e) => setDescription(e.target.value)}
           />
           
           <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex gap-3">
                <div className="flex items-center gap-2 bg-slate-50 px-3 py-2 rounded-xl border border-slate-200 hover:border-slate-300 transition-colors">
                    <Flag size={14} className="text-slate-400" />
                    <select 
                        value={priority}
                        onChange={(e) => setPriority(e.target.value as Priority)}
                        className="bg-transparent text-sm font-semibold text-slate-600 outline-none cursor-pointer appearance-none pr-4"
                    >
                        {Object.values(Priority).map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                </div>

                <div className="flex items-center gap-2 bg-slate-50 px-3 py-2 rounded-xl border border-slate-200 hover:border-slate-300 transition-colors">
                    <Calendar size={14} className="text-slate-400" />
                    <input 
                        type="date"
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                        className="bg-transparent text-sm font-semibold text-slate-600 outline-none cursor-pointer"
                    />
                </div>
              </div>

              <div className="flex gap-3">
                  <button 
                    type="button" 
                    onClick={() => setIsExpanded(false)}
                    className="px-4 py-2 text-sm font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-700 rounded-xl transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="px-6 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-lg shadow-indigo-500/30 transition-all hover:scale-105 active:scale-95"
                  >
                    Add Task
                  </button>
              </div>
           </div>
        </div>
      )}
    </form>
  );
};
