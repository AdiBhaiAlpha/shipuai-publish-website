import React, { useState } from 'react';
import {
  ArrowLeft,
  Brain,
  Cpu,
  Download,
  Info,
  Lock,
  Pencil,
  Plus,
  Settings as SettingsIcon,
  Smartphone,
  Trash2,
  User as UserIcon
} from 'lucide-react';
import {
  APK_DOWNLOAD_URL,
  APK_FILE_NAME,
  type User,
  type UserMemory,
  type UserPreferences
} from '../types/models';
import { AboutDeveloperSection } from './AboutDeveloperSection';

interface SettingsScreenProps {
  currentUser: User;
  userPreferences: UserPreferences;
  userMemories: UserMemory[];
  isDarkTheme: boolean;
  onToggleTheme: () => void;
  onSavePreferences: (prefs: UserPreferences) => void;
  onAddMemory: (fact: string, category: string) => void;
  onUpdateMemory: (memoryId: string, fact: string, category: string) => void;
  onDeleteMemory: (memoryId: string) => void;
  onClearAllMemories: () => void;
  onExportData: () => string;
  onBack: () => void;
  onLogout: () => void;
  onDeleteAccount: () => void;
  onToast: (msg: string) => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  currentUser,
  userPreferences,
  userMemories,
  isDarkTheme,
  onToggleTheme,
  onSavePreferences,
  onAddMemory,
  onUpdateMemory,
  onDeleteMemory,
  onClearAllMemories,
  onExportData,
  onBack,
  onLogout,
  onDeleteAccount,
  onToast
}) => {
  const [customInstructions, setCustomInstructions] = useState(
    userPreferences.customSystemPrompt || ''
  );
  const [autoMemory, setAutoMemory] = useState(userPreferences.autoMemoryEnabled);
  const [showConfirmDeleteAccount, setShowConfirmDeleteAccount] = useState(false);
  const [showConfirmClearMemories, setShowConfirmClearMemories] = useState(false);
  const [showAddMemoryDialog, setShowAddMemoryDialog] = useState(false);
  const [newFactInput, setNewFactInput] = useState('');
  const [memoryToEdit, setMemoryToEdit] = useState<UserMemory | null>(null);
  const [editFact, setEditFact] = useState('');

  return (
    <div
      style={{
        height: '100dvh',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'var(--bg-pure)'
      }}
    >
      {/* TopAppBar */}
      <header
        style={{
          height: 60,
          backgroundColor: 'var(--surface)',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          padding: '0 12px',
          gap: 12,
          flexShrink: 0
        }}
      >
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to chat"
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
          <ArrowLeft size={20} />
        </button>
        <h1 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' }}>
          Settings &amp; Preferences
        </h1>
      </header>

      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px' }}>
        <div style={{ maxWidth: 720, margin: '0 auto', display: 'flex', flexDirection: 'column' }}>
          {/* SECTION 1: ACCOUNT */}
          <SectionHeader icon={<UserIcon size={16} />} title="ACCOUNT" />
          <CardBox>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: '50%',
                  backgroundColor: 'var(--surface-elevated)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 18,
                  fontWeight: 700
                }}
              >
                {(currentUser.name?.slice(0, 1) || 'U').toUpperCase()}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 16, fontWeight: 600 }}>{currentUser.name}</div>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                  {currentUser.email}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  User ID: {currentUser.userId}
                </div>
              </div>
            </div>
            <Divider />
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={onLogout}
                style={{
                  borderRadius: 10,
                  border: 'none',
                  backgroundColor: 'var(--surface-variant)',
                  color: 'var(--text-secondary)',
                  padding: '9px 16px',
                  fontSize: 13,
                  fontWeight: 500
                }}
              >
                Sign Out
              </button>
            </div>
          </CardBox>

          <div style={{ height: 24 }} />

          {/* SECTION 2: APPEARANCE */}
          <SectionHeader icon={<SettingsIcon size={16} />} title="APPEARANCE" />
          <CardBox>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 600 }}>Dark Theme</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  Switch between clean light and modern dark canvas
                </div>
              </div>
              <ToggleSwitch checked={isDarkTheme} onChange={onToggleTheme} label="Dark Theme" />
            </div>
          </CardBox>

          <div style={{ height: 24 }} />

          {/* SECTION 3: PERSONAL MEMORY SYSTEM */}
          <SectionHeader icon={<Cpu size={16} />} title="PERSONAL MEMORY SYSTEM" />
          <CardBox>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 600 }}>Auto Memory Extraction</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  Automatically capture key facts and preferences during conversation
                </div>
              </div>
              <ToggleSwitch
                checked={autoMemory}
                label="Auto Memory Extraction"
                onChange={() => {
                  const next = !autoMemory;
                  setAutoMemory(next);
                  onSavePreferences({ ...userPreferences, autoMemoryEnabled: next });
                }}
              />
            </div>

            <Divider />

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}
            >
              <span style={{ fontSize: 13, fontWeight: 600 }}>
                Saved Memories ({userMemories.length})
              </span>
              <button
                type="button"
                onClick={() => setShowAddMemoryDialog(true)}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--brand-accent)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: 12,
                  fontWeight: 600
                }}
              >
                <Plus size={16} />
                <span>Add Memory</span>
              </button>
            </div>

            {userMemories.length === 0 ? (
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', padding: '8px 0' }}>
                No saved memories yet. Facts shared with ShiPu AI will appear here.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
                {userMemories.slice(0, 10).map((mem) => (
                  <div
                    key={mem.memoryId}
                    style={{
                      borderRadius: 8,
                      backgroundColor: 'rgba(164, 167, 171, 0.12)',
                      padding: '8px 12px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8
                    }}
                  >
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 12 }}>{mem.fact}</div>
                      <div style={{ fontSize: 10, color: 'var(--text-secondary)' }}>
                        Category: {mem.category}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setMemoryToEdit(mem);
                        setEditFact(mem.fact);
                      }}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        color: 'var(--text-secondary)',
                        padding: 4
                      }}
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteMemory(mem.memoryId)}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        color: 'var(--error)',
                        padding: 4
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setShowConfirmClearMemories(true)}
                  style={{
                    alignSelf: 'flex-start',
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--error)',
                    fontSize: 12,
                    padding: '6px 0'
                  }}
                >
                  Clear All Memories
                </button>
              </div>
            )}
          </CardBox>

          <div style={{ height: 24 }} />

          {/* SECTION 4: PERSONALIZED INSTRUCTIONS */}
          <SectionHeader icon={<Brain size={16} />} title="PERSONALIZED INSTRUCTIONS" />
          <CardBox>
            <div style={{ fontSize: 14, fontWeight: 600 }}>Custom Instructions</div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
              Add custom instructions for how ShiPu AI should respond to you (e.g., tone, preferred
              style, formatting). Leave blank to use default settings.
            </div>
            <div style={{ height: 12 }} />
            <textarea
              rows={4}
              value={customInstructions}
              onChange={(e) => setCustomInstructions(e.target.value)}
              placeholder="e.g. Keep answers structured and concise, respond in Bengali when asked in Bengali, use bullet points..."
              style={{
                width: '100%',
                borderRadius: 10,
                border: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--bg-pure)',
                color: 'var(--text-primary)',
                padding: 12,
                fontSize: 13,
                outline: 'none'
              }}
            />
            <div style={{ height: 8 }} />
            <div
              style={{
                borderRadius: 8,
                backgroundColor: 'rgba(164, 167, 171, 0.12)',
                padding: 10,
                display: 'flex',
                alignItems: 'center',
                gap: 8
              }}
            >
              <Lock size={16} color="var(--brand-accent)" style={{ flexShrink: 0 }} />
              <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                Note: Personalized instructions guide response formatting and cannot override or
                disable the core ShiPu AI safety framework.
              </span>
            </div>
            <div style={{ height: 12 }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => {
                  onSavePreferences({
                    ...userPreferences,
                    customSystemPrompt: customInstructions
                  });
                  onToast('Personalized instructions saved!');
                }}
                style={{
                  borderRadius: 10,
                  border: 'none',
                  backgroundColor: 'var(--brand-accent)',
                  color: 'var(--on-primary)',
                  padding: '9px 16px',
                  fontSize: 12,
                  fontWeight: 600
                }}
              >
                Save Instructions
              </button>
            </div>
          </CardBox>

          <div style={{ height: 24 }} />

          {/* SECTION 5: PRIVACY & DATA MANAGEMENT */}
          <SectionHeader icon={<Lock size={16} />} title="PRIVACY & DATA MANAGEMENT" />
          <CardBox>
            <button
              type="button"
              onClick={() => {
                const json = onExportData();
                navigator.clipboard.writeText(json).catch(() => {});
                const blob = new Blob([json], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `shipu-ai-export-${currentUser.userId}.json`;
                a.click();
                URL.revokeObjectURL(url);
                onToast('Exported account data downloaded & copied!');
              }}
              style={{
                width: '100%',
                borderRadius: 10,
                border: 'none',
                backgroundColor: 'var(--surface-variant)',
                color: 'var(--text-secondary)',
                padding: '11px 16px',
                fontSize: 13,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8
              }}
            >
              <Download size={16} />
              <span>Export Account Data (JSON)</span>
            </button>
            <div style={{ height: 10 }} />
            <button
              type="button"
              onClick={() => setShowConfirmDeleteAccount(true)}
              style={{
                width: '100%',
                borderRadius: 10,
                border: 'none',
                backgroundColor: 'var(--error)',
                color: '#FFFFFF',
                padding: '11px 16px',
                fontSize: 13,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8
              }}
            >
              <Trash2 size={16} />
              <span>Delete Account &amp; All Data</span>
            </button>
          </CardBox>

          <div style={{ height: 24 }} />

          {/* SECTION 6: ABOUT SHIPU AI & ANDROID APP DOWNLOAD */}
          <SectionHeader icon={<Info size={16} />} title="ABOUT SHIPU AI" />
          <CardBox>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center'
              }}
            >
              <div
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 14,
                  backgroundColor: 'var(--surface-elevated)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <img
                  src="/ic_launcher.png"
                  alt="ShiPu AI Logo"
                  style={{ width: 38, height: 38, borderRadius: 10 }}
                />
              </div>
              <div style={{ height: 10 }} />
              <div style={{ fontSize: 16, fontWeight: 700 }}>ShiPu AI</div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Version 1.0.0</div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)', opacity: 0.8, marginTop: 4 }}>
                Production-Ready Personal AI Application
              </div>
              <div style={{ height: 14 }} />
              <a
                href={APK_DOWNLOAD_URL}
                download={APK_FILE_NAME}
                style={{
                  width: '100%',
                  borderRadius: 12,
                  background: 'linear-gradient(135deg, #4E8C8E, #3A6B69)',
                  color: '#F0EFEA',
                  textDecoration: 'none',
                  padding: '11px 16px',
                  fontSize: 13,
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8
                }}
              >
                <Smartphone size={16} />
                <span>Download ShiPu AI for Android (APK)</span>
                <Download size={15} />
              </a>
            </div>
          </CardBox>

          <div style={{ height: 24 }} />

          {/* SECTION 7: ABOUT DEVELOPER */}
          <AboutDeveloperSection />

          <div style={{ height: 32 }} />
        </div>
      </div>

      {/* Add Memory Dialog */}
      {showAddMemoryDialog && (
        <ModalDialog
          title="Add Personal Memory"
          onClose={() => setShowAddMemoryDialog(false)}
          confirmText="Save Memory"
          onConfirm={() => {
            if (newFactInput.trim()) {
              onAddMemory(newFactInput.trim(), 'preference');
              setNewFactInput('');
              setShowAddMemoryDialog(false);
            }
          }}
        >
          <textarea
            rows={3}
            value={newFactInput}
            onChange={(e) => setNewFactInput(e.target.value)}
            placeholder="e.g. 'Prefers Kotlin code examples'"
            style={{
              width: '100%',
              borderRadius: 8,
              border: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-pure)',
              color: 'var(--text-primary)',
              padding: 10,
              fontSize: 13
            }}
          />
        </ModalDialog>
      )}

      {/* Edit Memory Dialog */}
      {memoryToEdit && (
        <ModalDialog
          title="Edit Memory"
          onClose={() => setMemoryToEdit(null)}
          confirmText="Update"
          onConfirm={() => {
            if (editFact.trim()) {
              onUpdateMemory(memoryToEdit.memoryId, editFact.trim(), memoryToEdit.category);
              setMemoryToEdit(null);
            }
          }}
        >
          <textarea
            rows={3}
            value={editFact}
            onChange={(e) => setEditFact(e.target.value)}
            style={{
              width: '100%',
              borderRadius: 8,
              border: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-pure)',
              color: 'var(--text-primary)',
              padding: 10,
              fontSize: 13
            }}
          />
        </ModalDialog>
      )}

      {/* Clear Memories Confirmation */}
      {showConfirmClearMemories && (
        <ModalDialog
          title="Clear All Memories?"
          onClose={() => setShowConfirmClearMemories(false)}
          confirmText="Clear All"
          danger
          onConfirm={() => {
            onClearAllMemories();
            setShowConfirmClearMemories(false);
          }}
        >
          <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
            This will permanently delete all saved personal memory facts stored for your user
            account.
          </p>
        </ModalDialog>
      )}

      {/* Confirm Delete Account */}
      {showConfirmDeleteAccount && (
        <ModalDialog
          title="Permanently Delete Account?"
          onClose={() => setShowConfirmDeleteAccount(false)}
          confirmText="Delete Account"
          danger
          onConfirm={() => {
            setShowConfirmDeleteAccount(false);
            onDeleteAccount();
          }}
        >
          <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
            This action cannot be undone. All user data, conversations, messages, and memories will
            be permanently deleted.
          </p>
        </ModalDialog>
      )}
    </div>
  );
};

const SectionHeader: React.FC<{ icon: React.ReactNode; title: string }> = ({ icon, title }) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: 6,
      color: 'var(--brand-accent)',
      marginBottom: 8
    }}
  >
    {icon}
    <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.5px' }}>{title}</span>
  </div>
);

const CardBox: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div
    style={{
      borderRadius: 14,
      backgroundColor: 'var(--surface)',
      border: '1px solid var(--border-subtle)',
      padding: 16
    }}
  >
    {children}
  </div>
);

const Divider: React.FC = () => (
  <div
    style={{
      height: 1,
      backgroundColor: 'var(--border-subtle)',
      opacity: 0.5,
      margin: '12px 0'
    }}
  />
);

const ToggleSwitch: React.FC<{ checked: boolean; onChange: () => void; label: string }> = ({
  checked,
  onChange,
  label
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={onChange}
    style={{
      width: 48,
      height: 28,
      borderRadius: 999,
      border: 'none',
      backgroundColor: checked ? 'var(--brand-accent)' : 'var(--surface-variant)',
      position: 'relative',
      transition: 'background-color 180ms ease',
      flexShrink: 0
    }}
  >
    <span
      style={{
        position: 'absolute',
        top: 3,
        left: checked ? 23 : 3,
        width: 22,
        height: 22,
        borderRadius: '50%',
        backgroundColor: checked ? 'var(--on-primary)' : 'var(--text-secondary)',
        transition: 'left 180ms ease'
      }}
    />
  </button>
);

const ModalDialog: React.FC<{
  title: string;
  onClose: () => void;
  confirmText: string;
  onConfirm: () => void;
  danger?: boolean;
  children: React.ReactNode;
}> = ({ title, onClose, confirmText, onConfirm, danger, children }) => (
  <div
    style={{
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(0,0,0,0.6)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 70,
      padding: 16
    }}
    onClick={onClose}
  >
    <div
      style={{
        width: '100%',
        maxWidth: 380,
        borderRadius: 18,
        backgroundColor: 'var(--surface)',
        border: '1px solid var(--border-subtle)',
        padding: 20
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <h4 style={{ margin: '0 0 12px', fontSize: 16, fontWeight: 600 }}>{title}</h4>
      {children}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
        <button
          type="button"
          onClick={onClose}
          style={{ border: 'none', background: 'transparent', color: 'var(--text-secondary)' }}
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          style={{
            borderRadius: 8,
            border: 'none',
            backgroundColor: danger ? 'var(--error)' : 'var(--brand-accent)',
            color: danger ? '#fff' : 'var(--on-primary)',
            padding: '8px 14px',
            fontSize: 13,
            fontWeight: 600
          }}
        >
          {confirmText}
        </button>
      </div>
    </div>
  </div>
);
