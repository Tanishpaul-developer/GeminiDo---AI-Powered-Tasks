import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { DragDropContext, Droppable, DropResult } from '@hello-pangea/dnd';
import { Task, Priority, TaskStatus } from './types';
import { loadTasks, saveTasks } from './services/storageService';
import { TaskInput } from './components/TaskInput';
import { TaskItem } from './components/TaskItem';
import { FilterBar } from './components/FilterBar';
import { ChatBot } from './components/ChatBot';
import { BulkActions } from './components/BulkActions';
import { QuickAddModal } from './components/QuickAddModal';
import { CheckCircle2, Sparkles, LayoutList } from 'lucide-react';
import { useToast } from './context/ToastContext';

const App: React.FC = () => {
  const { addToast } = useToast();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [statusFilter, setStatusFilter] = useState<TaskStatus>(TaskStatus.ALL);
  const [priorityFilter, setPriorityFilter] = useState<Priority | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTaskIds, setSelectedTaskIds] = useState<Set<string>>(new Set());
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);

  // Load initial tasks
  useEffect(() => {
    const loaded = loadTasks();
    if (loaded) setTasks(loaded);
  }, []);

  // Persist tasks
  useEffect(() => {
    if (tasks.length > 0 || loadTasks().length > 0) {
        saveTasks(tasks);
    }
  }, [tasks]);

  // Keyboard shortcut for Quick Add
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsQuickAddOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const addTask = useCallback((title: string, priority: Priority, description: string, dueDate: string) => {
    const newTask: Task = {
      id: Date.now().toString(),
      title,
      description,
      priority,
      dueDate,
      completed: false,
      createdAt: Date.now(),
    };
    setTasks((prev) => [newTask, ...prev]);
  }, []);

  const updateTask = useCallback((updatedTask: Task) => {
    setTasks((prev) => prev.map((t) => (t.id === updatedTask.id ? updatedTask : t)));
  }, []);

  const toggleComplete = useCallback((id: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  }, []);

  const deleteTask = useCallback((id: string) => {
    if (window.confirm('Are you sure you want to delete this task?')) {
      setTasks((prev) => prev.filter((t) => t.id !== id));
      setSelectedTaskIds(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      addToast("Task deleted", "info");
    }
  }, [addToast]);

  const toggleSelection = useCallback((id: string) => {
    setSelectedTaskIds(prev => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
    });
  }, []);

  const deleteSelected = () => {
    if (window.confirm(`Delete ${selectedTaskIds.size} tasks?`)) {
        setTasks(prev => prev.filter(t => !selectedTaskIds.has(t.id)));
        setSelectedTaskIds(new Set());
        addToast("Selected tasks deleted", "info");
    }
  };

  const completeSelected = () => {
      setTasks(prev => prev.map(t => selectedTaskIds.has(t.id) ? { ...t, completed: true } : t));
      setSelectedTaskIds(new Set());
      addToast("Selected tasks marked complete", "success");
  };

  const onDragEnd = (result: DropResult) => {
    if (!result.destination) return;

    const sourceIndex = result.source.index;
    const destinationIndex = result.destination.index;

    if (sourceIndex === destinationIndex) return;

    const newTasks = Array.from(tasks);
    const [reorderedItem] = newTasks.splice(sourceIndex, 1);
    newTasks.splice(destinationIndex, 0, reorderedItem);

    setTasks(newTasks);
  };

  // Derived state for filtering
  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const matchesStatus =
        statusFilter === TaskStatus.ALL ||
        (statusFilter === TaskStatus.ACTIVE && !task.completed) ||
        (statusFilter === TaskStatus.COMPLETED && task.completed);

      const matchesPriority =
        priorityFilter === 'All' || task.priority === priorityFilter;

      const matchesSearch =
        task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        task.description.toLowerCase().includes(searchQuery.toLowerCase());

      return matchesStatus && matchesPriority && matchesSearch;
    });
  }, [tasks, statusFilter, priorityFilter, searchQuery]);

  const isDragDisabled = statusFilter !== TaskStatus.ALL || priorityFilter !== 'All' || searchQuery !== '';

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 pb-32">
        {/* Background Decorative Elements */}
        <div className="fixed top-0 left-0 w-full h-96 bg-gradient-to-b from-indigo-50 to-transparent -z-10" />
        <div className="fixed top-0 right-0 w-[500px] h-[500px] bg-purple-100/40 rounded-full blur-3xl -z-10 translate-x-1/2 -translate-y-1/2" />
      
      <div className="max-w-4xl mx-auto px-4 py-8 sm:py-12">
        
        {/* Header */}
        <div className="mb-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="bg-white p-3.5 rounded-2xl text-indigo-600 shadow-xl shadow-indigo-200/50 ring-1 ring-indigo-50">
               <CheckCircle2 size={36} />
            </div>
            <div>
              <h1 className="text-4xl font-extrabold tracking-tight text-slate-900">
                  Gemini<span className="text-indigo-600">Do</span>
              </h1>
              <p className="text-slate-500 font-medium">AI-Enhanced Productivity</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
             <div className="hidden md:flex flex-col items-end mr-2">
                 <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Quick Actions</span>
             </div>
            <button 
                onClick={() => setIsQuickAddOpen(true)}
                className="group flex items-center gap-3 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 shadow-sm hover:shadow-md hover:border-indigo-200 transition-all active:scale-95"
            >
                <div className="flex items-center gap-1.5 bg-slate-100 px-2 py-1 rounded-lg border border-slate-200 group-hover:bg-indigo-50 group-hover:text-indigo-600 group-hover:border-indigo-100 transition-colors">
                    <span className="text-[10px] font-bold">⌘</span>
                    <span className="text-[10px] font-bold">K</span>
                </div>
                <span>Quick Add</span>
            </button>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex flex-col gap-6">
            <TaskInput addTask={addTask} />
            
            <div className="bg-white/60 backdrop-blur-md border border-white/50 shadow-xl shadow-slate-200/40 rounded-3xl p-1 sm:p-6 min-h-[500px]">
                <FilterBar 
                   status={statusFilter}
                   setStatus={setStatusFilter}
                   priorityFilter={priorityFilter}
                   setPriorityFilter={setPriorityFilter}
                   searchQuery={searchQuery}
                   setSearchQuery={setSearchQuery}
                   taskCount={filteredTasks.length}
                />

                <DragDropContext onDragEnd={onDragEnd}>
                  <Droppable droppableId="tasks-list" isDropDisabled={isDragDisabled}>
                    {(provided) => (
                      <div 
                        {...provided.droppableProps} 
                        ref={provided.innerRef}
                        className="space-y-1 min-h-[300px] mt-4"
                      >
                        {filteredTasks.length > 0 ? (
                          filteredTasks.map((task, index) => (
                            <TaskItem 
                              key={task.id} 
                              task={task} 
                              index={index}
                              toggleComplete={toggleComplete}
                              deleteTask={deleteTask}
                              updateTask={updateTask}
                              addTask={addTask}
                              toggleSelection={toggleSelection}
                              isSelected={selectedTaskIds.has(task.id)}
                              isDragDisabled={isDragDisabled}
                            />
                          ))
                        ) : (
                          <div className="flex flex-col items-center justify-center py-24 text-slate-400 border-2 border-dashed border-slate-200/60 rounded-2xl bg-slate-50/30">
                             <div className="bg-white p-6 rounded-full mb-4 shadow-lg shadow-indigo-100 ring-1 ring-slate-100">
                                <LayoutList size={32} className="text-indigo-300" />
                             </div>
                             <p className="text-xl font-semibold text-slate-600">No tasks found</p>
                             <p className="text-sm text-slate-400 mt-1">Add a new task to get started!</p>
                          </div>
                        )}
                        {provided.placeholder}
                      </div>
                    )}
                  </Droppable>
                </DragDropContext>
            </div>
        </div>
      </div>

      <BulkActions 
        selectedCount={selectedTaskIds.size}
        onClearSelection={() => setSelectedTaskIds(new Set())}
        onDeleteSelected={deleteSelected}
        onCompleteSelected={completeSelected}
      />

      <ChatBot tasks={tasks} />
      
      <QuickAddModal 
        isOpen={isQuickAddOpen}
        onClose={() => setIsQuickAddOpen(false)}
        addTask={addTask}
      />
    </div>
  );
};

export default App;
