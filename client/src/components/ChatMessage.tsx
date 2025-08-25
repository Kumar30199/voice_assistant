import { useState } from 'react';
import { motion } from 'framer-motion';
import { Copy, Play, User, Bot } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { getLanguageName, playAudio } from '@/lib/audioUtils';
import { ChatMessageProps } from '@/types';

export function ChatMessage({ message, onCopy, onPlay }: ChatMessageProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const { toast } = useToast();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      toast({
        title: "Copied to clipboard",
        description: "Message copied successfully",
      });
      onCopy();
    } catch (error) {
      toast({
        title: "Copy failed",
        description: "Failed to copy message to clipboard",
        variant: "destructive",
      });
    }
  };

  const handlePlay = async () => {
    if (!message.audioUrl || isPlaying) return;
    
    try {
      setIsPlaying(true);
      await playAudio(message.audioUrl);
      onPlay();
    } catch (error) {
      toast({
        title: "Playback failed",
        description: "Failed to play audio",
        variant: "destructive",
      });
    } finally {
      setIsPlaying(false);
    }
  };

  const messageAnimation = {
    initial: { opacity: 0, y: 20, scale: 0.95 },
    animate: { opacity: 1, y: 0, scale: 1 },
    transition: { duration: 0.3, ease: "easeOut" }
  };

  return (
    <motion.div 
      {...messageAnimation}
      className={`flex items-start space-x-3 ${message.isUser ? 'justify-end' : 'justify-start'}`}
      data-testid={`message-${message.id}`}
    >
      {!message.isUser && (
        <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-full flex items-center justify-center flex-shrink-0">
          <Bot className="text-white text-sm" />
        </div>
      )}
      
      <div className={`flex-1 max-w-md ${message.isUser ? 'flex flex-col items-end' : ''}`}>
        <div className={`rounded-2xl px-4 py-3 ${
          message.isUser 
            ? 'bg-primary-500 text-white rounded-tr-none' 
            : 'bg-gray-100 dark:bg-slate-700 text-gray-900 dark:text-white rounded-tl-none'
        }`}>
          <div className={`flex items-center space-x-2 mb-1 ${message.isUser ? 'justify-end' : 'justify-start'}`}>
            <Badge 
              variant={message.isUser ? "secondary" : "outline"}
              className={`text-xs ${message.isUser ? 'bg-white bg-opacity-20 text-white' : ''}`}
            >
              {getLanguageName(message.language)}
            </Badge>
          </div>
          <p className="text-sm">{message.content}</p>
        </div>
        
        <div className={`flex items-center space-x-2 mt-2 ${message.isUser ? 'justify-end' : 'justify-start'}`}>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleCopy}
            className="p-1 h-auto text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
            data-testid={`button-copy-${message.id}`}
          >
            <Copy className="h-3 w-3" />
          </Button>
          
          {message.audioUrl && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handlePlay}
              disabled={isPlaying}
              className="p-1 h-auto text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              data-testid={`button-play-${message.id}`}
            >
              <Play className={`h-3 w-3 ${isPlaying ? 'animate-pulse' : ''}`} />
            </Button>
          )}
        </div>
      </div>

      {message.isUser && (
        <div className="w-8 h-8 bg-primary-500 rounded-full flex items-center justify-center flex-shrink-0">
          <User className="text-white text-sm" />
        </div>
      )}
    </motion.div>
  );
}
