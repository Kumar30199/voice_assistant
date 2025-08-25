export interface AudioVisualizationData {
  frequencyData: Uint8Array;
  timeData: Uint8Array;
  volume: number;
}

export interface RecordingState {
  isRecording: boolean;
  isPaused: boolean;
  duration: number;
  volume: number;
}

export interface VoiceAssistantState {
  isRecording: boolean;
  isProcessing: boolean;
  isTyping: boolean;
  currentInputMethod: 'voice' | 'text';
  visualizationData: AudioVisualizationData | null;
}

export interface ChatMessageProps {
  message: {
    id: string;
    content: string;
    language: string;
    isUser: boolean;
    timestamp: Date;
    audioUrl?: string;
  };
  onCopy: () => void;
  onPlay: () => void;
}

export interface UserSettings {
  theme: 'light' | 'dark';
  languageMode: 'auto' | 'en' | 'hi' | 'pa';
  inputMethod: 'voice' | 'text';
  ttsSpeed: number;
}
