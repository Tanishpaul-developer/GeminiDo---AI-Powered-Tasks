import React from 'react';
import { Trash2, CheckSquare, X } from 'lucide-react';

interface BulkActionsProps {
  selectedCount: number;
  onClearSelection: () => void;
  onDeleteSelected: () => void;
  onCompleteSelected: () => void;
}

export const BulkActions: React.FC<BulkActionsProps> = ({
  selectedCount,
  onClearSelection,
  onDeleteSelected,
  onCompleteSelected
}) => {
  if (selectedCount === 0) return null;

  return (
    <div className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-slate-900 text-white px-6 py-3 rounded-full shadow-xl z-40 flex items-center gap-6 animate-in slide-in-from-bottom-4 fade-in duration-300">
      <div className="flex items-center gap-3 pr-4 border-r border-slate-700">
        <span className="font-semibold text-sm">{selectedCount} selected</span>
        <button onClick={onClearSelection} className="text-slate-400 hover:text-white transition-colors">
            <X size={16} />
        </button>
      </div>
      
      <div className="flex items-center gap-2">
         <button 
            onClick={onCompleteSelected}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-slate-800 transition-colors text-sm font-medium text-green-400 hover:text-green-300"
         >
            <CheckSquare size={16} />
            <span>Mark Complete</span>
         </button>
         <button 
            onClick={onDeleteSelected}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-slate-800 transition-colors text-sm font-medium text-red-400 hover:text-red-300"
         >
            <Trash2 size={16} />
            <span>Delete</span>
         </button>
      </div>
    </div>
  );
};
