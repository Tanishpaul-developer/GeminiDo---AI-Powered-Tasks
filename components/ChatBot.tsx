import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, X, Send, User, Bot, Loader2, Sparkles, Minimize2, Maximize2 } from 'lucide-react';
import { Chat, GenerateContentResponse } from '@google/genai';
import { createChatSession, sendMessageStream, sendBackgroundMessage } from '../services/geminiService';
import { ChatMessage, Task } from '../types';

interface ChatBotProps {
  tasks: Task[];
}

export const ChatBot: React.FC<ChatBotProps> = ({ tasks }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [chatSession, setChatSession] = useState<Chat | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Track previous tasks to detect changes
  const prevTasksRef = useRef<Task[]>(tasks);
  const isFirstRender = useRef(true);

  // Initialize chat session
  useEffect(() => {
    if (isOpen && !chatSession) {
      const taskSummary = tasks.map(t => 
        `- [${t.completed ? 'x' : ' '}] ${t.title} (${t.priority}) Due: ${t.dueDate || 'No date'}`
      ).join('\n');
      
      const session = createChatSession(`Current Task List:\n${taskSummary}`);
      setChatSession(session);
      
      if (messages.length === 0) {
        setMessages([{
           id: 'init',
           role: 'model',
           text: 'Hi! I\'m your Gemini productivity assistant. I can see your tasks. How can I help you organize today?',
           timestamp: Date.now()
        }]);
      }
    }
  }, [isOpen]);

  // Monitor Task Changes and Update Context
  useEffect(() => {
    if (isFirstRender.current) {
        isFirstRender.current = false;
        return;
    }

    if (chatSession && prevTasksRef.current !== tasks) {
        const prevTasks = prevTasksRef.current;
        const currentTasks = tasks;
        
        // Simple heuristic: if length changed or completion status changed significantly
        const hasChanged = 
            prevTasks.length !== currentTasks.length || 
            prevTasks.some((t, i) => currentTasks[i] && t.completed !== currentTasks[i].completed) ||
            prevTasks.some((t, i) => currentTasks[i] && t.title !== currentTasks[i].title);

        if (hasChanged) {
             const taskSummary = currentTasks.map(t => 
                `- [${t.completed ? 'x' : ' '}] ${t.title} (${t.priority})`
              ).join('\n');

             // Send background message to update model context without showing in UI
             sendBackgroundMessage(chatSession, `[System Update]: The task list has changed. Current tasks:\n${taskSummary}`)
                .then(() => {
                    // We ignore the model's response to the system update to keep UI clean
                })
                .catch(err => console.error("Failed to update context", err));
        }
        
        prevTasksRef.current = tasks;
    }
  }, [tasks, chatSession]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isOpen]);

  const handleSend = async () => {
    if (!input.trim() || !chatSession) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const streamResult = await sendMessageStream(chatSession, input);
      
      let fullText = "";
      const botMsgId = (Date.now() + 1).toString();
      
      setMessages(prev => [...prev, {
          id: botMsgId,
          role: 'model',
          text: '',
          timestamp: Date.now()
      }]);

      for await (const chunk of streamResult) {
          const content = (chunk as GenerateContentResponse).text;
          if (content) {
              fullText += content;
              setMessages(prev => prev.map(m => 
                  m.id === botMsgId ? { ...m, text: fullText } : m
              ));
          }
      }

    } catch (error) {
      console.error("Chat error", error);
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'model',
        text: "I'm having trouble connecting right now. Please try again.",
        timestamp: Date.now()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 bg-gradient-to-r from-indigo-600 to-purple-600 text-white p-4 rounded-full shadow-lg hover:shadow-xl hover:scale-105 transition-all z-50 flex items-center gap-2"
      >
        <Sparkles size={24} />
        <span className="font-medium hidden md:inline">Ask Gemini</span>
      </button>
    );
  }

  return (
    <div className="fixed bottom-6 right-6 w-[90vw] md:w-[400px] h-[600px] max-h-[80vh] bg-white rounded-2xl shadow-2xl flex flex-col border border-slate-200 z-50 overflow-hidden animate-in slide-in-from-bottom-10 fade-in duration-300">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 p-4 flex items-center justify-between text-white shrink-0">
        <div className="flex items-center gap-2">
            <Bot size={20} />
            <h3 className="font-semibold">Gemini Assistant</h3>
        </div>
        <button onClick={() => setIsOpen(false)} className="p-1 hover:bg-white/20 rounded-lg transition-colors">
            <X size={20} />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
        {messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`
                    max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed
                    ${msg.role === 'user' 
                        ? 'bg-indigo-600 text-white rounded-br-none' 
                        : 'bg-white border border-slate-200 text-slate-700 rounded-bl-none shadow-sm'
                    }
                `}>
                    {msg.text || <span className="animate-pulse">...</span>}
                </div>
            </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 bg-white border-t border-slate-100 shrink-0">
        <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-full px-4 py-2 focus-within:ring-2 focus-within:ring-indigo-500/50 focus-within:border-indigo-500 transition-all">
            <input 
                type="text"
                className="flex-1 bg-transparent outline-none text-sm"
                placeholder="Ask about your tasks..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                disabled={isLoading}
                autoFocus
            />
            <button 
                onClick={handleSend} 
                disabled={!input.trim() || isLoading}
                className={`p-2 rounded-full transition-colors ${!input.trim() || isLoading ? 'text-slate-300' : 'text-indigo-600 hover:bg-indigo-50'}`}
            >
                {isLoading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
            </button>
        </div>
        <div className="text-[10px] text-center text-slate-400 mt-2">
            Powered by gemini-3-pro-preview
        </div>
      </div>
    </div>
  );
};
