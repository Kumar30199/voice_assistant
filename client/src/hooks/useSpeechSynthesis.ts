import { useState, useCallback } from 'react';

export function useSpeechSynthesis() {
  const [isSpeaking, setIsSpeaking] = useState(false);

  const speak = useCallback((text: string, language: string = 'en', rate: number = 1.0) => {
    return new Promise<void>((resolve, reject) => {
      // Check if browser supports Speech Synthesis
      if (!('speechSynthesis' in window)) {
        console.warn('Browser does not support speech synthesis');
        resolve();
        return;
      }

      // Stop any ongoing speech
      if (window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
      }

      const utterance = new SpeechSynthesisUtterance(text);
      
      // Language mapping
      const languageMap: Record<string, string> = {
        'en': 'en-US',
        'hi': 'hi-IN',
        'pa': 'pa-IN'  
      };
      
      utterance.lang = languageMap[language] || 'en-US';
      utterance.rate = rate;
      utterance.pitch = 1.0;
      utterance.volume = 0.9;

      // Try to find the best voice for the language
      const voices = window.speechSynthesis.getVoices();
      const preferredVoice = voices.find(voice => 
        voice.lang.startsWith(utterance.lang.split('-')[0])
      );
      
      if (preferredVoice) {
        utterance.voice = preferredVoice;
      }

      utterance.onstart = () => {
        setIsSpeaking(true);
      };

      utterance.onend = () => {
        setIsSpeaking(false);
        resolve();
      };

      utterance.onerror = (error) => {
        setIsSpeaking(false);
        console.warn('Speech synthesis error:', error);
        reject(error);
      };

      try {
        window.speechSynthesis.speak(utterance);
      } catch (error) {
        setIsSpeaking(false);
        reject(error);
      }
    });
  }, []);

  const stop = useCallback(() => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  }, []);

  return {
    isSpeaking,
    speak,
    stop,
  };
}