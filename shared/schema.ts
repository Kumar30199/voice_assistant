import { z } from "zod";

// Chat message types
export const messageSchema = z.object({
  id: z.string(),
  content: z.string(),
  language: z.enum(['en', 'hi', 'pa', 'auto']),
  isUser: z.boolean(),
  timestamp: z.union([z.date(), z.string().transform((str) => new Date(str))]),
  audioUrl: z.string().optional(),
});

// API request/response schemas
export const asrRequestSchema = z.object({
  audioData: z.string(), // base64 encoded audio
});

export const asrResponseSchema = z.object({
  transcription: z.string(),
  detectedLanguage: z.enum(['en', 'hi', 'pa']).optional(),
  success: z.boolean(),
  error: z.string().optional(),
});

export const chatRequestSchema = z.object({
  message: z.string(),
  language: z.enum(['en', 'hi', 'pa', 'auto']),
  conversationHistory: z.array(messageSchema).optional(),
});

export const chatResponseSchema = z.object({
  response: z.string(),
  detectedLanguage: z.enum(['en', 'hi', 'pa']).optional(),
  success: z.boolean(),
  error: z.string().optional(),
});

export const ttsRequestSchema = z.object({
  text: z.string(),
  language: z.enum(['en', 'hi', 'pa']),
  speed: z.number().min(0.5).max(2.0).default(1.0),
});

export const ttsResponseSchema = z.object({
  audioData: z.string(), // base64 encoded audio
  success: z.boolean(),
  error: z.string().optional(),
});

// User preferences
export const userPreferencesSchema = z.object({
  theme: z.enum(['light', 'dark']).default('light'),
  languageMode: z.enum(['auto', 'en', 'hi', 'pa']).default('auto'),
  inputMethod: z.enum(['voice', 'text']).default('voice'),
  ttsSpeed: z.number().min(0.5).max(2.0).default(1.0),
});

// Type exports
export type Message = z.infer<typeof messageSchema>;
export type AsrRequest = z.infer<typeof asrRequestSchema>;
export type AsrResponse = z.infer<typeof asrResponseSchema>;
export type ChatRequest = z.infer<typeof chatRequestSchema>;
export type ChatResponse = z.infer<typeof chatResponseSchema>;
export type TtsRequest = z.infer<typeof ttsRequestSchema>;
export type TtsResponse = z.infer<typeof ttsResponseSchema>;
export type UserPreferences = z.infer<typeof userPreferencesSchema>;
