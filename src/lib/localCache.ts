import {
  type AdminSystemPrompt,
  type AuditLogEntry,
  type ChatSearchResult,
  type Conversation,
  type KnowledgeEntry,
  type Message,
  type User,
  type UserMemory,
  type UserPreferences
} from '../types/models';

const KEY_PREFIX = 'shipu_ai_web_v1';

export interface CachedUserWorkspace {
  user?: User;
  conversations: Conversation[];
  messages: Message[];
  memories: UserMemory[];
  preferences?: UserPreferences;
  activeConversationId?: string | null;
  draftPrompt?: string;
}

export function loadWorkspaceCache(userId: string): CachedUserWorkspace {
  try {
    const raw = localStorage.getItem(`${KEY_PREFIX}:workspace:${userId}`);
    if (!raw) {
      return { conversations: [], messages: [], memories: [] };
    }
    const parsed = JSON.parse(raw) as CachedUserWorkspace;
    return {
      user: parsed.user,
      conversations: Array.isArray(parsed.conversations) ? parsed.conversations : [],
      messages: Array.isArray(parsed.messages) ? parsed.messages : [],
      memories: Array.isArray(parsed.memories) ? parsed.memories : [],
      preferences: parsed.preferences,
      activeConversationId: parsed.activeConversationId ?? null,
      draftPrompt: parsed.draftPrompt ?? ''
    };
  } catch {
    return { conversations: [], messages: [], memories: [] };
  }
}

export function saveWorkspaceCache(userId: string, data: Partial<CachedUserWorkspace>): void {
  try {
    const existing = loadWorkspaceCache(userId);
    const merged: CachedUserWorkspace = {
      ...existing,
      ...data
    };
    localStorage.setItem(`${KEY_PREFIX}:workspace:${userId}`, JSON.stringify(merged));
  } catch {
    // ignore quota errors
  }
}

export function clearWorkspaceCache(userId: string): void {
  try {
    localStorage.removeItem(`${KEY_PREFIX}:workspace:${userId}`);
  } catch {
    // ignore
  }
}

export interface AdminStorageState {
  systemPrompt: AdminSystemPrompt;
  knowledgeList: KnowledgeEntry[];
  auditLogs: AuditLogEntry[];
  customApiKey: string;
}

export function loadAdminState(): AdminStorageState {
  try {
    const raw = localStorage.getItem(`${KEY_PREFIX}:admin`);
    if (raw) {
      return JSON.parse(raw) as AdminStorageState;
    }
  } catch {
    // fallback
  }
  return {
    systemPrompt: {
      promptId: 'core_v1',
      content:
        'You are ShiPu AI, an empathetic, highly intelligent personal AI assistant. Always structure answers with clear Markdown headings, lists, blockquotes, and code blocks. You adhere strictly to safety, ethics, and truthfulness guidelines.',
      version: 1,
      updatedAt: Date.now(),
      updatedBy: 'System'
    },
    knowledgeList: [],
    auditLogs: [],
    customApiKey: ''
  };
}

export function saveAdminState(state: AdminStorageState): void {
  try {
    localStorage.setItem(`${KEY_PREFIX}:admin`, JSON.stringify(state));
  } catch {
    // ignore
  }
}

function extractSnippet(content: string, query: string, maxLen = 120): string {
  const idx = content.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return content.slice(0, maxLen);
  const start = Math.max(0, idx - 30);
  const end = Math.min(content.length, idx + query.length + 50);
  const prefix = start > 0 ? '...' : '';
  const suffix = end < content.length ? '...' : '';
  return prefix + content.slice(start, end).replace(/\n/g, ' ') + suffix;
}

export function searchConversationalContent(
  rawQuery: string,
  conversations: Conversation[],
  messages: Message[],
  memories: UserMemory[]
): ChatSearchResult[] {
  const query = rawQuery.trim();
  if (!query) return [];
  const lower = query.toLowerCase();

  const convMap = new Map(conversations.map((c) => [c.conversationId, c]));
  const results: ChatSearchResult[] = [];
  const seen = new Set<string>();

  for (const conv of conversations) {
    if (conv.title.toLowerCase().includes(lower)) {
      const key = `conv_${conv.conversationId}`;
      if (!seen.has(key)) {
        seen.add(key);
        results.push({
          conversationId: conv.conversationId,
          conversationTitle: conv.title,
          snippetText: conv.title,
          matchType: 'TITLE',
          timestamp: conv.updatedAt
        });
      }
    }
  }

  for (const msg of messages) {
    if (msg.content.toLowerCase().includes(lower)) {
      const key = `msg_${msg.messageId}`;
      if (!seen.has(key)) {
        seen.add(key);
        const conv = convMap.get(msg.conversationId);
        results.push({
          conversationId: msg.conversationId,
          conversationTitle: conv?.title || 'Chat',
          matchedMessageId: msg.messageId,
          matchedRole: msg.role,
          snippetText: extractSnippet(msg.content, query),
          matchType: msg.role === 'user' ? 'MESSAGE_USER' : 'MESSAGE_ASSISTANT',
          timestamp: msg.createdAt
        });
      }
    }
  }

  for (const mem of memories) {
    if (mem.fact.toLowerCase().includes(lower)) {
      const key = `mem_${mem.memoryId}`;
      if (!seen.has(key)) {
        seen.add(key);
        results.push({
          conversationId: '',
          conversationTitle: `Memory (${mem.category})`,
          snippetText: mem.fact,
          matchType: 'MEMORY',
          timestamp: mem.createdAt
        });
      }
    }
  }

  return results.sort((a, b) => b.timestamp - a.timestamp);
}
