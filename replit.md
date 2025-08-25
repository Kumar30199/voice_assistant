# Vaanee - Multilingual Voice Assistant

## Overview

Vaanee is a premium multilingual voice assistant application that supports English, Hindi, and Punjabi languages. Built with React and Node.js, it leverages free Hugging Face AI models to provide comprehensive voice interaction capabilities including speech-to-text, text-to-speech, language detection, and AI-powered conversations. The application features a modern, responsive interface with real-time audio visualization and customizable user preferences.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript for type safety and modern development patterns
- **Styling**: Tailwind CSS with shadcn/ui components for consistent, professional UI design
- **Animation**: Framer Motion for smooth transitions and interactive feedback
- **State Management**: TanStack Query for server state management and caching
- **Audio Processing**: Web Audio API for voice recording, visualization, and playback
- **Routing**: Wouter for lightweight client-side routing
- **Storage**: Local storage for user preferences and settings persistence

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript for consistent type safety across the stack
- **File Handling**: Multer middleware for audio file uploads and processing
- **Validation**: Zod schemas for request/response validation and type inference
- **Storage**: In-memory storage implementation with interface for future database integration
- **API Design**: RESTful endpoints for ASR, chat, and TTS operations

### AI Model Integration
- **Speech Recognition**: Systran/faster-whisper-medium model via Hugging Face Inference API
- **Language Detection**: Facebook FastText model for automatic language identification
- **Conversational AI**: HuggingFaceH4/zephyr-7b-beta for multilingual chat responses
- **Text-to-Speech**: Facebook MMS-TTS models (separate models for English, Hindi, and Punjabi)
- **Error Handling**: Fallback mechanisms ensure graceful degradation when AI services are unavailable

### Data Flow and Processing
- **Audio Pipeline**: Client records audio → converts to base64 → server processes with Whisper → returns transcription
- **Chat Pipeline**: User input → language detection → conversation context → LLM processing → response generation
- **TTS Pipeline**: Text response → language-specific TTS model → audio generation → client playback
- **Real-time Features**: Live waveform visualization during recording, processing states, and smooth UI transitions

### Configuration and Build System
- **Build Tool**: Vite for fast development and optimized production builds
- **Database ORM**: Drizzle with PostgreSQL configuration (prepared for future database integration)
- **Styling**: PostCSS with Tailwind CSS for utility-first styling approach
- **Type Checking**: Shared TypeScript configuration across client and server
- **Path Aliases**: Configured for clean imports and better code organization

## External Dependencies

### AI Services
- **Hugging Face Inference API**: Primary service for all AI model interactions
  - Speech-to-text processing via Whisper model
  - Language detection using FastText
  - Conversational AI through Zephyr model
  - Text-to-speech generation with MMS models
- **Authentication**: API key-based authentication stored in environment variables

### UI and Animation Libraries
- **Radix UI**: Comprehensive set of accessible, unstyled UI primitives
- **Framer Motion**: Production-ready motion library for React animations
- **Lucide React**: Consistent icon set for UI elements
- **React Hook Form**: Form handling with Zod validation integration

### Development and Build Tools
- **TypeScript**: Type safety across the entire application stack
- **ESBuild**: Fast bundling for server-side code in production
- **Tailwind CSS**: Utility-first CSS framework with custom design system
- **PostCSS**: CSS processing with Tailwind and Autoprefixer plugins

### Audio and Media Processing
- **Web Audio API**: Native browser APIs for audio recording and visualization
- **MediaRecorder API**: Browser-native audio recording capabilities
- **Base64 Encoding**: Audio data transmission format between client and server

### Database and Storage
- **Neon Database**: PostgreSQL-compatible serverless database (configured but not actively used)
- **Drizzle ORM**: Type-safe database operations with PostgreSQL dialect
- **In-Memory Storage**: Current implementation for development and testing

The architecture prioritizes modularity, type safety, and user experience while maintaining flexibility for future enhancements and database integration.