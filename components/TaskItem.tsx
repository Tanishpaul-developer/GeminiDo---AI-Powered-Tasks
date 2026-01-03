import React, { useState, useRef, useEffect, memo } from 'react';
import { Draggable } from '@hello-pangea/dnd';
import { Check, Trash2, Calendar, GripVertical, Edit2, Sparkles, Save, XCircle, Wand2, ListPlus, Copy } from 'lucide-react';
import { Task, Priority } from '../types';
import { breakdownTask, enhanceDescription } from '../services/geminiService';
import { useToast } from '../context/ToastContext';

interface TaskItemProps {
  task: Task;
  index: number;
  toggleComplete: (id: string) => void;
  deleteTask: (id: string) => void;
  updateTask: (task: Task) => void;
  addTask: (title: string, priority: Priority, description: string, dueDate: string) => void;
  toggleSelection: (id: string) => void;
  isSelected: boolean;
  isDragDisabled: boolean;
}

const priorityColors = {
  [Priority.HIGH]: 'bg-red-50 text-red-600 border-red-100 ring-red-500/10',
  [Priority.MEDIUM]: 'bg-amber-50 text-amber-600 border-amber-100 ring-amber-500/10',
  [Priority.LOW]: 'bg-emerald-50 text-emerald-600 border-emerald-100 ring-emerald-500/10',
};

// Using memo for performance optimization to prevent re-renders of all list items when one changes
export const TaskItem: React.FC<TaskItemProps> = memo(({ 
  task, 
  index, 
  toggleComplete, 
  deleteTask, 
  updateTask,
  addTask,
  toggleSelection,
  isSelected,
  isDragDisabled
}) => {
  const { addToast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [editedTitle, setEditedTitle] = useState(task.title);
  const [editedDesc, setEditedDesc] = useState(task.description);
  const [editedDate, setEditedDate] = useState(task.dueDate);
  const [editedPriority, setEditedPriority] = useState(task.priority);
  const [isDirty, setIsDirty] = useState(false);
  
  const [isExpanded, setIsExpanded] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiEnhanceLoading, setAiEnhanceLoading] = useState(false);
  
  const [generatedSteps, setGeneratedSteps] = useState<{ id: string, text: string, checked: boolean }[]>([]);
  const editRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isEditing) {
        setIsDirty(false);
    }
  }, [isEditing]);

  const handleChange = <T,>(setter: React.Dispatch<React.SetStateAction<T>>, value: T) => {
      setter(value);
      setIsDirty(true);
  };

  const handleSave = () => {
    if (!editedTitle.trim()) {
        addToast("Task title cannot be empty", "error");
        return;
    }
    updateTask({
      ...task,
      title: editedTitle,
      description: editedDesc,
      dueDate: editedDate,
      priority: editedPriority,
    });
    setIsEditing(false);
    setIsDirty(false);
    addToast("Task updated successfully", "success");
  };

  const handleCancel = () => {
    setEditedTitle(task.title);
    setEditedDesc(task.description);
    setEditedDate(task.dueDate);
    setEditedPriority(task.priority);
    setIsEditing(false);
    setIsDirty(false);
    setGeneratedSteps([]);
  };

  const handleAiBreakdown = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setAiLoading(true);
    setGeneratedSteps([]);
    
    const currentBaseDesc = isEditing ? editedDesc : task.description;
    
    try {
        const steps = await breakdownTask(task.title, currentBaseDesc);
        
        if (steps && steps.length > 0) {
            setGeneratedSteps(steps.map((s, i) => ({ id: i.toString(), text: s, checked: false })));
            setIsExpanded(true);
            addToast("AI generated breakdown steps", "ai");
        } else {
            addToast("AI could not generate steps", "info");
        }
    } catch (error) {
        addToast("Failed to connect to AI service", "error");
    }
    
    setAiLoading(false);
  };

  const handleAiEnhance = async (e: React.MouseEvent) => {
      e.stopPropagation();
      if (!editedDesc) {
          addToast("Please add a description first", "info");
          return;
      }
      
      setAiEnhanceLoading(true);
      try {
          const enhanced = await enhanceDescription(editedTitle, editedDesc);
          setEditedDesc(enhanced);
          setIsDirty(true);
          addToast("Description enhanced by AI", "ai");
      } catch (error) {
          addToast("AI enhancement failed", "error");
      }
      setAiEnhanceLoading(false);
  };
  
  const toggleStepCheck = (idx: number) => {
      setGeneratedSteps(prev => prev.map((s, i) => i === idx ? { ...s, checked: !s.checked } : s));
  };

  const saveStepsToDescription = () => {
      const selectedSteps = generatedSteps.filter(s => s.checked);
      if (selectedSteps.length === 0) return;
      
      const checklist = selectedSteps.map(s => `- [ ] ${s.text}`).join('\n');
      const newDesc = (editedDesc ? editedDesc.trim() + "\n\n" : "") + "Checklist:\n" + checklist;
      
      setEditedDesc(newDesc);
      setIsDirty(true);
      
      if (!isEditing) {
          updateTask({ ...task, description: newDesc });
          addToast("Steps added to description", "success");
      }
      setGeneratedSteps([]);
  };

  const createStepsAsTasks = () => {
      const selectedSteps = generatedSteps.filter(s => s.checked);
      if (selectedSteps.length === 0) return;

      selectedSteps.forEach(step => {
          addTask(
              step.text, 
              task.priority, 
              `Sub-task of "${task.title}"`, 
              task.dueDate
          );
      });
      
      setGeneratedSteps(prev => prev.filter(s => !s.checked));
      addToast(`${selectedSteps.length} sub-tasks created`, "success");
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (editRef.current && !editRef.current.contains(event.target as Node) && isEditing) {
        if (isDirty) {
            if (window.confirm("Discard unsaved changes?")) {
                handleCancel();
            }
        } else {
            handleCancel();
        }
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isEditing, isDirty]);

  return (
    <Draggable draggableId={task.id} index={index} isDragDisabled={isDragDisabled}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          className={`group relative flex flex-col gap-2 p-5 bg-white rounded-2xl border transition-all duration-200 mb-3
            ${snapshot.isDragging 
                ? 'shadow-2xl shadow-indigo-500/20 rotate-1 ring-2 ring-indigo-500 z-50 scale-105' 
                : 'hover:shadow-xl hover:shadow-slate-200/50 border-slate-100 hover:border-slate-200 shadow-sm'
            }
            ${task.completed ? 'opacity-60 bg-slate-50/50' : ''}
          `}
        >
          {/* Header Row */}
          <div className="flex items-start gap-4">
            <div {...provided.dragHandleProps} className={`mt-1.5 p-1 rounded-md text-slate-300 hover:text-indigo-500 hover:bg-indigo-50 transition-colors cursor-grab active:cursor-grabbing ${isDragDisabled ? 'opacity-30 cursor-not-allowed' : ''}`}>
               <GripVertical size={18} />
            </div>

            <div className="pt-1.5">
              <input 
                type="checkbox" 
                checked={isSelected}
                onChange={() => toggleSelection(task.id)}
                className="w-5 h-5 rounded-md border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
              />
            </div>

            <div className="flex-1 min-w-0">
               {isEditing ? (
                 <div ref={editRef} className="flex flex-col gap-4 animate-in fade-in duration-200">
                    <input 
                      className="text-lg font-semibold w-full bg-transparent border-b-2 border-indigo-100 focus:border-indigo-500 focus:outline-none pb-2 transition-colors"
                      value={editedTitle}
                      onChange={(e) => handleChange(setEditedTitle, e.target.value)}
                      autoFocus
                      placeholder="Task Title"
                    />
                    <div className="flex gap-3">
                        <select 
                            value={editedPriority}
                            onChange={(e) => handleChange(setEditedPriority, e.target.value as Priority)}
                            className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 focus:ring-2 focus:ring-indigo-500/20 outline-none"
                        >
                            {Object.values(Priority).map(p => <option key={p} value={p}>{p}</option>)}
                        </select>
                        <input 
                            type="date"
                            value={editedDate}
                            onChange={(e) => handleChange(setEditedDate, e.target.value)}
                            className="text-xs px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 focus:ring-2 focus:ring-indigo-500/20 outline-none"
                        />
                    </div>
                    <textarea
                      className="w-full text-sm text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-200 resize-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
                      rows={4}
                      value={editedDesc}
                      onChange={(e) => handleChange(setEditedDesc, e.target.value)}
                      placeholder="Add details, notes, or subtasks..."
                    />
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                        <div className="flex gap-2">
                            <button 
                                onClick={handleAiBreakdown} 
                                className="flex items-center gap-1.5 text-xs font-medium text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-lg transition-colors" 
                                disabled={aiLoading}
                            >
                                <Sparkles size={14} className={aiLoading ? "animate-spin" : ""} />
                                {aiLoading ? 'Thinking...' : 'AI Breakdown'}
                            </button>
                            <button 
                                onClick={handleAiEnhance} 
                                className="flex items-center gap-1.5 text-xs font-medium text-purple-600 bg-purple-50 hover:bg-purple-100 px-3 py-1.5 rounded-lg transition-colors" 
                                disabled={aiEnhanceLoading || !editedDesc}
                            >
                                <Wand2 size={14} className={aiEnhanceLoading ? "animate-spin" : ""} />
                                {aiEnhanceLoading ? 'Improving...' : 'Enhance'}
                            </button>
                        </div>

                        <div className="flex gap-2 ml-auto">
                            <button 
                                onClick={handleCancel}
                                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                            >
                                <XCircle size={14} />
                                Cancel
                            </button>
                            <button 
                                onClick={handleSave}
                                className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm shadow-indigo-200 transition-all hover:shadow-md"
                            >
                                <Save size={14} />
                                Save
                            </button>
                        </div>
                    </div>
                 </div>
               ) : (
                 <div className="flex flex-col gap-1.5 cursor-pointer" onClick={() => setIsExpanded(!isExpanded)}>
                    <div className="flex items-center gap-3">
                        <span className={`text-lg font-medium truncate transition-all ${task.completed ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                            {task.title}
                        </span>
                        <span className={`text-[10px] px-2.5 py-0.5 rounded-full uppercase tracking-wider font-bold border ring-1 ${priorityColors[task.priority]}`}>
                            {task.priority}
                        </span>
                    </div>
                    
                    <div className="flex items-center gap-4 text-xs text-slate-500 font-medium">
                        {task.dueDate && (
                             <span className={`flex items-center gap-1.5 ${new Date(task.dueDate) < new Date() && !task.completed ? 'text-red-500' : 'text-slate-400'}`}>
                                <Calendar size={14} />
                                {new Date(task.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                             </span>
                        )}
                        {!isExpanded && task.description && (
                            <span className="truncate max-w-[250px] opacity-60">
                                {task.description}
                            </span>
                        )}
                    </div>
                 </div>
               )}
            </div>

            {/* Actions */}
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all duration-200 self-start">
               {!isEditing && (
                 <>
                    <button 
                        onClick={() => setIsEditing(true)} 
                        className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors"
                        title="Edit"
                    >
                        <Edit2 size={18} />
                    </button>
                    <button 
                        onClick={() => deleteTask(task.id)} 
                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                        title="Delete"
                    >
                        <Trash2 size={18} />
                    </button>
                 </>
               )}
               <button 
                  onClick={() => toggleComplete(task.id)}
                  className={`p-2 rounded-xl transition-all duration-200 ${task.completed ? 'text-green-600 bg-green-50' : 'text-slate-300 hover:text-green-600 hover:bg-green-50'}`}
                  title={task.completed ? "Mark incomplete" : "Mark complete"}
               >
                   <Check size={22} />
               </button>
            </div>
          </div>

          {/* Generated Sub-steps UI */}
          {generatedSteps.length > 0 && isExpanded && (
              <div className="mt-4 mx-1 p-4 bg-slate-50/80 rounded-xl border border-slate-200/60 animate-in slide-in-from-top-2 fade-in">
                  <div className="flex items-center justify-between mb-3">
                      <h4 className="text-xs font-bold text-indigo-600 flex items-center gap-1.5 uppercase tracking-wide">
                          <Sparkles size={12} />
                          AI Suggestions
                      </h4>
                      <button onClick={() => setGeneratedSteps([])} className="text-[10px] font-medium text-slate-400 hover:text-slate-600 uppercase tracking-wide">
                          Dismiss
                      </button>
                  </div>
                  <div className="space-y-2 mb-4">
                      {generatedSteps.map((step, idx) => (
                          <label key={step.id} className="flex items-start gap-3 text-sm text-slate-600 cursor-pointer hover:bg-white p-2 rounded-lg transition-colors border border-transparent hover:border-slate-100">
                              <input 
                                type="checkbox" 
                                checked={step.checked} 
                                onChange={() => toggleStepCheck(idx)}
                                className="mt-0.5 w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                              />
                              <span className="flex-1 leading-relaxed">{step.text}</span>
                          </label>
                      ))}
                  </div>
                  <div className="flex gap-3">
                      <button 
                        onClick={saveStepsToDescription}
                        disabled={!generatedSteps.some(s => s.checked)}
                        className="flex-1 flex items-center justify-center gap-2 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                      >
                         <Copy size={14} />
                         Add to Description
                      </button>
                      <button 
                        onClick={createStepsAsTasks}
                        disabled={!generatedSteps.some(s => s.checked)}
                        className="flex-1 flex items-center justify-center gap-2 py-2 text-xs font-semibold bg-indigo-600 border border-transparent rounded-lg text-white hover:bg-indigo-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-sm shadow-indigo-200"
                      >
                         <ListPlus size={14} />
                         Create Tasks
                      </button>
                  </div>
              </div>
          )}

          {/* Expanded Details View */}
          {!isEditing && isExpanded && task.description && (
              <div className="mt-3 ml-12 pl-4 border-l-2 border-slate-100 text-sm text-slate-600 whitespace-pre-wrap leading-relaxed animate-in slide-in-from-top-1 fade-in duration-300">
                  {task.description}
              </div>
          )}
        </div>
      )}
    </Draggable>
  );
});
