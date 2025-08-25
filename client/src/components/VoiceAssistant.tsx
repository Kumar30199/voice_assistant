import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, MicOff, Keyboard, Send, Settings } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { useVoiceRecording } from '@/hooks/useVoiceRecording';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { ChatMessage } from './ChatMessage';
import { WaveformVisualization } from './WaveformVisualization';
import { apiRequest } from '@/lib/queryClient';
import { blobToBase64, getLanguageName } from '@/lib/audioUtils';
import type { Message, UserPreferences } from '@shared/schema';
import type { UserSettings } from '@/types';

export function VoiceAssistant() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      content: "Hello! I'm Vaanee, your multilingual voice assistant. I can understand and speak English, Hindi, and Punjabi. How can I help you today?",
      language: 'en',
      isUser: false,
      timestamp: new Date(),
    }
  ]);

  const [settings, setSettings] = useLocalStorage<UserSettings>('vaanee-settings', {
    theme: 'light',
    languageMode: 'auto',
    inputMethod: 'voice',
    ttsSpeed: 1.0,
  });

  const [textInput, setTextInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const {
    recordingState,
    visualizationData,
    toggleRecording,
  } = useVoiceRecording();

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ASR Mutation
  const asrMutation = useMutation({
    mutationFn: async (audioBlob: Blob) => {
      const formData = new FormData();
      formData.append('audio', audioBlob, 'recording.webm');
      
      const response = await apiRequest('POST', '/api/asr', formData);
      return response.json();
    },
  });

  // Chat Mutation
  const chatMutation = useMutation({
    mutationFn: async ({ message, language }: { message: string; language: string }) => {
      const response = await apiRequest('POST', '/api/chat', {
        message,
        language,
        conversationHistory: messages.slice(-10), // Send last 10 messages for context
      });
      return response.json();
    },
  });

  // TTS Mutation
  const ttsMutation = useMutation({
    mutationFn: async ({ text, language, speed }: { text: string; language: string; speed: number }) => {
      const response = await apiRequest('POST', '/api/tts', {
        text,
        language,
        speed,
      });
      return response.json();
    },
  });

  const handleVoiceInput = async () => {
    try {
      const audioBlob = await toggleRecording();
      if (!audioBlob) return; // Started recording

      // Transcribe audio
      const asrResult = await asrMutation.mutateAsync(audioBlob);
      
      if (!asrResult.success || !asrResult.transcription) {
        toast({
          title: "Transcription failed",
          description: asrResult.error || "Failed to transcribe audio",
          variant: "destructive",
        });
        return;
      }

      const transcription = asrResult.transcription;
      const detectedLanguage = asrResult.detectedLanguage || 'en';

      // Add user message
      const userMessage: Message = {
        id: Date.now().toString(),
        content: transcription,
        language: detectedLanguage,
        isUser: true,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, userMessage]);

      // Get assistant response
      await handleChatResponse(transcription, settings.languageMode === 'auto' ? detectedLanguage : settings.languageMode);

    } catch (error) {
      console.error('Voice input error:', error);
      toast({
        title: "Voice input failed",
        description: "Please check microphone permissions and try again",
        variant: "destructive",
      });
    }
  };

  const handleTextInput = async () => {
    if (!textInput.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      content: textInput,
      language: settings.languageMode,
      isUser: true,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setTextInput('');

    await handleChatResponse(textInput, settings.languageMode);
  };

  const handleChatResponse = async (message: string, language: string) => {
    setIsTyping(true);

    try {
      // Get chat response
      const chatResult = await chatMutation.mutateAsync({ message, language });

      if (!chatResult.success) {
        throw new Error(chatResult.error || 'Chat failed');
      }

      const assistantText = chatResult.response;
      const responseLanguage = chatResult.detectedLanguage || language;

      // Create assistant message
      const assistantMessage: Message = {
        id: Date.now().toString(),
        content: assistantText,
        language: responseLanguage,
        isUser: false,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, assistantMessage]);

      // Generate TTS if voice mode
      if (settings.inputMethod === 'voice') {
        try {
          const ttsResult = await ttsMutation.mutateAsync({
            text: assistantText,
            language: responseLanguage,
            speed: settings.ttsSpeed,
          });

          if (ttsResult.success && ttsResult.audioData) {
            // Update message with audio URL
            setMessages(prev => prev.map(msg => 
              msg.id === assistantMessage.id 
                ? { ...msg, audioUrl: ttsResult.audioData }
                : msg
            ));

            // Auto-play if enabled
            const audio = new Audio(ttsResult.audioData);
            audio.play().catch(console.warn);
          }
        } catch (ttsError) {
          console.warn('TTS failed, but text response is available:', ttsError);
        }
      }

    } catch (error) {
      console.error('Chat response error:', error);
      
      // Add fallback error message
      const errorMessage: Message = {
        id: Date.now().toString(),
        content: "I apologize, but I'm having trouble generating a response. Please try again.",
        language: 'en',
        isUser: false,
        timestamp: new Date(),
      };
      
      setMessages(prev => [...prev, errorMessage]);
      
      toast({
        title: "Response failed",
        description: "The assistant couldn't generate a response",
        variant: "destructive",
      });
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleTextInput();
    }
  };

  return (
    <div className="flex-1 flex flex-col max-w-4xl mx-auto w-full px-4 py-6 gap-6">
      {/* Controls Panel */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-4 items-center justify-between">
            {/* Language Mode */}
            <div className="flex items-center space-x-2">
              <Label className="text-sm font-medium">Language:</Label>
              <Select 
                value={settings.languageMode} 
                onValueChange={(value: 'auto' | 'en' | 'hi' | 'pa') => 
                  setSettings(prev => ({ ...prev, languageMode: value }))
                }
              >
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">Auto-detect</SelectItem>
                  <SelectItem value="en">Force English</SelectItem>
                  <SelectItem value="hi">Force Hindi</SelectItem>
                  <SelectItem value="pa">Force Punjabi</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Input Method */}
            <div className="flex items-center space-x-2">
              <Label className="text-sm font-medium">Input:</Label>
              <div className="flex bg-muted rounded-lg p-1">
                <Button
                  variant={settings.inputMethod === 'voice' ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setSettings(prev => ({ ...prev, inputMethod: 'voice' }))}
                  data-testid="button-voice-mode"
                >
                  <Mic className="h-4 w-4 mr-1" />
                  Voice
                </Button>
                <Button
                  variant={settings.inputMethod === 'text' ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setSettings(prev => ({ ...prev, inputMethod: 'text' }))}
                  data-testid="button-text-mode"
                >
                  <Keyboard className="h-4 w-4 mr-1" />
                  Text
                </Button>
              </div>
            </div>

            {/* TTS Speed */}
            <div className="flex items-center space-x-2">
              <Label className="text-sm font-medium">Speed:</Label>
              <Slider
                value={[settings.ttsSpeed]}
                onValueChange={([value]) => setSettings(prev => ({ ...prev, ttsSpeed: value }))}
                min={0.5}
                max={2}
                step={0.1}
                className="w-16"
              />
              <span className="text-sm text-muted-foreground w-12">
                {settings.ttsSpeed.toFixed(1)}x
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Chat Container */}
      <Card className="flex-1 flex flex-col overflow-hidden">
        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.map((message) => (
            <ChatMessage
              key={message.id}
              message={message}
              onCopy={() => {}}
              onPlay={() => {}}
            />
          ))}
          
          {/* Typing Indicator */}
          <AnimatePresence>
            {isTyping && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex items-start space-x-3"
              >
                <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-full flex items-center justify-center flex-shrink-0">
                  <Settings className="text-white text-sm animate-spin" />
                </div>
                <div className="bg-gray-100 dark:bg-slate-700 rounded-2xl rounded-tl-none px-4 py-3">
                  <div className="flex space-x-1">
                    {[0, 1, 2].map(i => (
                      <motion.div
                        key={i}
                        className="w-2 h-2 bg-gray-400 dark:bg-gray-500 rounded-full"
                        animate={{ opacity: [0.3, 1, 0.3] }}
                        transition={{
                          duration: 1.4,
                          repeat: Infinity,
                          delay: i * 0.2,
                        }}
                      />
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          
          <div ref={messagesEndRef} />
        </div>

        <Separator />

        {/* Input Area */}
        <div className="p-4">
          {settings.inputMethod === 'voice' ? (
            <div className="flex items-center justify-center space-x-4">
              <WaveformVisualization 
                data={visualizationData}
                isActive={recordingState.isRecording}
              />
              
              <motion.div
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Button
                  size="lg"
                  onClick={handleVoiceInput}
                  disabled={asrMutation.isPending || chatMutation.isPending}
                  className={`w-16 h-16 rounded-full transition-all duration-300 ${
                    recordingState.isRecording 
                      ? 'bg-red-500 hover:bg-red-600 animate-pulse' 
                      : 'bg-primary-500 hover:bg-primary-600'
                  }`}
                  data-testid="button-microphone"
                >
                  {recordingState.isRecording ? (
                    <MicOff className="h-6 w-6" />
                  ) : (
                    <Mic className="h-6 w-6" />
                  )}
                </Button>
              </motion.div>
              
              <span className="text-sm text-muted-foreground">
                {recordingState.isRecording ? 'Recording...' : 'Tap to speak'}
              </span>
            </div>
          ) : (
            <div className="flex items-center space-x-3">
              <Input
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Type your message..."
                className="flex-1"
                disabled={chatMutation.isPending}
                data-testid="input-text-message"
              />
              <Button
                onClick={handleTextInput}
                disabled={!textInput.trim() || chatMutation.isPending}
                data-testid="button-send-message"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </Card>

      {/* Status Bar */}
      <Card>
        <CardContent className="p-3">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <span className="text-muted-foreground">Connected to Hugging Face</span>
            </div>
            <div className="flex items-center space-x-4 text-xs text-muted-foreground">
              <span>ASR: Whisper</span>
              <span>LLM: Zephyr-7B</span>
              <span>TTS: MMS</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
