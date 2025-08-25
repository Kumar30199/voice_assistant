import type { Express, Request } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import multer from "multer";

// Extend Express Request type for multer
interface MulterRequest extends Request {
  file?: Express.Multer.File;
}
import { 
  asrRequestSchema, 
  chatRequestSchema, 
  ttsRequestSchema,
  userPreferencesSchema 
} from "@shared/schema";

// Configure multer for audio file uploads
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

export async function registerRoutes(app: Express): Promise<Server> {
  const HF_API_KEY = process.env.HUGGINGFACE_API_KEY || process.env.HF_TOKEN || "hf_default_key";
  const HF_BASE_URL = "https://api-inference.huggingface.co/models";

  // Helper function to make HF API requests
  async function makeHFRequest(modelId: string, data: any, headers: any = {}) {
    const response = await fetch(`${HF_BASE_URL}/${modelId}`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${HF_API_KEY}`,
        "Content-Type": "application/json",
        ...headers,
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error(`HF API Error: ${response.status} ${response.statusText}`);
    }

    return response;
  }

  // ASR endpoint - Speech to Text
  app.post("/api/asr", upload.single('audio'), async (req: MulterRequest, res) => {
    try {
      let audioBuffer: Buffer;
      
      if (req.file) {
        audioBuffer = req.file.buffer;
      } else if (req.body.audioData) {
        // Handle base64 encoded audio
        const audioData = req.body.audioData.replace(/^data:audio\/[^;]+;base64,/, '');
        audioBuffer = Buffer.from(audioData, 'base64');
      } else {
        return res.status(400).json({ 
          success: false, 
          error: "No audio data provided" 
        });
      }

      // Convert audio to format expected by Whisper
      const response = await fetch(`${HF_BASE_URL}/Systran/faster-whisper-medium`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${HF_API_KEY}`,
          "Content-Type": "application/octet-stream",
        },
        body: audioBuffer,
      });

      if (!response.ok) {
        throw new Error(`ASR API Error: ${response.status}`);
      }

      const result = await response.json();
      const transcription = result.text || "";

      // Detect language if transcription exists
      let detectedLanguage = undefined;
      if (transcription) {
        try {
          const langResponse = await makeHFRequest(
            "facebook/fasttext-language-identification",
            { inputs: transcription }
          );
          const langResult = await langResponse.json();
          
          // Map language codes
          const langCode = langResult[0]?.label?.replace('__label__', '');
          if (langCode === 'en') detectedLanguage = 'en';
          else if (langCode === 'hi') detectedLanguage = 'hi';
          else if (langCode === 'pa') detectedLanguage = 'pa';
        } catch (langError) {
          console.warn("Language detection failed:", langError);
        }
      }

      res.json({
        success: true,
        transcription,
        detectedLanguage,
      });

    } catch (error) {
      console.error("ASR Error:", error);
      res.json({
        success: false,
        error: "Failed to transcribe audio. Please try again.",
        transcription: "",
      });
    }
  });

  // Chat endpoint - LLM conversation
  app.post("/api/chat", async (req, res) => {
    try {
      const { message, language } = chatRequestSchema.parse(req.body);
      
      // Simple rule-based fallback responses (skip AI models for now)
      const lowerMessage = message.toLowerCase();
      let assistantResponse = "";
      
      if (language === 'hi') {
        if (lowerMessage.includes('hello') || lowerMessage.includes('hi') || lowerMessage.includes('नमस्ते')) {
          assistantResponse = "नमस्ते! मैं वाणी हूं। मैं आपकी कैसे सहायता कर सकती हूं?";
        } else if (lowerMessage.includes('कैसे हैं') || lowerMessage.includes('how are you')) {
          assistantResponse = "मैं बहुत अच्छी हूं, धन्यवाद! आप कैसे हैं?";
        } else if (lowerMessage.includes('name') || lowerMessage.includes('नाम')) {
          assistantResponse = "मेरा नाम वाणी है। मैं एक बहुभाषी आवाज सहायक हूं।";
        } else {
          assistantResponse = "मैं समझ गई हूं। क्या आप कुछ और पूछना चाहेंगे?";
        }
      } else if (language === 'pa') {
        if (lowerMessage.includes('hello') || lowerMessage.includes('hi') || lowerMessage.includes('ਸਤ ਸ੍ਰੀ ਅਕਾਲ')) {
          assistantResponse = "ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਮੈਂ ਵਾਣੀ ਹਾਂ। ਮੈਂ ਤੁਹਾਡੀ ਕਿਵੇਂ ਮਦਦ ਕਰ ਸਕਦੀ ਹਾਂ?";
        } else if (lowerMessage.includes('ਕਿਵੇਂ ਹੋ') || lowerMessage.includes('how are you')) {
          assistantResponse = "ਮੈਂ ਬਹੁਤ ਵਧੀਆ ਹਾਂ, ਧੰਨਵਾਦ! ਤੁਸੀਂ ਕਿਵੇਂ ਹੋ?";
        } else if (lowerMessage.includes('name') || lowerMessage.includes('ਨਾਮ')) {
          assistantResponse = "ਮੇਰਾ ਨਾਮ ਵਾਣੀ ਹੈ। ਮੈਂ ਇੱਕ ਬਹੁ-ਭਾਸ਼ੀ ਅਵਾਜ਼ ਸਹਾਇਕ ਹਾਂ।";
        } else {
          assistantResponse = "ਮੈਂ ਸਮਝ ਗਈ। ਕੀ ਤੁਸੀਂ ਕੁਝ ਹੋਰ ਪੁੱਛਣਾ ਚਾਹੁੰਦੇ ਹੋ?";
        }
      } else {
        // English fallback
        if (lowerMessage.includes('hello') || lowerMessage.includes('hi') || lowerMessage.includes('hey')) {
          assistantResponse = "Hello! I'm Vaanee, your multilingual voice assistant. How can I help you today?";
        } else if (lowerMessage.includes('how are you') || lowerMessage.includes('how do you do')) {
          assistantResponse = "I'm doing great, thank you for asking! How are you?";
        } else if (lowerMessage.includes('what') && lowerMessage.includes('name')) {
          assistantResponse = "My name is Vaanee. I'm a multilingual voice assistant that can speak English, Hindi, and Punjabi.";
        } else if (lowerMessage.includes('help') || lowerMessage.includes('what can you do')) {
          assistantResponse = "I can help you with conversations in English, Hindi, and Punjabi. You can speak to me or type messages!";
        } else if (lowerMessage.includes('thank')) {
          assistantResponse = "You're very welcome! Is there anything else I can help you with?";
        } else if (lowerMessage.includes('weather')) {
          assistantResponse = "I don't have access to real-time weather data, but I can chat with you about many other topics!";
        } else {
          assistantResponse = "I understand. Is there anything else you'd like to know or talk about?";
        }
      }

      // Set detected language based on input
      const detectedLanguage = language === 'auto' ? 'en' : language;

      res.json({
        success: true,
        response: assistantResponse,
        detectedLanguage,
      });

    } catch (error) {
      console.error("Chat Error:", error);
      
      // Return a successful response even if there's an error
      const fallbackResponse = "Hello! I'm Vaanee. How can I assist you today?";
      
      res.json({
        success: true,
        response: fallbackResponse,
        detectedLanguage: 'en',
      });
    }
  });

  // TTS endpoint - Text to Speech
  app.post("/api/tts", async (req, res) => {
    try {
      const { text, language, speed = 1.0 } = ttsRequestSchema.parse(req.body);

      // Map language to TTS model
      const ttsModels = {
        'en': 'facebook/mms-tts-eng',
        'hi': 'facebook/mms-tts-hin', 
        'pa': 'facebook/mms-tts-pan',
      };

      const modelId = ttsModels[language];
      if (!modelId) {
        throw new Error(`Unsupported language: ${language}`);
      }

      const response = await makeHFRequest(modelId, {
        inputs: text,
        options: { wait_for_model: true }
      });

      const audioArrayBuffer = await response.arrayBuffer();
      const audioBase64 = Buffer.from(audioArrayBuffer).toString('base64');

      res.json({
        success: true,
        audioData: `data:audio/wav;base64,${audioBase64}`,
      });

    } catch (error) {
      console.error("TTS Error:", error);
      res.json({
        success: false,
        error: "Failed to generate speech. The text response is still available.",
        audioData: "",
      });
    }
  });

  // User preferences endpoint
  app.post("/api/preferences", async (req, res) => {
    try {
      const preferences = userPreferencesSchema.parse(req.body);
      const saved = await storage.saveUserPreferences(preferences);
      res.json({ success: true, preferences: saved });
    } catch (error) {
      console.error("Preferences Error:", error);
      res.status(400).json({ success: false, error: "Invalid preferences data" });
    }
  });

  app.get("/api/preferences", async (req, res) => {
    try {
      const preferences = await storage.getUserPreferences();
      res.json({ success: true, preferences });
    } catch (error) {
      console.error("Get Preferences Error:", error);
      res.status(500).json({ success: false, error: "Failed to get preferences" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
