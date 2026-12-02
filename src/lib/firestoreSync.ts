import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe
} from 'firebase/firestore';
import { type FirebaseUser, auth, db } from './firebase';
import {
  type Conversation,
  type Message,
  type User,
  type UserMemory,
  type UserPreferences,
  SUPER_ADMIN_EMAIL
} from '../types/models';

function sanitizeId(rawId: string): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  return cleaned || `id_${Date.now()}`;
}

export function generateEntityId(prefix: 'conv' | 'msg' | 'mem'): string {
  const random =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 14).padEnd(12, '0');
  return `${prefix}_${random}`;
}

function requireUserId(expectedUserId?: string): string {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('User must be signed in with Google before accessing Firestore.');
  }
  if (expectedUserId && uid !== expectedUserId) {
    throw new Error('Signed-in user changed; refusing cross-user Firestore operation.');
  }
  return uid;
}

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) {
    return val.toMillis();
  }
  if (typeof val === 'number' && Number.isFinite(val)) {
    return val;
  }
  return Date.now();
}

export async function syncUserProfile(firebaseUser: FirebaseUser): Promise<User> {
  const uid = requireUserId(firebaseUser.uid);
  const docRef = doc(db, 'users', uid);
  const existingSnap = await getDoc(docRef);

  const cleanEmail = (firebaseUser.email || 'user@shipu.ai')
    .trim()
    .toLowerCase()
    .slice(0, 254);
  const cleanName =
    (firebaseUser.displayName || cleanEmail.split('@')[0] || 'User').trim().slice(0, 120) ||
    'User';
  const assignedRole: 'USER' | 'SUPER_ADMIN' =
    cleanEmail === SUPER_ADMIN_EMAIL && firebaseUser.emailVerified ? 'SUPER_ADMIN' : 'USER';

  if (!existingSnap.exists()) {
    await setDoc(docRef, {
      userId: uid,
      email: cleanEmail,
      name: cleanName,
      role: assignedRole,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    const now = Date.now();
    return {
      userId: uid,
      email: cleanEmail,
      name: cleanName,
      role: assignedRole,
      createdAt: now,
      updatedAt: now
    };
  } else {
    const data = existingSnap.data();
    await updateDoc(docRef, {
      name: cleanName,
      email: cleanEmail,
      updatedAt: serverTimestamp()
    });
    return {
      userId: uid,
      email: cleanEmail,
      name: cleanName,
      role: data.role === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : 'USER',
      createdAt: toMillis(data.createdAt),
      updatedAt: Date.now()
    };
  }
}

export function observeConversations(
  userId: string,
  onData: (conversations: Conversation[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const uid = requireUserId(userId);
  const colRef = collection(db, 'users', uid, 'conversations');
  return onSnapshot(
    colRef,
    (snapshot) => {
      const list: Conversation[] = snapshot.docs
        .map((d) => {
          const data = d.data({ serverTimestamps: 'estimate' });
          return {
            conversationId: d.id,
            userId: typeof data.userId === 'string' ? data.userId : uid,
            title: typeof data.title === 'string' && data.title.trim() ? data.title : 'New Chat',
            isPinned: Boolean(data.pinned),
            isArchived: Boolean(data.archived),
            createdAt: toMillis(data.createdAt),
            updatedAt: toMillis(data.updatedAt)
          };
        })
        .sort((a, b) => {
          if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
          return b.updatedAt - a.updatedAt;
        });
      onData(list);
    },
    (err) => onError?.(err)
  );
}

export function observeMessages(
  userId: string,
  onData: (messages: Message[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const uid = requireUserId(userId);
  const colRef = collection(db, 'users', uid, 'messages');
  return onSnapshot(
    colRef,
    (snapshot) => {
      const list: Message[] = snapshot.docs
        .map((d) => {
          const data = d.data({ serverTimestamps: 'estimate' });
          const rawRole = data.role;
          const role: 'user' | 'assistant' | 'system' =
            rawRole === 'assistant' || rawRole === 'system' ? rawRole : 'user';
          return {
            messageId: d.id,
            conversationId: typeof data.conversationId === 'string' ? data.conversationId : '',
            userId: typeof data.userId === 'string' ? data.userId : uid,
            role,
            content: typeof data.content === 'string' ? data.content : '',
            tokenCount: typeof data.tokenCount === 'number' ? Math.max(0, data.tokenCount) : 0,
            createdAt: toMillis(data.createdAt)
          };
        })
        .sort((a, b) => a.createdAt - b.createdAt);
      onData(list);
    },
    (err) => onError?.(err)
  );
}

export function observeMemories(
  userId: string,
  onData: (memories: UserMemory[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const uid = requireUserId(userId);
  const colRef = collection(db, 'users', uid, 'memories');
  return onSnapshot(
    colRef,
    (snapshot) => {
      const list: UserMemory[] = snapshot.docs
        .map((d) => {
          const data = d.data({ serverTimestamps: 'estimate' });
          return {
            memoryId: d.id,
            userId: typeof data.userId === 'string' ? data.userId : uid,
            fact: typeof data.fact === 'string' ? data.fact : '',
            category:
              typeof data.category === 'string' && data.category.trim()
                ? data.category
                : 'general',
            sourceMessageId:
              typeof data.sourceMessageId === 'string' ? data.sourceMessageId : null,
            createdAt: toMillis(data.createdAt),
            updatedAt: toMillis(data.updatedAt)
          };
        })
        .sort((a, b) => b.updatedAt - a.updatedAt);
      onData(list);
    },
    (err) => onError?.(err)
  );
}

export function observePreferences(
  userId: string,
  onData: (prefs: UserPreferences) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const uid = requireUserId(userId);
  const docRef = doc(db, 'users', uid, 'preferences', 'default');
  return onSnapshot(
    docRef,
    (snap) => {
      if (!snap.exists()) {
        onData({
          userId: uid,
          theme: 'dark',
          defaultModel: 'openrouter/free',
          temperature: 0.7,
          maxTokens: 2048,
          customSystemPrompt: '',
          autoMemoryEnabled: true,
          updatedAt: Date.now()
        });
        return;
      }
      const data = snap.data({ serverTimestamps: 'estimate' });
      const theme: 'light' | 'dark' | 'system' =
        data.theme === 'light' || data.theme === 'system' ? data.theme : 'dark';
      onData({
        userId: uid,
        theme,
        defaultModel:
          typeof data.defaultModel === 'string' && data.defaultModel.trim()
            ? data.defaultModel
            : 'openrouter/free',
        temperature: typeof data.temperature === 'number' ? data.temperature : 0.7,
        maxTokens:
          typeof data.maxTokens === 'number'
            ? Math.min(32768, Math.max(64, Math.floor(data.maxTokens)))
            : 2048,
        customSystemPrompt:
          typeof data.customSystemPrompt === 'string' ? data.customSystemPrompt : '',
        autoMemoryEnabled:
          typeof data.autoMemoryEnabled === 'boolean' ? data.autoMemoryEnabled : true,
        updatedAt: toMillis(data.updatedAt)
      });
    },
    (err) => onError?.(err)
  );
}

export async function upsertConversation(
  userId: string,
  conversation: Conversation
): Promise<void> {
  const uid = requireUserId(userId);
  const convId = sanitizeId(conversation.conversationId);
  const docRef = doc(db, 'users', uid, 'conversations', convId);
  const cleanTitle = conversation.title.trim().slice(0, 200) || 'New Chat';
  const existing = await getDoc(docRef);

  if (!existing.exists()) {
    await setDoc(docRef, {
      userId: uid,
      title: cleanTitle,
      pinned: Boolean(conversation.isPinned),
      archived: Boolean(conversation.isArchived),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
  } else {
    await updateDoc(docRef, {
      title: cleanTitle,
      pinned: Boolean(conversation.isPinned),
      archived: Boolean(conversation.isArchived),
      updatedAt: serverTimestamp()
    });
  }
}

export async function deleteConversationCloud(
  userId: string,
  conversationId: string
): Promise<void> {
  const uid = requireUserId(userId);
  const convId = sanitizeId(conversationId);
  const msgsQuery = query(
    collection(db, 'users', uid, 'messages'),
    where('conversationId', '==', convId)
  );
  const msgsSnap = await getDocs(msgsQuery);

  const batch = writeBatch(db);
  for (const msgDoc of msgsSnap.docs) {
    batch.delete(msgDoc.ref);
  }
  batch.delete(doc(db, 'users', uid, 'conversations', convId));
  await batch.commit();
}

export async function upsertMessage(userId: string, message: Message): Promise<void> {
  const uid = requireUserId(userId);
  const msgId = sanitizeId(message.messageId);
  const convId = sanitizeId(message.conversationId);
  const docRef = doc(db, 'users', uid, 'messages', msgId);

  const cleanRole: 'user' | 'assistant' | 'system' =
    message.role === 'assistant' || message.role === 'system' ? message.role : 'user';
  const cleanContent = message.content.slice(0, 50000);
  const cleanTokenCount = Math.min(1_000_000, Math.max(0, Math.floor(message.tokenCount || 0)));

  const existing = await getDoc(docRef);
  if (!existing.exists()) {
    await setDoc(docRef, {
      userId: uid,
      conversationId: convId,
      role: cleanRole,
      content: cleanContent,
      tokenCount: cleanTokenCount,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
  } else {
    await updateDoc(docRef, {
      content: cleanContent,
      tokenCount: cleanTokenCount,
      updatedAt: serverTimestamp()
    });
  }
}

export async function upsertMemory(userId: string, memory: UserMemory): Promise<void> {
  const uid = requireUserId(userId);
  const memId = sanitizeId(memory.memoryId);
  const cleanFact = memory.fact.trim().slice(0, 1000);
  if (!cleanFact) return;
  const cleanCategory = memory.category.trim().slice(0, 50) || 'general';
  const cleanSourceMsgId = memory.sourceMessageId?.trim()
    ? sanitizeId(memory.sourceMessageId)
    : undefined;

  const docRef = doc(db, 'users', uid, 'memories', memId);
  const existing = await getDoc(docRef);

  if (!existing.exists()) {
    const payload: Record<string, unknown> = {
      userId: uid,
      fact: cleanFact,
      category: cleanCategory,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };
    if (cleanSourceMsgId) {
      payload.sourceMessageId = cleanSourceMsgId;
    }
    await setDoc(docRef, payload);
  } else {
    const updatePayload: Record<string, unknown> = {
      fact: cleanFact,
      category: cleanCategory,
      updatedAt: serverTimestamp()
    };
    if (cleanSourceMsgId) {
      updatePayload.sourceMessageId = cleanSourceMsgId;
    }
    await updateDoc(docRef, updatePayload);
  }
}

export async function deleteMemoryCloud(userId: string, memoryId: string): Promise<void> {
  const uid = requireUserId(userId);
  const memId = sanitizeId(memoryId);
  await deleteDoc(doc(db, 'users', uid, 'memories', memId));
}

export async function clearAllMemoriesCloud(
  userId: string,
  memories: UserMemory[]
): Promise<void> {
  const uid = requireUserId(userId);
  const chunks: UserMemory[][] = [];
  for (let i = 0; i < memories.length; i += 400) {
    chunks.push(memories.slice(i, i + 400));
  }
  for (const chunk of chunks) {
    const batch = writeBatch(db);
    for (const mem of chunk) {
      batch.delete(doc(db, 'users', uid, 'memories', sanitizeId(mem.memoryId)));
    }
    await batch.commit();
  }
}

export async function upsertPreferences(
  userId: string,
  prefs: UserPreferences
): Promise<void> {
  const uid = requireUserId(userId);
  const docRef = doc(db, 'users', uid, 'preferences', 'default');

  const cleanTheme =
    prefs.theme === 'light' || prefs.theme === 'dark' || prefs.theme === 'system'
      ? prefs.theme
      : 'dark';
  const cleanModel = prefs.defaultModel.trim().slice(0, 120) || 'openrouter/free';
  const cleanTemp = Math.min(2.0, Math.max(0.0, Number(prefs.temperature) || 0.7));
  const cleanMaxTokens = Math.min(32768, Math.max(64, Math.floor(prefs.maxTokens || 2048)));
  const cleanPrompt = (prefs.customSystemPrompt || '').slice(0, 4000);

  const existing = await getDoc(docRef);
  if (!existing.exists()) {
    await setDoc(docRef, {
      userId: uid,
      theme: cleanTheme,
      defaultModel: cleanModel,
      temperature: cleanTemp,
      maxTokens: cleanMaxTokens,
      customSystemPrompt: cleanPrompt,
      autoMemoryEnabled: Boolean(prefs.autoMemoryEnabled),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
  } else {
    await updateDoc(docRef, {
      theme: cleanTheme,
      defaultModel: cleanModel,
      temperature: cleanTemp,
      maxTokens: cleanMaxTokens,
      customSystemPrompt: cleanPrompt,
      autoMemoryEnabled: Boolean(prefs.autoMemoryEnabled),
      updatedAt: serverTimestamp()
    });
  }
}

export async function deleteAllUserCloudData(userId: string): Promise<void> {
  const uid = requireUserId(userId);
  const subcollections = ['messages', 'conversations', 'memories', 'preferences'] as const;

  for (const sub of subcollections) {
    const snap = await getDocs(collection(db, 'users', uid, sub));
    const docs = snap.docs;
    for (let i = 0; i < docs.length; i += 400) {
      const batch = writeBatch(db);
      docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
  }
  await deleteDoc(doc(db, 'users', uid));
}
