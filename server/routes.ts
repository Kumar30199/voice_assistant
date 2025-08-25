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

      // System prompt for Vaanee
      const systemPrompt = "You are Vaanee, a multilingual voice assistant. You natively understand and respond in English, Hindi, and Punjabi. Always reply in the same language as the user. Keep responses natural and short unless detailed explanation is requested. Never skip a response — always generate a reply. Refuse unsafe requests politely.";

      const prompt = `${systemPrompt}\n\nUser: ${message}\nVaanee:`;

      const response = await makeHFRequest(
        "HuggingFaceH4/zephyr-7b-beta",
        {
          inputs: prompt,
          parameters: {
            max_new_tokens: 200,
            temperature: 0.7,
            do_sample: true,
            return_full_text: false,
          }
        }
      );

      const result = await response.json();
      let assistantResponse = "";

      if (Array.isArray(result) && result[0]?.generated_text) {
        assistantResponse = result[0].generated_text.trim();
      } else if (result.generated_text) {
        assistantResponse = result.generated_text.trim();
      }

      // Fallback response if empty
      if (!assistantResponse) {
        assistantResponse = language === 'hi' 
          ? "मुझे खुशी होगी आपकी सहायता करने में। कृपया अपना प्रश्न दोहराएं।"
          : language === 'pa'
          ? "ਮੈਂ ਤੁਹਾਡੀ ਮਦਦ ਕਰਨ ਵਿੱਚ ਖੁਸ਼ ਹਾਂ। ਕਿਰਪਾ ਕਰਕੇ ਆਪਣਾ ਸਵਾਲ ਦੁਹਰਾਓ।"
          : "I'm here to help you. Please feel free to ask me anything.";
      }

      // Detect response language
      let detectedLanguage = language as 'en' | 'hi' | 'pa' | undefined;
      if (language === 'auto') {
        try {
          const langResponse = await makeHFRequest(
            "facebook/fasttext-language-identification",
            { inputs: assistantResponse }
          );
          const langResult = await langResponse.json();
          const langCode = langResult[0]?.label?.replace('__label__', '');
          if (['en', 'hi', 'pa'].includes(langCode)) {
            detectedLanguage = langCode as 'en' | 'hi' | 'pa';
          }
        } catch (langError) {
          detectedLanguage = 'en';
        }
      }

      res.json({
        success: true,
        response: assistantResponse,
        detectedLanguage,
      });

    } catch (error) {
      console.error("Chat Error:", error);
      res.json({
        success: false,
        error: "I apologize, but I'm having trouble generating a response. Please try again.",
        response: "I apologize, but I'm having trouble generating a response. Please try again.",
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
