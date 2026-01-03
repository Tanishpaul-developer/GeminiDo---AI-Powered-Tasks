import { GoogleGenAI, Chat, GenerateContentResponse } from "@google/genai";
import { Task, Priority } from "../types";

const apiKey = process.env.API_KEY || '';

// Initialize the client once if key is present
let ai: GoogleGenAI | null = null;
if (apiKey) {
  ai = new GoogleGenAI({ apiKey });
}

export const isGeminiConfigured = (): boolean => !!ai;

export const createChatSession = (initialContext: string): Chat | null => {
  if (!ai) return null;
  
  return ai.chats.create({
    model: 'gemini-3-pro-preview',
    config: {
      systemInstruction: `You are a helpful, encouraging productivity assistant integrated into a Todo List app. 
      Your goal is to help the user manage their tasks, prioritize, and break down complex goals.
      Be concise, friendly, and practical. 
      
      You will occasionally receive messages starting with "[System Update]". These are automated updates about the user's task list state. 
      Acknowledge them briefly (e.g., "Noted") or not at all if not relevant to the current conversation.
      
      Current User Context: ${initialContext}`,
    },
  });
};

export const sendMessageStream = async (chat: Chat, message: string) => {
    return await chat.sendMessageStream({ message });
};

/**
 * Sends a background message to update context without user intervention
 */
export const sendBackgroundMessage = async (chat: Chat, message: string) => {
    return await chat.sendMessage({ message });
};

/**
 * Uses Gemini Flash to quickly analyze a task title and suggest details including due date
 */
export const enhanceTaskDetails = async (taskTitle: string): Promise<{ description: string, priority: string, dueDate?: string } | null> => {
  if (!ai) return null;

  try {
    const now = new Date().toISOString().split('T')[0];
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `I have a task titled "${taskTitle}". Today is ${now}.
      1. Suggest a short, practical description (max 2 sentences).
      2. Recommend a priority level (Low, Medium, or High).
      3. Suggest a reasonable Due Date (YYYY-MM-DD) based on the task urgency or context. If no context, leave it null.
      
      Return ONLY a JSON object with keys "description", "priority", and "dueDate". Do not include markdown code blocks.`,
      config: {
        responseMimeType: "application/json",
      }
    });

    const text = response.text;
    if (!text) return null;
    return JSON.parse(text);
  } catch (e) {
    console.error("Failed to enhance task", e);
    return null;
  }
};

/**
 * Uses Gemini Flash to expand or clarify an existing description
 */
export const enhanceDescription = async (title: string, currentDescription: string): Promise<string> => {
    if (!ai) return currentDescription;
    try {
        const response: GenerateContentResponse = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: `Task Title: ${title}
            Current Description: ${currentDescription}
            
            Please rewrite the description to be more clear, professional, and actionable. 
            Expand slightly if it is too brief, but keep it under 3 sentences.
            Return only the new description text.`
        });
        return response.text || currentDescription;
    } catch (e) {
        console.error("Failed to enhance description", e);
        return currentDescription;
    }
}

/**
 * Uses Gemini Flash to suggest a breakdown of subtasks with dependencies
 */
export const breakdownTask = async (title: string, currentDescription: string): Promise<string[]> => {
    if (!ai) return [];
    
    try {
        const response: GenerateContentResponse = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: `Task: ${title}
            Current Description: ${currentDescription}
            
            Provide a breakdown of actionable sub-steps for this task.
            Crucial: Identify any dependencies between steps and mention them in the step text (e.g. "Step 2 (requires Step 1)").
            
            Return ONLY a JSON object with a key "steps" which is an array of strings. 
            Example: { "steps": ["Step 1", "Step 2"] }`,
            config: {
                responseMimeType: "application/json"
            }
        });
        const json = JSON.parse(response.text || "{}");
        return json.steps || [];
    } catch (e) {
        console.error("Error generating breakdown", e);
        return [];
    }
}

/**
 * Parses natural language input for Quick Add
 */
export const parseNaturalLanguageTask = async (input: string): Promise<{ title: string; priority: string; dueDate: string; description: string } | null> => {
  if (!ai) return null;
  try {
     const now = new Date().toISOString();
     const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Analyze this task input: "${input}".
        Current time: ${now}.
        Extract the following:
        1. Title (remove parsed metadata like !priority or #tags or dates if they are embedded, but keep the core task).
        2. Priority (Low, Medium, High). Default to Medium. Look for !high, !low, !medium or words like 'urgent'.
        3. Due Date (YYYY-MM-DD). If "tomorrow", "next friday", "in 2 days" etc are used, calculate the absolute date.
        4. Description (any remaining context that isn't the title).

        Return JSON object with keys: title, priority, dueDate, description.`,
        config: { responseMimeType: "application/json" }
     });
     return JSON.parse(response.text || "{}");
  } catch (e) {
      console.error("Parsing failed", e);
      return null;
  }
}
