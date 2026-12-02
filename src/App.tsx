import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, Download, Menu, Moon, Plus, Smartphone, Sun, X } from 'lucide-react';
import {
  APK_DOWNLOAD_URL,
  APK_FILE_NAME,
  type ChatSearchResult,
  type Conversation,
  type GenerationState,
  type KnowledgeEntry,
  type Message,
  type QueuedPrompt,
  type User,
  type UserMemory,
  type UserPreferences
} from './types/models';
import {
  auth,
  onAuthStateChanged,
  resolveRedirectSignIn,
  signInWithGoogle,
  signOutFirebase
} from './lib/firebase';
import {
  clearAllMemoriesCloud,
  deleteAllUserCloudData,
  deleteConversationCloud,
  deleteMemoryCloud,
  generateEntityId,
  observeConversations,
  observeMemories,
  observeMessages,
  observePreferences,
  syncUserProfile,
  upsertConversation,
  upsertMemory,
  upsertMessage,
  upsertPreferences
} from './lib/firestoreSync';
import {
  type AdminStorageState,
  clearWorkspaceCache,
  loadAdminState,
  loadWorkspaceCache,
  saveAdminState,
  saveWorkspaceCache,
  searchConversationalContent
} from './lib/localCache';
import { extractMemoriesFromMessage } from './lib/memoryExtractor';
import { streamAssistantCompletion } from './lib/openRouterStream';
import { SplashScreen } from './components/SplashScreen';
import { AuthScreen } from './components/AuthScreen';
import { MorphyCmykBackdrop } from './components/MorphyCmykBackdrop';
import { SidebarDrawerContent } from './components/SidebarDrawerContent';
import {
  ChatInputBar,
  ChatMessageItem,
  EmptyChatView,
  StreamingMessageItem
} from './components/ChatComponents';
import { MemoryManagerDialog } from './components/MemoryManagerDialog';
import { SettingsScreen } from './components/SettingsScreen';
import { AdminDashboardScreen } from './components/AdminDashboardScreen';

function createDefaultPreferences(userId: string): UserPreferences {
  return {
    userId,
    theme: 'dark',
    defaultModel: 'openrouter/free',
    temperature: 0.7,
    maxTokens: 2048,
    customSystemPrompt: '',
    autoMemoryEnabled: true,
    updatedAt: Date.now()
  };
}

export function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [allMessages, setAllMessages] = useState<Message[]>([]);
  const [memories, setMemories] = useState<UserMemory[]>([]);
  const [preferences, setPreferences] = useState<UserPreferences>(createDefaultPreferences(''));

  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [draftPrompt, setDraftPrompt] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [highlightedMessageId, setHighlightedMessageId] = useState<string | null>(null);

  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingChunk, setStreamingChunk] = useState('');
  const [generationState, setGenerationState] = useState<GenerationState>({
    generationId: '',
    status: 'IDLE',
    isRetryable: false
  });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [queuedPrompts, setQueuedPrompts] = useState<QueuedPrompt[]>([]);

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [showMemoryModal, setShowMemoryModal] = useState(false);
  const [activeScreen, setActiveScreen] = useState<'chat' | 'settings' | 'admin'>('chat');
  const [adminState, setAdminState] = useState<AdminStorageState>(() => loadAdminState());

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [autoFollow, setAutoFollow] = useState(true);
  const [isNearBottom, setIsNearBottom] = useState(true);

  const messagesViewportRef = useRef<HTMLDivElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const streamingChunkRef = useRef('');
  const isStreamingRef = useRef(false);
  const toastTimerRef = useRef<number | null>(null);
  const unsubListenersRef = useRef<Array<() => void>>([]);

  // Mutable refs for async pipeline
  const currentUserRef = useRef<User | null>(currentUser);
  currentUserRef.current = currentUser;
  const activeConvIdRef = useRef<string | null>(activeConversationId);
  activeConvIdRef.current = activeConversationId;
  const conversationsRef = useRef<Conversation[]>(conversations);
  conversationsRef.current = conversations;
  const allMessagesRef = useRef<Message[]>(allMessages);
  allMessagesRef.current = allMessages;
  const memoriesRef = useRef<UserMemory[]>(memories);
  memoriesRef.current = memories;
  const preferencesRef = useRef<UserPreferences>(preferences);
  preferencesRef.current = preferences;
  const adminStateRef = useRef<AdminStorageState>(adminState);
  adminStateRef.current = adminState;
  const queuedPromptsRef = useRef<QueuedPrompt[]>(queuedPrompts);
  queuedPromptsRef.current = queuedPrompts;

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 2600);
  }, []);

  const isDarkTheme = useMemo(() => {
    if (preferences.theme === 'light') return false;
    if (preferences.theme === 'system') {
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? true;
    }
    return true;
  }, [preferences.theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', isDarkTheme ? 'dark' : 'light');
  }, [isDarkTheme]);

  const stopCloudListeners = useCallback(() => {
    for (const unsub of unsubListenersRef.current) {
      try {
        unsub();
      } catch {
        // ignore
      }
    }
    unsubListenersRef.current = [];
  }, []);

  // Auth + real-time Firestore Sync
  useEffect(() => {
    let mounted = true;
    resolveRedirectSignIn().catch(() => null);

    const unsubAuth = onAuthStateChanged(auth, async (fbUser) => {
      if (!mounted) return;
      stopCloudListeners();

      if (!fbUser) {
        setCurrentUser(null);
        setConversations([]);
        setAllMessages([]);
        setMemories([]);
        setActiveConversationId(null);
        setPreferences(createDefaultPreferences(''));
        setAuthReady(true);
        setAuthLoading(false);
        return;
      }

      const uid = fbUser.uid;
      const cached = loadWorkspaceCache(uid);
      if (cached.user) {
        setCurrentUser(cached.user);
      } else {
        const email = (fbUser.email || 'user@shipu.ai').trim().toLowerCase();
        const name = (fbUser.displayName || email.split('@')[0] || 'User').trim();
        setCurrentUser({
          userId: uid,
          email,
          name,
          role: 'USER',
          createdAt: Date.now(),
          updatedAt: Date.now()
        });
      }
      if (cached.conversations.length > 0) setConversations(cached.conversations);
      if (cached.messages.length > 0) setAllMessages(cached.messages);
      if (cached.memories.length > 0) setMemories(cached.memories);
      if (cached.preferences) setPreferences(cached.preferences);
      if (cached.activeConversationId) setActiveConversationId(cached.activeConversationId);
      if (cached.draftPrompt) setDraftPrompt(cached.draftPrompt);

      try {
        const syncedProfile = await syncUserProfile(fbUser);
        if (!mounted) return;
        setCurrentUser(syncedProfile);
        saveWorkspaceCache(uid, { user: syncedProfile });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Unable to sync profile';
        setAuthError(msg);
      } finally {
        if (mounted) {
          setAuthReady(true);
          setAuthLoading(false);
          setAuthError(null);
        }
      }

      const unsubs = [
        observeConversations(uid, (convs) => {
          setConversations(convs);
          saveWorkspaceCache(uid, { conversations: convs });
          if (!activeConvIdRef.current && convs.length > 0) {
            const firstId = convs[0].conversationId;
            setActiveConversationId(firstId);
            saveWorkspaceCache(uid, { activeConversationId: firstId });
          }
        }),
        observeMessages(uid, (msgs) => {
          setAllMessages(msgs);
          saveWorkspaceCache(uid, { messages: msgs });
        }),
        observeMemories(uid, (mems) => {
          setMemories(mems);
          saveWorkspaceCache(uid, { memories: mems });
        }),
        observePreferences(uid, (prefs) => {
          setPreferences(prefs);
          saveWorkspaceCache(uid, { preferences: prefs });
        })
      ];
      unsubListenersRef.current = unsubs;
    });

    return () => {
      mounted = false;
      unsubAuth();
      stopCloudListeners();
      abortControllerRef.current?.abort();
    };
  }, [stopCloudListeners]);

  const activeConv = useMemo(
    () => conversations.find((c) => c.conversationId === activeConversationId) || null,
    [conversations, activeConversationId]
  );

  const activeMessages = useMemo(() => {
    if (!activeConversationId) return [];
    return allMessages
      .filter((m) => m.conversationId === activeConversationId)
      .sort((a, b) => a.createdAt - b.createdAt);
  }, [allMessages, activeConversationId]);

  const searchResults = useMemo(
    () => searchConversationalContent(searchQuery, conversations, allMessages, memories),
    [searchQuery, conversations, allMessages, memories]
  );

  // Smooth auto-follow scroll
  useEffect(() => {
    const el = messagesViewportRef.current;
    if (!el || !autoFollow) return;
    el.scrollTop = el.scrollHeight;
  }, [activeMessages.length, streamingChunk, isStreaming, autoFollow, activeConversationId]);

  useEffect(() => {
    if (!highlightedMessageId) return;
    const target = document.getElementById(`msg-${highlightedMessageId}`);
    if (target) {
      setAutoFollow(false);
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [highlightedMessageId, activeMessages]);

  const handleViewportScroll = () => {
    const el = messagesViewportRef.current;
    if (!el) return;
    const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const near = distFromBottom < 120;
    setIsNearBottom(near);
    if (near) {
      setAutoFollow(true);
    } else if (isStreamingRef.current) {
      setAutoFollow(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        setAuthError('Google sign-in was canceled.');
      } else if (code === 'auth/unauthorized-domain') {
        setAuthError(
          'This domain is not yet authorized in Firebase Console (Authentication → Settings → Authorized domains).'
        );
      } else {
        setAuthError(err instanceof Error ? err.message : 'Unable to sign in with Google.');
      }
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    abortControllerRef.current?.abort();
    isStreamingRef.current = false;
    setIsStreaming(false);
    streamingChunkRef.current = '';
    setStreamingChunk('');
    stopCloudListeners();
    setActiveScreen('chat');
    setMobileDrawerOpen(false);
    await signOutFirebase();
  };

  const handleDeleteAccount = async () => {
    const user = currentUserRef.current;
    if (!user) return;
    try {
      abortControllerRef.current?.abort();
      stopCloudListeners();
      await deleteAllUserCloudData(user.userId);
      clearWorkspaceCache(user.userId);
      setActiveScreen('chat');
      await signOutFirebase();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to delete account data');
    }
  };

  const updateDraftPrompt = (val: string) => {
    setDraftPrompt(val);
    const uid = currentUserRef.current?.userId;
    if (uid) {
      saveWorkspaceCache(uid, { draftPrompt: val });
    }
  };

  const toggleTheme = async () => {
    const user = currentUserRef.current;
    if (!user) return;
    const nextTheme: 'dark' | 'light' = isDarkTheme ? 'light' : 'dark';
    const nextPrefs: UserPreferences = {
      ...preferencesRef.current,
      userId: user.userId,
      theme: nextTheme,
      updatedAt: Date.now()
    };
    setPreferences(nextPrefs);
    saveWorkspaceCache(user.userId, { preferences: nextPrefs });
    await upsertPreferences(user.userId, nextPrefs).catch(() => {});
  };

  const handleSavePreferences = async (nextPrefs: UserPreferences) => {
    const user = currentUserRef.current;
    if (!user) return;
    const stamped = { ...nextPrefs, userId: user.userId, updatedAt: Date.now() };
    setPreferences(stamped);
    saveWorkspaceCache(user.userId, { preferences: stamped });
    await upsertPreferences(user.userId, stamped).catch(() => {});
  };

  const runStreamForPrompt = useCallback(
    async (options: {
      convId: string;
      historyMessages: Message[];
      promptText: string;
      skipUserMessageSave?: boolean;
    }) => {
      const user = currentUserRef.current;
      if (!user) return;
      const { convId, historyMessages, promptText, skipUserMessageSave } = options;

      const trimmed = promptText.trim();
      if (!trimmed) return;

      let targetConv = conversationsRef.current.find((c) => c.conversationId === convId);
      const now = Date.now();
      if (!targetConv) {
        const autoTitle = trimmed.slice(0, 30) + (trimmed.length > 30 ? '...' : '');
        targetConv = {
          conversationId: convId,
          userId: user.userId,
          title: autoTitle,
          createdAt: now,
          updatedAt: now,
          isPinned: false,
          isArchived: false
        };
        const updatedConvs = [targetConv, ...conversationsRef.current];
        setConversations(updatedConvs);
        setActiveConversationId(convId);
        saveWorkspaceCache(user.userId, {
          conversations: updatedConvs,
          activeConversationId: convId
        });
        await upsertConversation(user.userId, targetConv).catch(() => {});
      }

      if (!skipUserMessageSave) {
        const userMsg: Message = {
          messageId: generateEntityId('msg'),
          conversationId: convId,
          userId: user.userId,
          role: 'user',
          content: trimmed,
          createdAt: now,
          tokenCount: 0
        };
        const nextMsgs = [...allMessagesRef.current, userMsg];
        setAllMessages(nextMsgs);
        saveWorkspaceCache(user.userId, { messages: nextMsgs });
        await upsertMessage(user.userId, userMsg).catch(() => {});

        const updatedConv: Conversation = {
          ...targetConv,
          title:
            targetConv.title === 'New Chat' || targetConv.title === 'ShiPu AI'
              ? trimmed.slice(0, 30) + (trimmed.length > 30 ? '...' : '')
              : targetConv.title,
          updatedAt: now
        };
        await upsertConversation(user.userId, updatedConv).catch(() => {});

        if (preferencesRef.current.autoMemoryEnabled) {
          const extracted = extractMemoriesFromMessage(
            user.userId,
            trimmed,
            memoriesRef.current,
            userMsg.messageId
          );
          for (const mem of extracted) {
            upsertMemory(user.userId, mem).catch(() => {});
          }
        }
      }

      const genId = `gen_${Date.now()}`;
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setErrorMessage(null);
      setLastFailedPrompt(null);
      setHighlightedMessageId(null);
      setAutoFollow(true);
      streamingChunkRef.current = '';
      setStreamingChunk('');
      isStreamingRef.current = true;
      setIsStreaming(true);
      setGenerationState({
        generationId: genId,
        status: 'CONNECTING',
        conversationId: convId,
        isRetryable: false
      });

      await streamAssistantCompletion({
        messages: historyMessages,
        userMessageText: trimmed,
        prefs: preferencesRef.current,
        memories: memoriesRef.current,
        adminPrompt: adminStateRef.current.systemPrompt,
        knowledgeList: adminStateRef.current.knowledgeList,
        customApiKey: adminStateRef.current.customApiKey,
        signal: controller.signal,
        callbacks: {
          onConnecting: () => {
            setGenerationState({
              generationId: genId,
              status: 'CONNECTING',
              conversationId: convId,
              isRetryable: false
            });
          },
          onFirstToken: () => {
            setGenerationState({
              generationId: genId,
              status: 'STREAMING',
              conversationId: convId,
              isRetryable: false
            });
          },
          onChunk: (_chunk, accumulated) => {
            streamingChunkRef.current = accumulated;
            setStreamingChunk(accumulated);
          },
          onCompleted: async (fullContent, tokenCount) => {
            isStreamingRef.current = false;
            setIsStreaming(false);
            streamingChunkRef.current = '';
            setStreamingChunk('');
            setGenerationState({
              generationId: genId,
              status: 'COMPLETED',
              conversationId: convId,
              isRetryable: false
            });

            if (fullContent.trim()) {
              const aiMsg: Message = {
                messageId: generateEntityId('msg'),
                conversationId: convId,
                userId: user.userId,
                role: 'assistant',
                content: fullContent,
                createdAt: Date.now(),
                tokenCount
              };
              const updatedMsgs = [...allMessagesRef.current, aiMsg];
              setAllMessages(updatedMsgs);
              saveWorkspaceCache(user.userId, { messages: updatedMsgs });
              await upsertMessage(user.userId, aiMsg).catch(() => {});

              const currentConv = conversationsRef.current.find((c) => c.conversationId === convId);
              if (currentConv) {
                await upsertConversation(user.userId, {
                  ...currentConv,
                  updatedAt: Date.now()
                }).catch(() => {});
              }
            }

            // Drain next queued follow-up / steer prompt if any
            if (queuedPromptsRef.current.length > 0 && !controller.signal.aborted) {
              const [nextQueued, ...restQueue] = queuedPromptsRef.current;
              setQueuedPrompts(restQueue);
              const convMsgsNow = allMessagesRef.current
                .filter((m) => m.conversationId === convId)
                .sort((a, b) => a.createdAt - b.createdAt);
              void runStreamForPrompt({
                convId,
                historyMessages: convMsgsNow,
                promptText: nextQueued.text
              });
            }
          },
          onFailed: async (msg, isRetryable) => {
            const partial = streamingChunkRef.current.trim();
            if (partial) {
              const partialMsg: Message = {
                messageId: generateEntityId('msg'),
                conversationId: convId,
                userId: user.userId,
                role: 'assistant',
                content: `${partial}\n\n*(Response interrupted)*`,
                createdAt: Date.now(),
                tokenCount: 0
              };
              const updatedMsgs = [...allMessagesRef.current, partialMsg];
              setAllMessages(updatedMsgs);
              saveWorkspaceCache(user.userId, { messages: updatedMsgs });
              await upsertMessage(user.userId, partialMsg).catch(() => {});
            }

            isStreamingRef.current = false;
            setIsStreaming(false);
            streamingChunkRef.current = '';
            setStreamingChunk('');
            setErrorMessage(msg);
            setLastFailedPrompt(trimmed);
            setGenerationState({
              generationId: genId,
              status: 'NETWORK_ERROR',
              conversationId: convId,
              errorMessage: msg,
              isRetryable
            });
          }
        }
      });
    },
    []
  );

  const handleSendMessage = (rawText: string, isSteer = false) => {
    const trimmed = rawText.trim();
    if (!trimmed) return;

    if (isStreamingRef.current) {
      const queued: QueuedPrompt = {
        id: `q_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        text: trimmed,
        isSteer,
        createdAt: Date.now()
      };
      setQueuedPrompts((prev) => {
        if (!isSteer) return [...prev, queued];
        const firstNonSteer = prev.findIndex((p) => !p.isSteer);
        if (firstNonSteer === -1) return [...prev, queued];
        const copy = [...prev];
        copy.splice(firstNonSteer, 0, queued);
        return copy;
      });
      return;
    }

    const convId = activeConvIdRef.current || generateEntityId('conv');
    const convHistory = allMessagesRef.current
      .filter((m) => m.conversationId === convId)
      .sort((a, b) => a.createdAt - b.createdAt);

    void runStreamForPrompt({
      convId,
      historyMessages: convHistory,
      promptText: trimmed
    });
  };

  const handleStopGeneration = async () => {
    abortControllerRef.current?.abort();
    const partial = streamingChunkRef.current.trim();
    const convId = activeConvIdRef.current;
    const user = currentUserRef.current;

    isStreamingRef.current = false;
    setIsStreaming(false);
    streamingChunkRef.current = '';
    setStreamingChunk('');
    setGenerationState((prev) => ({
      ...prev,
      status: 'USER_CANCELLED',
      isRetryable: false
    }));

    if (partial && convId && user) {
      const partialMsg: Message = {
        messageId: generateEntityId('msg'),
        conversationId: convId,
        userId: user.userId,
        role: 'assistant',
        content: partial,
        createdAt: Date.now(),
        tokenCount: 0
      };
      const updatedMsgs = [...allMessagesRef.current, partialMsg];
      setAllMessages(updatedMsgs);
      saveWorkspaceCache(user.userId, { messages: updatedMsgs });
      await upsertMessage(user.userId, partialMsg).catch(() => {});
    }
  };

  const handleRegenerateLast = () => {
    if (isStreamingRef.current) return;
    const convId = activeConvIdRef.current;
    if (!convId) return;
    const convMsgs = allMessagesRef.current
      .filter((m) => m.conversationId === convId)
      .sort((a, b) => a.createdAt - b.createdAt);
    const lastUserIdx = [...convMsgs].reverse().findIndex((m) => m.role === 'user');
    if (lastUserIdx === -1) return;
    const actualIdx = convMsgs.length - 1 - lastUserIdx;
    const lastUserMsg = convMsgs[actualIdx];
    const historyBeforePrompt = convMsgs.slice(0, actualIdx);

    void runStreamForPrompt({
      convId,
      historyMessages: historyBeforePrompt,
      promptText: lastUserMsg.content,
      skipUserMessageSave: true
    });
  };

  const handleCreateNewChat = () => {
    if (isStreamingRef.current) {
      void handleStopGeneration();
    }
    const newId = generateEntityId('conv');
    const user = currentUserRef.current;
    if (user) {
      const now = Date.now();
      const newConv: Conversation = {
        conversationId: newId,
        userId: user.userId,
        title: 'New Chat',
        createdAt: now,
        updatedAt: now,
        isPinned: false,
        isArchived: false
      };
      const updated = [newConv, ...conversationsRef.current];
      setConversations(updated);
      saveWorkspaceCache(user.userId, {
        conversations: updated,
        activeConversationId: newId
      });
      upsertConversation(user.userId, newConv).catch(() => {});
    }
    setActiveConversationId(newId);
    setHighlightedMessageId(null);
    setErrorMessage(null);
    setMobileDrawerOpen(false);
  };

  const handleSelectConversation = (conversationId: string) => {
    setActiveConversationId(conversationId);
    setHighlightedMessageId(null);
    setErrorMessage(null);
    setAutoFollow(true);
    setMobileDrawerOpen(false);
    const uid = currentUserRef.current?.userId;
    if (uid) {
      saveWorkspaceCache(uid, { activeConversationId: conversationId });
    }
  };

  const handleSelectSearchResult = (result: ChatSearchResult) => {
    setMobileDrawerOpen(false);
    if (result.matchType === 'MEMORY') {
      setShowMemoryModal(true);
      return;
    }
    if (result.conversationId) {
      setActiveConversationId(result.conversationId);
      setHighlightedMessageId(result.matchedMessageId || null);
      const uid = currentUserRef.current?.userId;
      if (uid) {
        saveWorkspaceCache(uid, { activeConversationId: result.conversationId });
      }
    }
  };

  const handleRenameConversation = async (conversationId: string, newTitle: string) => {
    const user = currentUserRef.current;
    const conv = conversationsRef.current.find((c) => c.conversationId === conversationId);
    if (!user || !conv || !newTitle.trim()) return;
    const updatedConv: Conversation = {
      ...conv,
      title: newTitle.trim(),
      updatedAt: Date.now()
    };
    const updatedList = conversationsRef.current.map((c) =>
      c.conversationId === conversationId ? updatedConv : c
    );
    setConversations(updatedList);
    saveWorkspaceCache(user.userId, { conversations: updatedList });
    await upsertConversation(user.userId, updatedConv).catch(() => {});
  };

  const handleTogglePin = async (conversationId: string, currentPinned: boolean) => {
    const user = currentUserRef.current;
    const conv = conversationsRef.current.find((c) => c.conversationId === conversationId);
    if (!user || !conv) return;
    const updatedConv: Conversation = {
      ...conv,
      isPinned: !currentPinned,
      updatedAt: Date.now()
    };
    const updatedList = conversationsRef.current.map((c) =>
      c.conversationId === conversationId ? updatedConv : c
    );
    setConversations(updatedList);
    saveWorkspaceCache(user.userId, { conversations: updatedList });
    await upsertConversation(user.userId, updatedConv).catch(() => {});
  };

  const handleDeleteConversation = async (conversationId: string) => {
    const user = currentUserRef.current;
    if (!user) return;
    const remainingConvs = conversationsRef.current.filter(
      (c) => c.conversationId !== conversationId
    );
    const remainingMsgs = allMessagesRef.current.filter(
      (m) => m.conversationId !== conversationId
    );
    setConversations(remainingConvs);
    setAllMessages(remainingMsgs);
    if (activeConvIdRef.current === conversationId) {
      setActiveConversationId(remainingConvs[0]?.conversationId || null);
    }
    saveWorkspaceCache(user.userId, {
      conversations: remainingConvs,
      messages: remainingMsgs,
      activeConversationId:
        activeConvIdRef.current === conversationId
          ? remainingConvs[0]?.conversationId || null
          : activeConvIdRef.current
    });
    await deleteConversationCloud(user.userId, conversationId).catch(() => {});
  };

  // Memory handlers
  const handleAddMemory = async (fact: string, category: string) => {
    const user = currentUserRef.current;
    if (!user || !fact.trim()) return;
    const now = Date.now();
    const mem: UserMemory = {
      memoryId: generateEntityId('mem'),
      userId: user.userId,
      fact: fact.trim(),
      category: category || 'general',
      sourceMessageId: null,
      createdAt: now,
      updatedAt: now
    };
    await upsertMemory(user.userId, mem).catch(() => {});
  };

  const handleUpdateMemory = async (memoryId: string, fact: string, category: string) => {
    const user = currentUserRef.current;
    const existing = memoriesRef.current.find((m) => m.memoryId === memoryId);
    if (!user || !existing || !fact.trim()) return;
    await upsertMemory(user.userId, {
      ...existing,
      fact: fact.trim(),
      category: category || existing.category,
      updatedAt: Date.now()
    }).catch(() => {});
  };

  const handleDeleteMemory = async (memoryId: string) => {
    const user = currentUserRef.current;
    if (!user) return;
    await deleteMemoryCloud(user.userId, memoryId).catch(() => {});
  };

  const handleClearAllMemories = async () => {
    const user = currentUserRef.current;
    if (!user) return;
    await clearAllMemoriesCloud(user.userId, memoriesRef.current).catch(() => {});
  };

  const handleExportAccountData = (): string => {
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        user: currentUserRef.current,
        preferences: preferencesRef.current,
        memories: memoriesRef.current,
        conversations: conversationsRef.current,
        messages: allMessagesRef.current
      },
      null,
      2
    );
  };

  // Admin Console handlers
  const updateAdminAndLog = (
    updater: (prev: AdminStorageState) => AdminStorageState,
    action: string,
    details: string
  ) => {
    setAdminState((prev) => {
      const next = updater(prev);
      const logEntry = {
        logId: `log_${Date.now()}`,
        action,
        details,
        userEmail: currentUserRef.current?.email || '',
        timestamp: Date.now()
      };
      const withLog: AdminStorageState = {
        ...next,
        auditLogs: [logEntry, ...next.auditLogs].slice(0, 100)
      };
      saveAdminState(withLog);
      return withLog;
    });
  };

  if (showSplash || !authReady) {
    return <SplashScreen onSplashFinished={() => setShowSplash(false)} />;
  }

  if (!currentUser) {
    return (
      <AuthScreen
        isLoading={authLoading}
        errorMessage={authError}
        onGoogleSignIn={() => void handleGoogleSignIn()}
      />
    );
  }

  if (activeScreen === 'admin') {
    return (
      <AdminDashboardScreen
        currentUser={currentUser}
        systemPrompt={adminState.systemPrompt}
        knowledgeList={adminState.knowledgeList}
        auditLogs={adminState.auditLogs}
        customApiKey={adminState.customApiKey}
        onSaveSystemPrompt={(content) =>
          updateAdminAndLog(
            (prev) => ({
              ...prev,
              systemPrompt: {
                ...prev.systemPrompt,
                content,
                version: prev.systemPrompt.version + 1,
                updatedAt: Date.now(),
                updatedBy: currentUser.email
              }
            }),
            'UPDATE_SYSTEM_PROMPT',
            `Updated system prompt to v${adminState.systemPrompt.version + 1}`
          )
        }
        onSaveKnowledge={(entry: Omit<KnowledgeEntry, 'updatedAt'>) =>
          updateAdminAndLog(
            (prev) => {
              const idx = prev.knowledgeList.findIndex(
                (k) => k.knowledgeId === entry.knowledgeId
              );
              const nextEntry: KnowledgeEntry = { ...entry, updatedAt: Date.now() };
              const nextList =
                idx >= 0
                  ? prev.knowledgeList.map((k, i) => (i === idx ? nextEntry : k))
                  : [nextEntry, ...prev.knowledgeList];
              return { ...prev, knowledgeList: nextList };
            },
            'UPSERT_KNOWLEDGE',
            `Saved knowledge entry: ${entry.title}`
          )
        }
        onDeleteKnowledge={(knowledgeId) =>
          updateAdminAndLog(
            (prev) => ({
              ...prev,
              knowledgeList: prev.knowledgeList.filter((k) => k.knowledgeId !== knowledgeId)
            }),
            'DELETE_KNOWLEDGE',
            `Deleted knowledge entry ${knowledgeId}`
          )
        }
        onSaveApiKey={(key) =>
          updateAdminAndLog(
            (prev) => ({ ...prev, customApiKey: key }),
            'ROTATE_API_KEY',
            'Updated custom OpenRouter API credential override'
          )
        }
        onRevokeApiKey={() =>
          updateAdminAndLog(
            (prev) => ({ ...prev, customApiKey: '' }),
            'REVOKE_API_KEY',
            'Revoked custom OpenRouter API credential override'
          )
        }
        onBack={() => setActiveScreen('chat')}
      />
    );
  }

  if (activeScreen === 'settings') {
    return (
      <>
        <SettingsScreen
          currentUser={currentUser}
          userPreferences={preferences}
          userMemories={memories}
          isDarkTheme={isDarkTheme}
          onToggleTheme={() => void toggleTheme()}
          onSavePreferences={(p) => void handleSavePreferences(p)}
          onAddMemory={(fact, cat) => void handleAddMemory(fact, cat)}
          onUpdateMemory={(id, fact, cat) => void handleUpdateMemory(id, fact, cat)}
          onDeleteMemory={(id) => void handleDeleteMemory(id)}
          onClearAllMemories={() => void handleClearAllMemories()}
          onExportData={handleExportAccountData}
          onBack={() => setActiveScreen('chat')}
          onLogout={() => void handleLogout()}
          onDeleteAccount={() => void handleDeleteAccount()}
          onToast={showToast}
        />
        {toastMsg && <ToastBanner message={toastMsg} />}
      </>
    );
  }

  const sidebarElement = (
    <SidebarDrawerContent
      conversations={conversations}
      activeConversationId={activeConversationId}
      searchQuery={searchQuery}
      onSearchQueryChanged={setSearchQuery}
      searchResults={searchResults}
      onSelectSearchResult={handleSelectSearchResult}
      onSelectConversation={handleSelectConversation}
      onNewChat={handleCreateNewChat}
      onRenameConversation={(id, title) => void handleRenameConversation(id, title)}
      onTogglePin={(id, currentPinned) => void handleTogglePin(id, currentPinned)}
      onDeleteConversation={(id) => void handleDeleteConversation(id)}
      userName={currentUser.name}
      userEmail={currentUser.email}
      memoryCount={memories.length}
      onOpenMemories={() => {
        setShowMemoryModal(true);
        setMobileDrawerOpen(false);
      }}
      onOpenSettings={() => {
        setActiveScreen('settings');
        setMobileDrawerOpen(false);
      }}
      onLogout={() => void handleLogout()}
      onOpenAdmin={() => {
        setActiveScreen('admin');
        setMobileDrawerOpen(false);
      }}
      isDarkTheme={isDarkTheme}
    />
  );

  const convTitle = activeConv?.title;

  return (
    <div className="app-shell">
      {/* Desktop Persistent Sidebar */}
      <div className="sidebar-desktop">{sidebarElement}</div>

      {/* Mobile Slide-Over Drawer */}
      {mobileDrawerOpen && (
        <div
          className="sidebar-mobile-overlay"
          onClick={() => setMobileDrawerOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Conversation Drawer"
        >
          <div className="sidebar-mobile-panel" onClick={(e) => e.stopPropagation()}>
            {sidebarElement}
          </div>
        </div>
      )}

      {/* Main Chat Pane */}
      <div
        style={{
          flex: 1,
          minWidth: 0,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
          backgroundColor: 'var(--bg-pure)'
        }}
      >
        {/* TopAppBar matching MainChatScreen.kt */}
        <header
          style={{
            height: 60,
            backgroundColor: 'var(--surface)',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 8px 0 6px',
            gap: 8,
            zIndex: 10,
            flexShrink: 0
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, flex: 1 }}>
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open sidebar"
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                border: 'none',
                background: 'transparent',
                color: 'var(--text-primary)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <Menu size={20} />
            </button>

            {!convTitle || convTitle === 'ShiPu AI' ? (
              <div
                style={{
                  borderRadius: 14,
                  backgroundColor: isDarkTheme ? 'rgba(255, 255, 255, 0.06)' : 'var(--surface)',
                  border: isDarkTheme ? 'none' : '1px solid var(--border-subtle)',
                  padding: '5px 10px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6
                }}
              >
                <img
                  src="/ic_launcher.png"
                  alt="ShiPu AI Logo"
                  style={{ width: 18, height: 18, borderRadius: 5 }}
                />
                <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>
                  ShiPu AI
                </span>
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                <img
                  src="/ic_launcher.png"
                  alt="ShiPu AI"
                  style={{ width: 20, height: 20, borderRadius: 6, flexShrink: 0 }}
                />
                <span
                  style={{
                    fontSize: 16,
                    fontWeight: 600,
                    color: 'var(--text-primary)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                  }}
                >
                  {convTitle}
                </span>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
            <a
              href={APK_DOWNLOAD_URL}
              download={APK_FILE_NAME}
              title="Download ShiPu AI for Android"
              style={{
                height: 36,
                borderRadius: 12,
                backgroundColor: isDarkTheme
                  ? 'rgba(78, 140, 142, 0.18)'
                  : 'rgba(58, 107, 105, 0.12)',
                border: isDarkTheme
                  ? '1px solid rgba(131, 181, 179, 0.25)'
                  : '1px solid rgba(58, 107, 105, 0.25)',
                color: isDarkTheme ? 'var(--brand-accent-light)' : 'var(--brand-accent)',
                textDecoration: 'none',
                padding: '0 10px',
                fontSize: 12,
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6
              }}
            >
              <Smartphone size={14} />
              <span className="apk-label-full">Download ShiPu AI for Android</span>
              <span className="apk-label-short">Android APK</span>
              <Download size={13} />
            </a>

            <button
              type="button"
              onClick={handleCreateNewChat}
              title="New Chat"
              aria-label="New Chat"
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                border: 'none',
                background: 'transparent',
                color: 'var(--text-primary)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <Plus size={20} />
            </button>

            <button
              type="button"
              onClick={() => void toggleTheme()}
              title="Toggle Theme"
              aria-label="Toggle Theme"
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                border: 'none',
                background: 'transparent',
                color: 'var(--text-primary)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              {isDarkTheme ? <Sun size={20} /> : <Moon size={20} />}
            </button>
          </div>
        </header>

        {/* Chat Surface with CMYK Dark Backdrop */}
        <div
          style={{
            flex: 1,
            minHeight: 0,
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            backgroundColor: 'var(--bg-pure)'
          }}
        >
          {isDarkTheme && <MorphyCmykBackdrop />}

          {/* Dismissible Error Banner */}
          {errorMessage && (
            <div style={{ position: 'relative', zIndex: 2, padding: '12px 16px 0' }}>
              <div
                style={{
                  maxWidth: 860,
                  margin: '0 auto',
                  borderRadius: 8,
                  backgroundColor: 'var(--surface)',
                  border: '1px solid var(--border-subtle)',
                  padding: '10px 12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10
                }}
              >
                <span style={{ flex: 1, fontSize: 12, color: 'var(--text-primary)' }}>
                  {errorMessage}
                </span>
                {lastFailedPrompt && !isStreaming && generationState.isRetryable && (
                  <button
                    type="button"
                    onClick={() => {
                      const retryText = lastFailedPrompt;
                      setErrorMessage(null);
                      const convId = activeConvIdRef.current;
                      if (convId) {
                        const convMsgs = allMessagesRef.current
                          .filter((m) => m.conversationId === convId)
                          .sort((a, b) => a.createdAt - b.createdAt);
                        const lastIdx = convMsgs.length - 1;
                        const skipSave =
                          lastIdx >= 0 &&
                          convMsgs[lastIdx].role === 'user' &&
                          convMsgs[lastIdx].content.trim() === retryText.trim();
                        void runStreamForPrompt({
                          convId,
                          historyMessages: skipSave ? convMsgs.slice(0, lastIdx) : convMsgs,
                          promptText: retryText,
                          skipUserMessageSave: skipSave
                        });
                      }
                    }}
                    style={{
                      border: 'none',
                      background: 'transparent',
                      color: 'var(--brand-accent)',
                      fontSize: 12,
                      fontWeight: 600,
                      padding: '4px 8px'
                    }}
                  >
                    Retry
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setErrorMessage(null)}
                  aria-label="Dismiss error"
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--text-secondary)',
                    display: 'inline-flex',
                    padding: 4
                  }}
                >
                  <X size={16} />
                </button>
              </div>
            </div>
          )}

          {/* Messages Viewport */}
          <div
            ref={messagesViewportRef}
            onScroll={handleViewportScroll}
            style={{
              flex: 1,
              minHeight: 0,
              overflowY: 'auto',
              position: 'relative',
              zIndex: 1,
              display: 'flex',
              flexDirection: 'column'
            }}
          >
            {activeMessages.length === 0 && !isStreaming ? (
              <div
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <EmptyChatView onPromptSelected={(selected) => updateDraftPrompt(selected)} />
              </div>
            ) : (
              <div
                style={{
                  width: '100%',
                  maxWidth: 880,
                  margin: '0 auto',
                  padding: '12px 0 24px',
                  display: 'flex',
                  flexDirection: 'column'
                }}
              >
                {activeMessages.map((msg) => (
                  <ChatMessageItem
                    key={msg.messageId}
                    message={msg}
                    isHighlighted={msg.messageId === highlightedMessageId}
                    onRegenerate={handleRegenerateLast}
                    onToast={showToast}
                  />
                ))}
                {isStreaming && <StreamingMessageItem streamingChunk={streamingChunk} />}
              </div>
            )}
          </div>

          {/* Jump to latest pill */}
          {!autoFollow && (!isNearBottom || isStreaming) && (
            <div
              style={{
                position: 'absolute',
                bottom: 16,
                left: '50%',
                transform: 'translateX(-50%)',
                zIndex: 5
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setAutoFollow(true);
                  const el = messagesViewportRef.current;
                  if (el) {
                    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
                  }
                }}
                style={{
                  borderRadius: 20,
                  backgroundColor: isDarkTheme ? 'var(--surface-elevated)' : 'var(--surface)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-subtle)',
                  boxShadow: '0 6px 18px rgba(0,0,0,0.35)',
                  padding: '8px 14px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 12,
                  fontWeight: 500
                }}
              >
                <ArrowDown size={15} />
                <span>Jump to latest</span>
              </button>
            </div>
          )}
        </div>

        {/* Bottom Composer */}
        <ChatInputBar
          inputPrompt={draftPrompt}
          onInputChanged={updateDraftPrompt}
          onSendText={handleSendMessage}
          isStreaming={isStreaming}
          onStop={() => void handleStopGeneration()}
          queuedPrompts={queuedPrompts}
          onPrioritizeSteer={(id) =>
            setQueuedPrompts((prev) => {
              const target = prev.find((q) => q.id === id);
              if (!target) return prev;
              const rest = prev.filter((q) => q.id !== id);
              return [{ ...target, isSteer: true }, ...rest];
            })
          }
          onRemoveQueued={(id) => setQueuedPrompts((prev) => prev.filter((q) => q.id !== id))}
          onToast={showToast}
        />
      </div>

      {/* Memories Modal */}
      {showMemoryModal && (
        <MemoryManagerDialog
          memories={memories}
          onDismiss={() => setShowMemoryModal(false)}
          onAddMemory={(fact, cat) => void handleAddMemory(fact, cat)}
          onUpdateMemory={(id, fact, cat) => void handleUpdateMemory(id, fact, cat)}
          onDeleteMemory={(id) => void handleDeleteMemory(id)}
          onClearAll={() => void handleClearAllMemories()}
        />
      )}

      {toastMsg && <ToastBanner message={toastMsg} />}
    </div>
  );
}

const ToastBanner: React.FC<{ message: string }> = ({ message }) => (
  <div
    style={{
      position: 'fixed',
      bottom: 84,
      left: '50%',
      transform: 'translateX(-50%)',
      zIndex: 80,
      backgroundColor: 'var(--surface-elevated)',
      color: 'var(--text-primary)',
      border: '1px solid var(--border-subtle)',
      borderRadius: 12,
      padding: '8px 16px',
      fontSize: 13,
      fontWeight: 500,
      boxShadow: '0 8px 24px rgba(0, 0, 0, 0.35)'
    }}
  >
    {message}
  </div>
);

export default App;
