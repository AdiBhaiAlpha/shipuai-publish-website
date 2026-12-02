import React, { useMemo, useState } from 'react';
import {
  Download,
  LogOut,
  MoreVertical,
  Pencil,
  Pin,
  Plus,
  Search,
  Settings,
  Smartphone,
  Trash2
} from 'lucide-react';
import {
  APK_DOWNLOAD_URL,
  APK_FILE_NAME,
  type ChatSearchResult,
  type Conversation,
  SUPER_ADMIN_EMAIL
} from '../types/models';

interface SidebarDrawerContentProps {
  conversations: Conversation[];
  activeConversationId: string | null;
  searchQuery: string;
  onSearchQueryChanged: (q: string) => void;
  searchResults: ChatSearchResult[];
  onSelectSearchResult: (result: ChatSearchResult) => void;
  onSelectConversation: (conversationId: string) => void;
  onNewChat: () => void;
  onRenameConversation: (conversationId: string, newTitle: string) => void;
  onTogglePin: (conversationId: string, currentPinned: boolean) => void;
  onDeleteConversation: (conversationId: string) => void;
  userName?: string | null;
  userEmail?: string | null;
  memoryCount: number;
  onOpenMemories: () => void;
  onOpenSettings: () => void;
  onLogout: () => void;
  onOpenAdmin?: () => void;
  isDarkTheme: boolean;
}

export const SidebarDrawerContent: React.FC<SidebarDrawerContentProps> = ({
  conversations,
  activeConversationId,
  searchQuery,
  onSearchQueryChanged,
  searchResults,
  onSelectSearchResult,
  onSelectConversation,
  onNewChat,
  onRenameConversation,
  onTogglePin,
  onDeleteConversation,
  userName,
  userEmail,
  memoryCount,
  onOpenMemories,
  onOpenSettings,
  onLogout,
  onOpenAdmin,
  isDarkTheme
}) => {
  const [conversationToRename, setConversationToRename] = useState<Conversation | null>(null);
  const [renameInput, setRenameInput] = useState('');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const pinnedList = useMemo(() => conversations.filter((c) => c.isPinned), [conversations]);
  const regularList = useMemo(() => conversations.filter((c) => !c.isPinned), [conversations]);

  const isAdmin = (userEmail || '').trim().toLowerCase() === SUPER_ADMIN_EMAIL;

  const pillGlass = isDarkTheme ? 'rgba(255, 255, 255, 0.08)' : 'rgba(252, 251, 248, 0.88)';

  return (
    <aside
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        borderRadius: '0 28px 28px 0',
        backgroundColor: 'var(--drawer-bg)',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        borderRight: isDarkTheme
          ? '1px solid rgba(255,255,255,0.06)'
          : '1px solid var(--border-subtle)'
      }}
      onClick={() => {
        if (openMenuId) setOpenMenuId(null);
      }}
    >
      {/* Subtle morphing CMYK ink glow */}
      {isDarkTheme && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            background:
              'radial-gradient(circle at 25% 14%, rgba(78, 140, 142, 0.22), transparent 55%), radial-gradient(circle at 85% 52%, rgba(150, 95, 118, 0.16), transparent 55%), radial-gradient(circle at 20% 88%, rgba(194, 151, 84, 0.11), transparent 50%)'
          }}
        />
      )}

      <div
        style={{
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          padding: '14px 16px'
        }}
      >
        {/* Header & Morphy New Chat Button */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 38,
                height: 38,
                background: isDarkTheme
                  ? 'linear-gradient(135deg, rgba(78, 140, 142, 0.24), rgba(150, 95, 118, 0.14))'
                  : 'linear-gradient(135deg, rgba(229, 226, 218, 0.8), rgba(229, 226, 218, 0.45))',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                animation: 'sidebarLogoMorph 4.2s ease-in-out infinite'
              }}
            >
              <img
                src="/ic_launcher.png"
                alt="ShiPu AI Logo"
                style={{ width: 26, height: 26, borderRadius: 8 }}
              />
            </div>
            <span
              className="font-display"
              style={{ fontSize: 18, fontWeight: 600, color: 'var(--text-primary)' }}
            >
              ShiPu AI
            </span>
          </div>

          <button
            type="button"
            onClick={onNewChat}
            style={{
              borderRadius: '18px 11px 18px 11px',
              border: 'none',
              background: isDarkTheme
                ? 'linear-gradient(135deg, #4E8C8E, #3A6B69)'
                : 'var(--brand-accent)',
              color: 'var(--on-primary)',
              padding: '10px 14px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              fontSize: 13,
              fontWeight: 600
            }}
          >
            <Plus size={16} />
            <span>New</span>
          </button>
        </div>

        <div style={{ height: 16 }} />

        {/* Borderless Frosted-Glass Search Input */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            borderRadius: 18,
            backgroundColor: isDarkTheme ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.045)',
            boxShadow: isDarkTheme
              ? 'inset 0 1px 0 rgba(255, 255, 255, 0.14)'
              : 'inset 0 1px 0 rgba(255, 255, 255, 0.7)',
            padding: '0 12px',
            height: 44
          }}
        >
          <Search size={18} color="var(--text-secondary)" style={{ flexShrink: 0 }} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchQueryChanged(e.target.value)}
            placeholder="Search chats & memories..."
            aria-label="Search chats and memories"
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: 'var(--text-primary)',
              fontSize: 13
            }}
          />
        </div>

        <div style={{ height: 16 }} />

        {/* Conversation List or Search Results */}
        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
          {searchQuery.trim() && searchResults.length > 0 ? (
            <>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: isDarkTheme ? 'var(--brand-accent-light)' : 'var(--brand-accent)',
                  paddingLeft: 4,
                  marginBottom: 4
                }}
              >
                SEARCH RESULTS ({searchResults.length})
              </div>
              {searchResults.map((result, idx) => (
                <SearchResultItem
                  key={`${result.matchType}_${result.conversationId}_${result.matchedMessageId || idx}`}
                  result={result}
                  query={searchQuery}
                  isDarkTheme={isDarkTheme}
                  onSelect={() => onSelectSearchResult(result)}
                />
              ))}
            </>
          ) : (
            <>
              {pinnedList.length > 0 && (
                <>
                  <div
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: 'var(--text-secondary)',
                      paddingLeft: 4,
                      marginBottom: 2
                    }}
                  >
                    PINNED
                  </div>
                  {pinnedList.map((conv) => (
                    <ConversationItem
                      key={`pinned_${conv.conversationId}`}
                      conversation={conv}
                      isActive={conv.conversationId === activeConversationId}
                      isDarkTheme={isDarkTheme}
                      menuOpen={openMenuId === conv.conversationId}
                      onToggleMenu={(e) => {
                        e.stopPropagation();
                        setOpenMenuId(
                          openMenuId === conv.conversationId ? null : conv.conversationId
                        );
                      }}
                      onSelect={() => onSelectConversation(conv.conversationId)}
                      onRenameClick={() => {
                        setOpenMenuId(null);
                        setConversationToRename(conv);
                        setRenameInput(conv.title);
                      }}
                      onPinToggle={() => {
                        setOpenMenuId(null);
                        onTogglePin(conv.conversationId, conv.isPinned);
                      }}
                      onDeleteClick={() => {
                        setOpenMenuId(null);
                        onDeleteConversation(conv.conversationId);
                      }}
                    />
                  ))}
                  <div style={{ height: 8 }} />
                </>
              )}

              <div
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: 'var(--text-secondary)',
                  paddingLeft: 4,
                  marginBottom: 2
                }}
              >
                RECENT CHATS
              </div>

              {regularList.length === 0 && pinnedList.length === 0 ? (
                <div
                  style={{
                    borderRadius: 18,
                    backgroundColor: isDarkTheme
                      ? 'rgba(255, 255, 255, 0.035)'
                      : 'rgba(0, 0, 0, 0.03)',
                    padding: 14,
                    fontSize: 12,
                    color: 'var(--text-secondary)'
                  }}
                >
                  {searchQuery.trim() ? 'No matching results found' : 'No conversations yet'}
                </div>
              ) : (
                regularList.map((conv) => (
                  <ConversationItem
                    key={conv.conversationId}
                    conversation={conv}
                    isActive={conv.conversationId === activeConversationId}
                    isDarkTheme={isDarkTheme}
                    menuOpen={openMenuId === conv.conversationId}
                    onToggleMenu={(e) => {
                      e.stopPropagation();
                      setOpenMenuId(
                        openMenuId === conv.conversationId ? null : conv.conversationId
                      );
                    }}
                    onSelect={() => onSelectConversation(conv.conversationId)}
                    onRenameClick={() => {
                      setOpenMenuId(null);
                      setConversationToRename(conv);
                      setRenameInput(conv.title);
                    }}
                    onPinToggle={() => {
                      setOpenMenuId(null);
                      onTogglePin(conv.conversationId, conv.isPinned);
                    }}
                    onDeleteClick={() => {
                      setOpenMenuId(null);
                      onDeleteConversation(conv.conversationId);
                    }}
                  />
                ))
              )}
            </>
          )}
        </div>

        <div style={{ height: 12 }} />

        {/* Glass Profile & Action Dock */}
        <div
          style={{
            borderRadius: 24,
            backgroundColor: isDarkTheme ? 'rgba(255, 255, 255, 0.055)' : 'rgba(0, 0, 0, 0.035)',
            boxShadow: isDarkTheme
              ? 'inset 0 1px 0 rgba(255, 255, 255, 0.14)'
              : 'inset 0 1px 0 rgba(255, 255, 255, 0.75)',
            padding: 14,
            display: 'flex',
            flexDirection: 'column',
            gap: 10
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: '14px 10px 14px 10px',
                background: isDarkTheme
                  ? 'linear-gradient(135deg, rgba(78, 140, 142, 0.35), rgba(150, 95, 118, 0.28))'
                  : 'var(--surface-variant)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 14,
                fontWeight: 600,
                color: 'var(--text-primary)',
                flexShrink: 0
              }}
            >
              {(userName?.slice(0, 1) || 'U').toUpperCase()}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  color: 'var(--text-primary)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }}
              >
                {userName || 'User'}
              </div>
              <div
                style={{
                  fontSize: 11,
                  color: 'var(--text-secondary)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }}
              >
                {userEmail || ''}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              onClick={onOpenMemories}
              style={{
                flex: 1,
                height: 42,
                borderRadius: '16px 10px 16px 10px',
                border: 'none',
                backgroundColor: pillGlass,
                color: 'var(--text-primary)',
                fontSize: 12,
                fontWeight: 600,
                textAlign: 'left',
                padding: '0 14px',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}
            >
              Memories ({memoryCount})
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              title="Settings"
              aria-label="Settings"
              style={{
                width: 42,
                height: 42,
                borderRadius: '14px 10px 14px 10px',
                border: 'none',
                backgroundColor: pillGlass,
                color: 'var(--text-secondary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <Settings size={18} />
            </button>

            <button
              type="button"
              onClick={onLogout}
              title="Logout"
              aria-label="Logout"
              style={{
                width: 42,
                height: 42,
                borderRadius: '14px 10px 14px 10px',
                border: 'none',
                backgroundColor: pillGlass,
                color: 'var(--text-secondary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <LogOut size={18} />
            </button>
          </div>

          {/* Download ShiPu AI for Android */}
          <a
            href={APK_DOWNLOAD_URL}
            download={APK_FILE_NAME}
            style={{
              width: '100%',
              borderRadius: 14,
              backgroundColor: isDarkTheme
                ? 'rgba(78, 140, 142, 0.18)'
                : 'rgba(58, 107, 105, 0.12)',
              color: isDarkTheme ? 'var(--brand-accent-light)' : 'var(--brand-accent)',
              textDecoration: 'none',
              padding: '9px 12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              fontSize: 12,
              fontWeight: 600
            }}
          >
            <Smartphone size={15} />
            <span>Download ShiPu AI for Android</span>
            <Download size={14} />
          </a>

          {isAdmin && onOpenAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              style={{
                width: '100%',
                borderRadius: 14,
                border: 'none',
                backgroundColor: isDarkTheme ? 'rgba(150, 95, 118, 0.28)' : 'var(--error-container)',
                color: isDarkTheme ? 'var(--text-primary)' : 'var(--error)',
                padding: '10px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                fontSize: 13,
                fontWeight: 600
              }}
            >
              <Settings size={16} />
              <span>Super Admin Console</span>
            </button>
          )}
        </div>
      </div>

      {/* Rename Modal */}
      {conversationToRename && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.58)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 60,
            padding: 16
          }}
          onClick={() => setConversationToRename(null)}
        >
          <div
            style={{
              width: '100%',
              maxWidth: 360,
              borderRadius: 22,
              backgroundColor: 'var(--surface)',
              border: '1px solid var(--border-subtle)',
              padding: 20
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ margin: '0 0 14px', fontSize: 16, fontWeight: 600 }}>Rename Chat</h3>
            <input
              type="text"
              value={renameInput}
              onChange={(e) => setRenameInput(e.target.value)}
              placeholder="Title"
              autoFocus
              style={{
                width: '100%',
                borderRadius: 14,
                border: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--bg-pure)',
                color: 'var(--text-primary)',
                padding: '10px 12px',
                fontSize: 14,
                outline: 'none'
              }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
              <button
                type="button"
                onClick={() => setConversationToRename(null)}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--text-secondary)',
                  padding: '8px 14px',
                  fontSize: 13
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (renameInput.trim()) {
                    onRenameConversation(conversationToRename.conversationId, renameInput);
                  }
                  setConversationToRename(null);
                }}
                style={{
                  borderRadius: 12,
                  border: 'none',
                  backgroundColor: 'var(--brand-accent)',
                  color: 'var(--on-primary)',
                  padding: '8px 16px',
                  fontSize: 13,
                  fontWeight: 600
                }}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
};

const ConversationItem: React.FC<{
  conversation: Conversation;
  isActive: boolean;
  isDarkTheme: boolean;
  menuOpen: boolean;
  onToggleMenu: (e: React.MouseEvent) => void;
  onSelect: () => void;
  onRenameClick: () => void;
  onPinToggle: () => void;
  onDeleteClick: () => void;
}> = ({
  conversation,
  isActive,
  isDarkTheme,
  menuOpen,
  onToggleMenu,
  onSelect,
  onRenameClick,
  onPinToggle,
  onDeleteClick
}) => {
  const bgColor = isActive
    ? isDarkTheme
      ? 'rgba(78, 140, 142, 0.24)'
      : 'rgba(58, 107, 105, 0.12)'
    : isDarkTheme
      ? 'rgba(255, 255, 255, 0.045)'
      : 'rgba(0, 0, 0, 0.032)';

  return (
    <div
      style={{
        position: 'relative',
        borderRadius: isActive ? '20px 10px 20px 10px' : '14px',
        backgroundColor: bgColor,
        transition: 'border-radius 220ms ease, background-color 220ms ease',
        display: 'flex',
        alignItems: 'center',
        padding: '8px 6px 8px 14px',
        cursor: 'pointer'
      }}
      onClick={onSelect}
    >
      {isActive && (
        <span
          style={{
            width: 3,
            height: 16,
            borderRadius: 2,
            backgroundColor: isDarkTheme ? 'var(--brand-accent-light)' : 'var(--brand-accent)',
            marginRight: 8,
            flexShrink: 0
          }}
        />
      )}
      <span
        style={{
          flex: 1,
          fontSize: 13,
          fontWeight: isActive ? 600 : 400,
          color: 'var(--text-primary)',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis'
        }}
      >
        {conversation.title}
      </span>
      <button
        type="button"
        onClick={onToggleMenu}
        aria-label="Options"
        style={{
          width: 32,
          height: 32,
          borderRadius: 8,
          border: 'none',
          background: 'transparent',
          color: 'var(--text-secondary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0
        }}
      >
        <MoreVertical size={16} />
      </button>

      {menuOpen && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'absolute',
            right: 8,
            top: 40,
            zIndex: 50,
            width: 140,
            borderRadius: 12,
            backgroundColor: 'var(--surface-elevated)',
            border: '1px solid var(--border-subtle)',
            boxShadow: '0 10px 24px rgba(0,0,0,0.35)',
            padding: 4,
            display: 'flex',
            flexDirection: 'column'
          }}
        >
          <button
            type="button"
            onClick={onRenameClick}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              border: 'none',
              background: 'transparent',
              color: 'var(--text-primary)',
              padding: '8px 10px',
              fontSize: 13,
              borderRadius: 8,
              textAlign: 'left'
            }}
          >
            <Pencil size={15} />
            <span>Rename</span>
          </button>
          <button
            type="button"
            onClick={onPinToggle}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              border: 'none',
              background: 'transparent',
              color: 'var(--text-primary)',
              padding: '8px 10px',
              fontSize: 13,
              borderRadius: 8,
              textAlign: 'left'
            }}
          >
            <Pin size={15} />
            <span>{conversation.isPinned ? 'Unpin' : 'Pin'}</span>
          </button>
          <button
            type="button"
            onClick={onDeleteClick}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              border: 'none',
              background: 'transparent',
              color: 'var(--error)',
              padding: '8px 10px',
              fontSize: 13,
              borderRadius: 8,
              textAlign: 'left'
            }}
          >
            <Trash2 size={15} />
            <span>Delete</span>
          </button>
        </div>
      )}
    </div>
  );
};

const SearchResultItem: React.FC<{
  result: ChatSearchResult;
  query: string;
  isDarkTheme: boolean;
  onSelect: () => void;
}> = ({ result, query, isDarkTheme, onSelect }) => {
  const badgeText =
    result.matchType === 'TITLE'
      ? 'Chat'
      : result.matchType === 'MESSAGE_USER'
        ? 'You'
        : result.matchType === 'MESSAGE_ASSISTANT'
          ? 'ShiPu AI'
          : 'Memory';

  const snippet = result.snippetText;
  const idx = snippet.toLowerCase().indexOf(query.toLowerCase());

  return (
    <button
      type="button"
      onClick={onSelect}
      style={{
        width: '100%',
        borderRadius: '18px 12px 18px 12px',
        backgroundColor: isDarkTheme ? 'rgba(255,255,255,0.055)' : 'rgba(0,0,0,0.035)',
        border: 'none',
        padding: 12,
        textAlign: 'left',
        display: 'flex',
        flexDirection: 'column',
        gap: 5
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, width: '100%' }}>
        <span
          style={{
            borderRadius: 6,
            backgroundColor: isDarkTheme ? 'rgba(78, 140, 142, 0.25)' : 'var(--surface-elevated)',
            color: isDarkTheme ? 'var(--brand-accent-light)' : 'var(--text-primary)',
            padding: '2px 6px',
            fontSize: 10,
            fontWeight: 600,
            flexShrink: 0
          }}
        >
          {badgeText}
        </span>
        <span
          style={{
            fontSize: 12,
            fontWeight: 500,
            color: 'var(--text-primary)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis'
          }}
        >
          {result.conversationTitle}
        </span>
      </div>
      <div
        style={{
          fontSize: 12,
          color: 'var(--text-secondary)',
          lineHeight: '16px',
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden'
        }}
      >
        {idx !== -1 && query.trim() ? (
          <>
            {snippet.slice(0, idx)}
            <mark
              style={{
                backgroundColor: 'rgba(86, 148, 146, 0.28)',
                color: isDarkTheme ? 'var(--brand-accent-light)' : 'var(--brand-accent)',
                fontWeight: 700,
                borderRadius: 3
              }}
            >
              {snippet.slice(idx, idx + query.length)}
            </mark>
            {snippet.slice(idx + query.length)}
          </>
        ) : (
          snippet
        )}
      </div>
    </button>
  );
};
