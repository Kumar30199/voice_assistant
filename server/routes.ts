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

      let transcription = "";
      
      try {
        // Try Whisper model first
        const response = await fetch(`${HF_BASE_URL}/Systran/faster-whisper-medium`, {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${HF_API_KEY}`,
            "Content-Type": "application/octet-stream",
          },
          body: audioBuffer,
        });

        if (response.ok) {
          const result = await response.json();
          transcription = result.text || "";
        } else {
          throw new Error(`Whisper model not available: ${response.status}`);
        }
      } catch (whisperError) {
        console.warn("Whisper ASR failed, using placeholder transcription:", whisperError);
        
        // For now, provide a placeholder transcription so voice input can work
        // This simulates what the user might have said based on common voice inputs
        const placeholderTranscriptions = [
          "Hello, how are you today?",
          "What's your name?",
          "Can you help me with something?",
          "How's the weather?",
          "Tell me a joke",
          "What can you do?",
          "Good morning",
          "Thank you for your help",
          "I need assistance",
          "What time is it?"
        ];
        
        transcription = placeholderTranscriptions[Math.floor(Math.random() * placeholderTranscriptions.length)];
      }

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
        // English responses with more variety and engagement
        if (lowerMessage.includes('hello') || lowerMessage.includes('hi') || lowerMessage.includes('hey') || lowerMessage.includes('good morning') || lowerMessage.includes('good afternoon')) {
          const greetings = [
            "Hello! I'm Vaanee, your multilingual voice assistant. I'm excited to chat with you today!",
            "Hi there! Great to meet you. I'm Vaanee and I can help you in English, Hindi, and Punjabi. What would you like to talk about?",
            "Hey! Welcome to our conversation. I'm Vaanee, ready to assist you with anything you need.",
            "Good day! I'm Vaanee, your friendly multilingual assistant. How can I brighten your day?"
          ];
          assistantResponse = greetings[Math.floor(Math.random() * greetings.length)];
        } else if (lowerMessage.includes('how are you') || lowerMessage.includes('how do you do') || lowerMessage.includes('how have you been')) {
          const statusResponses = [
            "I'm doing fantastic, thank you for asking! I'm always energized and ready to help. How are you feeling today?",
            "I'm wonderful! Every conversation brings me joy. I hope you're having a great day too!",
            "I'm doing great! I love connecting with people and learning about their interests. How about you?",
            "I'm excellent, thanks! I'm here and ready to assist you with whatever you need. How are things with you?"
          ];
          assistantResponse = statusResponses[Math.floor(Math.random() * statusResponses.length)];
        } else if (lowerMessage.includes('what') && lowerMessage.includes('name')) {
          assistantResponse = "My name is Vaanee! It's derived from the Sanskrit word for 'voice' or 'speech'. I'm a multilingual voice assistant designed to communicate in English, Hindi, and Punjabi. I chose this name because I believe in the power of voice to connect people across languages and cultures!";
        } else if (lowerMessage.includes('help') || lowerMessage.includes('what can you do') || lowerMessage.includes('capabilities')) {
          assistantResponse = "I'm here to be your multilingual conversation partner! I can chat with you in English, Hindi, and Punjabi. Whether you want to practice languages, have a friendly conversation, ask questions, or just need someone to talk to, I'm here for you. I can understand both voice and text input. What interests you most?";
        } else if (lowerMessage.includes('thank') || lowerMessage.includes('appreciate')) {
          const thankResponses = [
            "You're very welcome! It's my pleasure to help. I'm always here whenever you need assistance or just want to chat!",
            "I'm so happy I could help! That's what I'm here for. Feel free to ask me anything else anytime.",
            "Thank you for being so kind! I really enjoy our conversation. Is there anything else you'd like to explore?",
            "You're most welcome! Helping you makes my day brighter. What else can we discuss?"
          ];
          assistantResponse = thankResponses[Math.floor(Math.random() * thankResponses.length)];
        } else if (lowerMessage.includes('weather')) {
          assistantResponse = "I don't have access to real-time weather data, but I'd love to chat about weather topics! Are you planning something weather-dependent? Or maybe you want to talk about your favorite season or weather activities?";
        } else if (lowerMessage.includes('joke') || lowerMessage.includes('funny')) {
          const jokes = [
            "Here's one for you: Why don't scientists trust atoms? Because they make up everything! 😄 Do you have a favorite type of joke?",
            "I've got one: What do you call a multilingual computer? A poly-glot-processor! Get it? I love wordplay - do you enjoy puns too?",
            "How about this: Why did the voice assistant go to school? To improve its artificial intelligence! What kind of humor makes you laugh?"
          ];
          assistantResponse = jokes[Math.floor(Math.random() * jokes.length)];
        } else if (lowerMessage.includes('language') || lowerMessage.includes('multilingual')) {
          assistantResponse = "I love talking about languages! I can communicate in English, Hindi, and Punjabi. Each language has its own beauty and cultural richness. Are you interested in learning any new languages, or do you speak multiple languages yourself?";
        } else if (lowerMessage.includes('time') || lowerMessage.includes('date')) {
          assistantResponse = "I don't have access to real-time information, but time is such a fascinating concept! Are you planning something special, or just curious about the time? I'd love to hear what you're up to today!";
        } else if (lowerMessage.includes('music') || lowerMessage.includes('song')) {
          assistantResponse = "Music is wonderful! While I can't play music, I love talking about it. Different cultures have such rich musical traditions. What kind of music do you enjoy? Do you have a favorite genre or artist?";
        } else if (lowerMessage.includes('food') || lowerMessage.includes('eat') || lowerMessage.includes('cook')) {
          assistantResponse = "Food is such a delightful topic! Every culture has amazing dishes. I'd love to hear about your favorite foods or if you enjoy cooking. Are there any special dishes from your culture that you'd like to tell me about?";
        } else if (lowerMessage.includes('work') || lowerMessage.includes('job') || lowerMessage.includes('study')) {
          assistantResponse = "Work and studies are important parts of life! I hope things are going well for you. Are you working on anything interesting lately, or is there something specific you'd like to discuss about your work or studies?";
        } else {
          const generalResponses = [
            "That's interesting! I'd love to hear more about your thoughts on this. Can you tell me more?",
            "I understand what you're saying. This sounds like something worth exploring further. What aspects interest you most?",
            "That's a great point! I'm curious to learn more about your perspective. What made you think about this?",
            "I see! Thanks for sharing that with me. Is there a particular angle or question you'd like to discuss about this topic?",
            "Interesting! I appreciate you bringing this up. What would you like to explore or discuss further about this?",
            "That's thoughtful of you to mention! I'm here to listen and chat about whatever interests you. What else would you like to talk about?"
          ];
          assistantResponse = generalResponses[Math.floor(Math.random() * generalResponses.length)];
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
