import React from 'react';
import { Search, ListFilter } from 'lucide-react';
import { TaskStatus, Priority } from '../types';

interface FilterBarProps {
  status: TaskStatus;
  setStatus: (status: TaskStatus) => void;
  priorityFilter: Priority | 'All';
  setPriorityFilter: (priority: Priority | 'All') => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  taskCount: number;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  status,
  setStatus,
  priorityFilter,
  setPriorityFilter,
  searchQuery,
  setSearchQuery,
  taskCount
}) => {
  return (
    <div className="flex flex-col md:flex-row gap-4 mb-6 sticky top-0 z-40 bg-slate-50/95 backdrop-blur py-2">
      <div className="flex-1 relative">
         <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
         <input 
            type="text" 
            placeholder="Search tasks..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
         />
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0 no-scrollbar">
          <div className="flex bg-white p-1 rounded-xl border border-slate-200 shrink-0">
             {Object.values(TaskStatus).map((s) => (
               <button
                 key={s}
                 onClick={() => setStatus(s)}
                 className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                   status === s 
                   ? 'bg-indigo-100 text-indigo-700 shadow-sm' 
                   : 'text-slate-500 hover:bg-slate-50'
                 }`}
               >
                 {s}
               </button>
             ))}
          </div>

          <div className="h-8 w-px bg-slate-200 mx-1 shrink-0"></div>

          <select
             value={priorityFilter}
             onChange={(e) => setPriorityFilter(e.target.value as Priority | 'All')}
             className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 cursor-pointer shrink-0"
          >
             <option value="All">All Priorities</option>
             {Object.values(Priority).map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          
          <div className="ml-auto md:ml-2 shrink-0">
             <span className="text-xs font-semibold text-slate-400 bg-slate-100 px-2 py-1 rounded-md">
                {taskCount} Tasks
             </span>
          </div>
      </div>
    </div>
  );
};
