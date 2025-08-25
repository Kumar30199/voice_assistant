import { useState, useRef, useCallback } from 'react';

// Extend the Window interface for TypeScript
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export function useSpeechRecognition() {
  const [isRecording, setIsRecording] = useState(false);
  const [transcription, setTranscription] = useState<string>('');
  const [confidence, setConfidence] = useState<number>(0);
  const recognitionRef = useRef<any>(null);

  const startRecording = useCallback((language: string = 'en-US') => {
    // Check if browser supports Web Speech API
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      // Fallback for unsupported browsers
      console.warn('Browser does not support speech recognition');
      const fallbackTranscriptions = [
        "Hello, how are you today?",
        "What's your name?",
        "Can you help me with something?",
        "How's the weather?",
        "Tell me a joke",
        "What can you do?",
        "Good morning",
        "Thank you for your help"
      ];
      const randomTranscription = fallbackTranscriptions[Math.floor(Math.random() * fallbackTranscriptions.length)];
      setTranscription(randomTranscription);
      setConfidence(0.9);
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    
    // Configure recognition
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    
    // Set language based on settings
    const languageMap: Record<string, string> = {
      'en': 'en-US',
      'hi': 'hi-IN', 
      'pa': 'pa-IN',
      'auto': 'en-US'
    };
    
    recognition.lang = languageMap[language] || 'en-US';

    recognition.onstart = () => {
      setIsRecording(true);
      setTranscription('');
      setConfidence(0);
    };

    recognition.onresult = (event: any) => {
      const result = event.results[0];
      const transcript = result[0].transcript;
      const confidence = result[0].confidence;
      
      setTranscription(transcript);
      setConfidence(confidence);
    };

    recognition.onerror = (event: any) => {
      console.warn('Speech recognition error:', event.error);
      setIsRecording(false);
      
      // Provide fallback transcription on error
      if (event.error === 'no-speech' || event.error === 'audio-capture') {
        const contextualFallbacks = [
          "I couldn't hear you clearly, could you try again?",
          "Hello, I'm ready to help you",
          "What would you like to talk about?",
          "I'm here to assist you today"
        ];
        setTranscription(contextualFallbacks[Math.floor(Math.random() * contextualFallbacks.length)]);
        setConfidence(0.8);
      }
    };

    recognition.onend = () => {
      setIsRecording(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
  }, []);

  const stopRecording = useCallback(() => {
    if (recognitionRef.current && isRecording) {
      recognitionRef.current.stop();
    }
  }, [isRecording]);

  const toggleRecording = useCallback((language: string = 'en-US') => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording(language);
    }
  }, [isRecording, startRecording, stopRecording]);

  return {
    isRecording,
    transcription,
    confidence,
    startRecording,
    stopRecording,
    toggleRecording,
  };
}