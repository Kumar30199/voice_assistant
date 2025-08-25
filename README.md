# Vaanee - Multilingual Voice Assistant

A premium multilingual voice assistant that understands and speaks English, Hindi, and Punjabi languages, built with React, Node.js, and free Hugging Face AI models.

## Features

### 🎤 Voice Capabilities
- **Speech-to-Text**: Real-time voice transcription using Systran/faster-whisper-medium
- **Text-to-Speech**: Natural speech synthesis in English, Hindi, and Punjabi
- **Language Detection**: Automatic language identification using Facebook FastText
- **Live Waveform**: Real-time audio visualization during recording

### 🧠 AI-Powered Conversations
- **Multilingual LLM**: Powered by HuggingFaceH4/zephyr-7b-beta
- **Context Awareness**: Maintains conversation history
- **Language Consistency**: Responds in the user's preferred language
- **Always Responsive**: Fallback mechanisms ensure no silent failures

### 🎨 Premium Interface
- **Modern Design**: Clean, professional UI with Tailwind CSS
- **Smooth Animations**: Powered by Framer Motion
- **Dark/Light Theme**: Automatic theme switching with user preference
- **Responsive Layout**: Works on desktop and mobile devices
- **Real-time Feedback**: Live recording indicators and processing states

### ⚙️ Customization Options
- **Language Modes**: Auto-detect or force specific languages (EN/HI/PA)
- **Input Methods**: Voice or text input options
- **TTS Speed Control**: Adjustable speech synthesis speed
- **Persistent Settings**: User preferences saved locally

## Technology Stack

### Frontend
- **React 18** with TypeScript
- **Tailwind CSS** for styling
- **Framer Motion** for animations
- **Radix UI** components via shadcn/ui
- **Web Audio API** for voice recording and visualization
- **TanStack Query** for API state management

### Backend
- **Node.js** with Express
- **TypeScript** for type safety
- **Multer** for file upload handling
- **Zod** for request validation

### AI Models (Free Hugging Face)
- **ASR**: `Systran/faster-whisper-medium`
- **Language Detection**: `facebook/fasttext-language-identification`
- **Chat/LLM**: `HuggingFaceH4/zephyr-7b-beta`
- **TTS**: `facebook/mms-tts-eng/hin/pan`

## Setup and Installation

### Prerequisites
- Node.js 18+ installed
- Free Hugging Face account and API token

### Installation Steps

1. **Clone the repository** (or extract the provided files)
```bash
git clone <repository-url>
cd vaanee-voice-assistant
