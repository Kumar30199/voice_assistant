export async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to convert blob to base64'));
      }
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export async function base64ToBlob(base64Data: string): Promise<Blob> {
  const response = await fetch(base64Data);
  return response.blob();
}

export function playAudio(audioData: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const audio = new Audio(audioData);
    
    audio.onended = () => resolve();
    audio.onerror = () => reject(new Error('Failed to play audio'));
    
    audio.play().catch(reject);
  });
}

export function getLanguageName(code: string): string {
  const languageNames: Record<string, string> = {
    'en': 'English',
    'hi': 'हिन्दी',
    'pa': 'ਪੰਜਾਬੀ',
    'auto': 'Auto',
  };
  
  return languageNames[code] || code.toUpperCase();
}

export function getLanguageFlag(code: string): string {
  const flags: Record<string, string> = {
    'en': '🇺🇸',
    'hi': '🇮🇳',
    'pa': '🇮🇳',
    'auto': '🌐',
  };
  
  return flags[code] || '🌐';
}
