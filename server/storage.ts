import { type Message, type UserPreferences } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Conversation history
  saveMessage(message: Message): Promise<Message>;
  getConversationHistory(limit?: number): Promise<Message[]>;
  
  // User preferences  
  saveUserPreferences(preferences: UserPreferences): Promise<UserPreferences>;
  getUserPreferences(): Promise<UserPreferences | undefined>;
}

export class MemStorage implements IStorage {
  private messages: Map<string, Message>;
  private preferences: UserPreferences | undefined;

  constructor() {
    this.messages = new Map();
    this.preferences = undefined;
  }

  async saveMessage(message: Message): Promise<Message> {
    const messageWithId = {
      ...message,
      id: message.id || randomUUID(),
    };
    this.messages.set(messageWithId.id, messageWithId);
    return messageWithId;
  }

  async getConversationHistory(limit: number = 50): Promise<Message[]> {
    const messages = Array.from(this.messages.values())
      .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime())
      .slice(-limit);
    return messages;
  }

  async saveUserPreferences(preferences: UserPreferences): Promise<UserPreferences> {
    this.preferences = preferences;
    return preferences;
  }

  async getUserPreferences(): Promise<UserPreferences | undefined> {
    return this.preferences;
  }
}

export const storage = new MemStorage();
