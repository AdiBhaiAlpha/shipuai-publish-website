export interface User {
  userId: string;
  email: string;
  name: string;
  role: 'USER' | 'SUPER_ADMIN';
  createdAt: number;
  updatedAt: number;
}

export interface UserPreferences {
  userId: string;
  theme: 'light' | 'dark' | 'system';
  defaultModel: string;
  temperature: number;
  maxTokens: number;
  customSystemPrompt: string;
  autoMemoryEnabled: boolean;
  updatedAt: number;
}

export interface Conversation {
  conversationId: string;
  userId: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  isPinned: boolean;
  isArchived: boolean;
}

export interface Message {
  messageId: string;
  conversationId: string;
  userId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt: number;
  tokenCount: number;
}

export interface UserMemory {
  memoryId: string;
  userId: string;
  fact: string;
  category: string;
  sourceMessageId?: string | null;
  createdAt: number;
  updatedAt: number;
}

export type SearchMatchType = 'TITLE' | 'MESSAGE_USER' | 'MESSAGE_ASSISTANT' | 'MEMORY';

export interface ChatSearchResult {
  conversationId: string;
  conversationTitle: string;
  matchedMessageId?: string | null;
  matchedRole?: string | null;
  snippetText: string;
  matchType: SearchMatchType;
  timestamp: number;
}

export interface QueuedPrompt {
  id: string;
  text: string;
  isSteer: boolean;
  createdAt: number;
}

export type GenerationStatus =
  | 'IDLE'
  | 'CONNECTING'
  | 'STREAMING'
  | 'COMPLETED'
  | 'USER_CANCELLED'
  | 'NETWORK_ERROR'
  | 'TIMEOUT'
  | 'API_ERROR'
  | 'PARSING_ERROR'
  | 'UNKNOWN_ERROR';

export interface GenerationState {
  generationId: string;
  status: GenerationStatus;
  conversationId?: string | null;
  errorMessage?: string | null;
  isRetryable: boolean;
}

export interface AdminSystemPrompt {
  promptId: string;
  content: string;
  version: number;
  updatedAt: number;
  updatedBy: string;
}

export interface KnowledgeEntry {
  knowledgeId: string;
  title: string;
  content: string;
  category: string;
  tags: string;
  status: 'ENABLED' | 'DISABLED';
  updatedAt: number;
}

export interface AuditLogEntry {
  logId: string;
  action: string;
  details: string;
  userEmail: string;
  timestamp: number;
}

export const SUPER_ADMIN_EMAIL = 'chitronbhattacharjee@gmail.com';
export const APK_DOWNLOAD_URL = '/downloads/shipuai.apk';
export const APK_FILE_NAME = 'ShiPuAI.apk';
