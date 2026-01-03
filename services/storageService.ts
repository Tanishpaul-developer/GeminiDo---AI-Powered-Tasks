import { Task } from '../types';

const STORAGE_KEY = 'geminido_tasks_v1';

export const saveTasks = (tasks: Task[]): boolean => {
  try {
    const serialized = JSON.stringify(tasks);
    localStorage.setItem(STORAGE_KEY, serialized);
    return true;
  } catch (error) {
    if (error instanceof DOMException && 
        (error.name === 'QuotaExceededError' || 
         error.name === 'NS_ERROR_DOM_QUOTA_REACHED')) {
       console.error('Storage quota exceeded. Cannot save tasks.');
       // In a real app, you might trigger a specific UI alert here
    } else {
       console.error('Failed to save tasks to local storage:', error);
    }
    return false;
  }
};

export const loadTasks = (): Task[] => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return [];
    
    const parsed = JSON.parse(stored);
    // basic validation
    if (!Array.isArray(parsed)) return [];
    
    return parsed;
  } catch (error) {
    console.error('Failed to load tasks from local storage:', error);
    return [];
  }
};
