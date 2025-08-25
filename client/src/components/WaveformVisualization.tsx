import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { AudioVisualizationData } from '@/types';

interface WaveformVisualizationProps {
  data: AudioVisualizationData | null;
  isActive: boolean;
}

export function WaveformVisualization({ data, isActive }: WaveformVisualizationProps) {
  if (!isActive) return null;

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      className="flex items-center space-x-1 bg-gray-100 dark:bg-slate-700 rounded-full px-4 py-2"
    >
      {Array.from({ length: 7 }, (_, i) => (
        <WaveBar key={i} index={i} volume={data?.volume || 0} />
      ))}
    </motion.div>
  );
}

function WaveBar({ index, volume }: { index: number; volume: number }) {
  const height = Math.max(20, Math.min(40, 20 + volume * 20));
  
  return (
    <motion.div
      className="w-1 bg-primary-500 rounded-full"
      animate={{
        height: `${height}px`,
      }}
      transition={{
        duration: 0.1,
        delay: index * 0.05,
        ease: "easeInOut",
      }}
      style={{ minHeight: '20px' }}
    />
  );
}
