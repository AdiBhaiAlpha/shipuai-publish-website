import React, { useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Pencil,
  Plus,
  Search,
  Settings,
  Trash2,
  X
} from 'lucide-react';
import {
  type AdminSystemPrompt,
  type AuditLogEntry,
  type KnowledgeEntry,
  SUPER_ADMIN_EMAIL,
  type User
} from '../types/models';

interface AdminDashboardScreenProps {
  currentUser: User;
  systemPrompt: AdminSystemPrompt;
  knowledgeList: KnowledgeEntry[];
  auditLogs: AuditLogEntry[];
  customApiKey: string;
  onSaveSystemPrompt: (content: string) => void;
  onSaveKnowledge: (entry: Omit<KnowledgeEntry, 'updatedAt'>) => void;
  onDeleteKnowledge: (knowledgeId: string) => void;
  onSaveApiKey: (key: string) => void;
  onRevokeApiKey: () => void;
  onBack: () => void;
}

const TABS = [
  'Overview',
  'System Prompt',
  'AI Config',
  'Knowledge Base',
  'API Config',
  'Security',
  'Audit Logs',
  'App Config'
];

export const AdminDashboardScreen: React.FC<AdminDashboardScreenProps> = ({
  currentUser,
  systemPrompt,
  knowledgeList,
  auditLogs,
  customApiKey,
  onSaveSystemPrompt,
  onSaveKnowledge,
  onDeleteKnowledge,
  onSaveApiKey,
  onRevokeApiKey,
  onBack
}) => {
  const isSuperAdmin = currentUser.email.trim().toLowerCase() === SUPER_ADMIN_EMAIL;
  const [selectedTab, setSelectedTab] = useState(0);
  const [promptDraft, setPromptDraft] = useState(systemPrompt.content);
  const [showPromptConfirm, setShowPromptConfirm] = useState(false);
  const [knowledgeSearch, setKnowledgeSearch] = useState('');
  const [showKnowledgeModal, setShowKnowledgeModal] = useState(false);
  const [editingKnowledge, setEditingKnowledge] = useState<KnowledgeEntry | null>(null);
  const [kTitle, setKTitle] = useState('');
  const [kCategory, setKCategory] = useState('General');
  const [kTags, setKTags] = useState('');
  const [kContent, setKContent] = useState('');

  const [showKeyInput, setShowKeyInput] = useState(false);
  const [newKeyInput, setNewKeyInput] = useState('');
  const [keyVisible, setKeyVisible] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  const apiKeyConfigured = customApiKey.trim().length > 0;
  const apiKeyMasked = apiKeyConfigured
    ? `${customApiKey.slice(0, 6)}••••${customApiKey.slice(-4)}`
    : 'Environment Key';

  if (!isSuperAdmin) {
    return (
      <div
        style={{
          height: '100dvh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
          textAlign: 'center',
          backgroundColor: 'var(--bg-pure)'
        }}
      >
        <Lock size={64} color="var(--error)" />
        <h2 style={{ margin: '16px 0 8px' }}>Access Denied</h2>
        <p style={{ margin: '0 0 24px', color: 'var(--text-secondary)' }}>
          This account does not have Super Admin privileges.
        </p>
        <button
          type="button"
          onClick={onBack}
          style={{
            borderRadius: 10,
            border: 'none',
            backgroundColor: 'var(--brand-accent)',
            color: 'var(--on-primary)',
            padding: '10px 18px',
            fontWeight: 600
          }}
        >
          Return to App
        </button>
      </div>
    );
  }

  const filteredKnowledge = knowledgeList.filter(
    (k) =>
      !knowledgeSearch.trim() ||
      k.title.toLowerCase().includes(knowledgeSearch.toLowerCase()) ||
      k.category.toLowerCase().includes(knowledgeSearch.toLowerCase()) ||
      k.tags.toLowerCase().includes(knowledgeSearch.toLowerCase())
  );

  return (
    <div
      style={{
        height: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'var(--bg-pure)'
      }}
    >
      <header
        style={{
          height: 60,
          backgroundColor: 'var(--surface)',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 12px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            onClick={onBack}
            aria-label="Close Admin Console"
            style={{
              width: 40,
              height: 40,
              border: 'none',
              background: 'transparent',
              color: 'var(--text-primary)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <X size={20} />
          </button>
          <Settings size={20} color="var(--brand-accent)" />
          <span style={{ fontSize: 18, fontWeight: 700 }}>Super Admin Console</span>
        </div>
      </header>

      {bannerMsg && (
        <div
          style={{
            backgroundColor: 'var(--surface-elevated)',
            borderBottom: '1px solid var(--border-subtle)',
            padding: '12px 16px',
            display: 'flex',
            alignItems: 'center',
            gap: 10
          }}
        >
          <CheckCircle2 size={18} color="var(--brand-accent)" />
          <span style={{ flex: 1, fontSize: 13 }}>{bannerMsg}</span>
          <button
            type="button"
            onClick={() => setBannerMsg(null)}
            style={{ border: 'none', background: 'transparent', color: 'var(--text-secondary)' }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Tab Row */}
      <div
        style={{
          display: 'flex',
          gap: 8,
          overflowX: 'auto',
          backgroundColor: 'var(--surface)',
          padding: '10px 16px',
          borderBottom: '1px solid var(--border-subtle)'
        }}
      >
        {TABS.map((tab, idx) => {
          const selected = selectedTab === idx;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setSelectedTab(idx)}
              style={{
                borderRadius: 10,
                border: selected ? '1px solid var(--brand-accent)' : '1px solid var(--border-subtle)',
                backgroundColor: selected ? 'rgba(86, 148, 146, 0.2)' : 'transparent',
                color: selected ? 'var(--brand-accent-light)' : 'var(--text-secondary)',
                padding: '7px 12px',
                fontSize: 12,
                fontWeight: 600,
                whiteSpace: 'nowrap'
              }}
            >
              {tab}
            </button>
          );
        })}
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
        <div style={{ maxWidth: 820, margin: '0 auto' }}>
          {selectedTab === 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div
                style={{
                  borderRadius: 14,
                  backgroundColor: 'var(--surface-elevated)',
                  padding: 20
                }}
              >
                <div style={{ fontSize: 18, fontWeight: 700 }}>Super Admin Welcome</div>
                <p style={{ margin: '8px 0 0', fontSize: 13, color: 'var(--text-secondary)' }}>
                  You are securely authenticated as Super Admin. Administrative updates apply across
                  your active ShiPu AI workspace and are logged.
                </p>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
                <StatCard
                  title="System Prompt"
                  value={`v${systemPrompt.version}`}
                  subtitle="Active & Secure"
                  onClick={() => setSelectedTab(1)}
                />
                <StatCard
                  title="Knowledge Base"
                  value={`${knowledgeList.length} items`}
                  subtitle="Domain Context"
                  onClick={() => setSelectedTab(3)}
                />
                <StatCard
                  title="AI Engine"
                  value={apiKeyConfigured ? 'Custom Key' : 'Server Key'}
                  subtitle={apiKeyMasked}
                  onClick={() => setSelectedTab(4)}
                />
                <StatCard
                  title="Audit Logs"
                  value={`${auditLogs.length} events`}
                  subtitle="Verified"
                  onClick={() => setSelectedTab(6)}
                />
              </div>
            </div>
          )}

          {selectedTab === 1 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontSize: 16, fontWeight: 700 }}>System Prompt Management</div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Controls core AI personality, tone, and system instructions.
              </div>
              <div
                style={{
                  borderRadius: 14,
                  backgroundColor: 'var(--surface)',
                  border: '1px solid var(--border-subtle)',
                  padding: 16
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 12 }}>
                  <span style={{ color: 'var(--brand-accent)', fontWeight: 700 }}>
                    Version {systemPrompt.version}
                  </span>
                  <span style={{ color: 'var(--text-secondary)' }}>
                    Updated by {systemPrompt.updatedBy}
                  </span>
                </div>
                <textarea
                  rows={10}
                  value={promptDraft}
                  onChange={(e) => setPromptDraft(e.target.value)}
                  style={{
                    width: '100%',
                    borderRadius: 10,
                    border: '1px solid var(--border-subtle)',
                    backgroundColor: 'var(--bg-pure)',
                    color: 'var(--text-primary)',
                    padding: 12,
                    fontSize: 13
                  }}
                />
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 12 }}>
                  <button
                    type="button"
                    onClick={() => setPromptDraft(systemPrompt.content)}
                    style={{
                      borderRadius: 10,
                      border: '1px solid var(--border-subtle)',
                      background: 'transparent',
                      color: 'var(--text-secondary)',
                      padding: '8px 14px'
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!promptDraft.trim() || promptDraft === systemPrompt.content}
                    onClick={() => setShowPromptConfirm(true)}
                    style={{
                      borderRadius: 10,
                      border: 'none',
                      backgroundColor: 'var(--brand-accent)',
                      color: 'var(--on-primary)',
                      padding: '8px 16px',
                      fontWeight: 600
                    }}
                  >
                    Save &amp; Apply
                  </button>
                </div>
              </div>
            </div>
          )}

          {selectedTab === 2 && (
            <div
              style={{
                borderRadius: 14,
                backgroundColor: 'var(--surface)',
                border: '1px solid var(--border-subtle)',
                padding: 16,
                display: 'flex',
                flexDirection: 'column',
                gap: 14
              }}
            >
              <div>
                <div style={{ fontWeight: 600 }}>Default Model</div>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                  ShiPu Core Engine (openrouter/free)
                </div>
              </div>
              <div>
                <div style={{ fontWeight: 600 }}>Default Temperature</div>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                  0.7 (Balanced creativity and accuracy)
                </div>
              </div>
              <div>
                <div style={{ fontWeight: 600 }}>Max Context Tokens</div>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>2048 tokens</div>
              </div>
            </div>
          )}

          {selectedTab === 3 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 16, fontWeight: 700 }}>Knowledge Base</span>
                <button
                  type="button"
                  onClick={() => {
                    setEditingKnowledge(null);
                    setKTitle('');
                    setKCategory('General');
                    setKTags('');
                    setKContent('');
                    setShowKnowledgeModal(true);
                  }}
                  style={{
                    borderRadius: 10,
                    border: 'none',
                    backgroundColor: 'var(--brand-accent)',
                    color: 'var(--on-primary)',
                    padding: '8px 14px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: 13,
                    fontWeight: 600
                  }}
                >
                  <Plus size={16} />
                  <span>Add Knowledge</span>
                </button>
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  borderRadius: 10,
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'var(--surface)',
                  padding: '8px 12px'
                }}
              >
                <Search size={16} color="var(--text-secondary)" />
                <input
                  type="text"
                  value={knowledgeSearch}
                  onChange={(e) => setKnowledgeSearch(e.target.value)}
                  placeholder="Search knowledge by title, category, or tags..."
                  style={{
                    flex: 1,
                    border: 'none',
                    outline: 'none',
                    background: 'transparent',
                    color: 'var(--text-primary)',
                    fontSize: 13
                  }}
                />
              </div>

              {filteredKnowledge.length === 0 ? (
                <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-secondary)' }}>
                  No knowledge entries found.
                </div>
              ) : (
                filteredKnowledge.map((item) => (
                  <div
                    key={item.knowledgeId}
                    style={{
                      borderRadius: 12,
                      backgroundColor: 'var(--surface)',
                      border: '1px solid var(--border-subtle)',
                      padding: 16
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ fontSize: 14 }}>{item.title}</strong>
                      <span
                        style={{
                          borderRadius: 8,
                          padding: '3px 8px',
                          fontSize: 11,
                          backgroundColor: 'var(--surface-elevated)',
                          color: 'var(--brand-accent)'
                        }}
                      >
                        {item.status}
                      </span>
                    </div>
                    <p style={{ margin: '6px 0 10px', fontSize: 13, color: 'var(--text-secondary)' }}>
                      {item.content}
                    </p>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        Category: {item.category} • Tags: {item.tags}
                      </span>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingKnowledge(item);
                            setKTitle(item.title);
                            setKCategory(item.category);
                            setKTags(item.tags);
                            setKContent(item.content);
                            setShowKnowledgeModal(true);
                          }}
                          style={{ border: 'none', background: 'transparent', color: 'var(--text-secondary)' }}
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteKnowledge(item.knowledgeId);
                            setBannerMsg('Knowledge deleted successfully');
                          }}
                          style={{ border: 'none', background: 'transparent', color: 'var(--error)' }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {selectedTab === 4 && (
            <div
              style={{
                borderRadius: 14,
                backgroundColor: 'var(--surface)',
                border: '1px solid var(--border-subtle)',
                padding: 16
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 600 }}>AI Engine Status</div>
                  <div style={{ fontSize: 13, color: 'var(--brand-accent)', marginTop: 4 }}>
                    {apiKeyConfigured ? 'Connected (Custom Override)' : 'Connected (Vercel Env)'}
                  </div>
                </div>
                <span
                  style={{
                    borderRadius: 8,
                    backgroundColor: 'var(--surface-variant)',
                    padding: '6px 10px',
                    fontFamily: 'monospace',
                    fontSize: 12
                  }}
                >
                  {apiKeyMasked}
                </span>
              </div>
              <div style={{ height: 16 }} />
              {!showKeyInput ? (
                <div style={{ display: 'flex', gap: 10 }}>
                  <button
                    type="button"
                    onClick={() => setShowKeyInput(true)}
                    style={{
                      flex: 1,
                      borderRadius: 10,
                      border: 'none',
                      backgroundColor: 'var(--brand-accent)',
                      color: 'var(--on-primary)',
                      padding: '10px 14px',
                      fontWeight: 600
                    }}
                  >
                    {apiKeyConfigured ? 'Rotate Credential' : 'Configure Credential Override'}
                  </button>
                  {apiKeyConfigured && (
                    <button
                      type="button"
                      onClick={() => {
                        onRevokeApiKey();
                        setBannerMsg('Service credential override revoked');
                      }}
                      style={{
                        borderRadius: 10,
                        border: '1px solid var(--error)',
                        background: 'transparent',
                        color: 'var(--error)',
                        padding: '10px 14px'
                      }}
                    >
                      Revoke
                    </button>
                  )}
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      type={keyVisible ? 'text' : 'password'}
                      value={newKeyInput}
                      onChange={(e) => setNewKeyInput(e.target.value)}
                      placeholder="Enter Service Credential"
                      style={{
                        flex: 1,
                        borderRadius: 10,
                        border: '1px solid var(--border-subtle)',
                        backgroundColor: 'var(--bg-pure)',
                        color: 'var(--text-primary)',
                        padding: '10px 12px'
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setKeyVisible(!keyVisible)}
                      style={{
                        borderRadius: 10,
                        border: '1px solid var(--border-subtle)',
                        background: 'transparent',
                        color: 'var(--text-secondary)',
                        padding: '0 12px'
                      }}
                    >
                      {keyVisible ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                    <button
                      type="button"
                      onClick={() => setShowKeyInput(false)}
                      style={{ border: 'none', background: 'transparent', color: 'var(--text-secondary)' }}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={!newKeyInput.trim()}
                      onClick={() => {
                        onSaveApiKey(newKeyInput.trim());
                        setNewKeyInput('');
                        setShowKeyInput(false);
                        setBannerMsg('Service credential saved securely');
                      }}
                      style={{
                        borderRadius: 10,
                        border: 'none',
                        backgroundColor: 'var(--brand-accent)',
                        color: 'var(--on-primary)',
                        padding: '8px 14px',
                        fontWeight: 600
                      }}
                    >
                      Securely Save
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {selectedTab === 5 && (
            <div
              style={{
                borderRadius: 14,
                backgroundColor: 'var(--surface)',
                border: '1px solid var(--border-subtle)',
                padding: 16
              }}
            >
              <div style={{ fontWeight: 600 }}>Primary Super Admin Account</div>
              <div style={{ color: 'var(--brand-accent)', marginTop: 4 }}>{SUPER_ADMIN_EMAIL}</div>
              <div style={{ fontWeight: 600, marginTop: 14 }}>Authorization Rule</div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
                Strictly enforced via Firebase Auth verified email and Firestore security rules across
                both Android and Web clients.
              </div>
            </div>
          )}

          {selectedTab === 6 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {auditLogs.length === 0 ? (
                <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-secondary)' }}>
                  No audit logs recorded yet.
                </div>
              ) : (
                auditLogs.map((log) => (
                  <div
                    key={log.logId}
                    style={{
                      borderRadius: 12,
                      backgroundColor: 'var(--surface)',
                      border: '1px solid var(--border-subtle)',
                      padding: 14
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                      <strong style={{ color: 'var(--brand-accent)' }}>{log.action}</strong>
                      <span style={{ color: 'var(--text-secondary)', fontSize: 12 }}>
                        {new Date(log.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <div style={{ fontSize: 13, marginTop: 4 }}>{log.details}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 4 }}>
                      By: {log.userEmail}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {selectedTab === 7 && (
            <div
              style={{
                borderRadius: 14,
                backgroundColor: 'var(--surface)',
                border: '1px solid var(--border-subtle)',
                padding: 16
              }}
            >
              <div style={{ fontWeight: 700 }}>ShiPu AI Web &amp; Android</div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 6 }}>
                Version: 1.0.0 (Production)
              </div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
                Sync Engine: Cloud Firestore + Local Cache (Android &amp; Web Parity)
              </div>
            </div>
          )}
        </div>
      </div>

      {showPromptConfirm && (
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
        >
          <div
            style={{
              width: '100%',
              maxWidth: 400,
              borderRadius: 18,
              backgroundColor: 'var(--surface)',
              border: '1px solid var(--border-subtle)',
              padding: 20
            }}
          >
            <h4 style={{ margin: '0 0 8px' }}>Confirm System Prompt Update</h4>
            <p style={{ margin: '0 0 16px', fontSize: 13, color: 'var(--text-secondary)' }}>
              You are about to modify the core system prompt for ShiPu AI. Are you sure you wish to
              apply this change?
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                type="button"
                onClick={() => setShowPromptConfirm(false)}
                style={{ border: 'none', background: 'transparent', color: 'var(--text-secondary)' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onSaveSystemPrompt(promptDraft);
                  setShowPromptConfirm(false);
                  setBannerMsg('System prompt updated successfully');
                }}
                style={{
                  borderRadius: 8,
                  border: 'none',
                  backgroundColor: 'var(--brand-accent)',
                  color: 'var(--on-primary)',
                  padding: '8px 14px',
                  fontWeight: 600
                }}
              >
                Apply Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {showKnowledgeModal && (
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
        >
          <div
            style={{
              width: '100%',
              maxWidth: 420,
              borderRadius: 18,
              backgroundColor: 'var(--surface)',
              border: '1px solid var(--border-subtle)',
              padding: 20,
              display: 'flex',
              flexDirection: 'column',
              gap: 10
            }}
          >
            <h4 style={{ margin: 0 }}>
              {editingKnowledge ? 'Edit Knowledge Entry' : 'Add Knowledge Entry'}
            </h4>
            <input
              type="text"
              value={kTitle}
              onChange={(e) => setKTitle(e.target.value)}
              placeholder="Title"
              style={{
                borderRadius: 8,
                border: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--bg-pure)',
                color: 'var(--text-primary)',
                padding: '9px 10px'
              }}
            />
            <input
              type="text"
              value={kCategory}
              onChange={(e) => setKCategory(e.target.value)}
              placeholder="Category"
              style={{
                borderRadius: 8,
                border: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--bg-pure)',
                color: 'var(--text-primary)',
                padding: '9px 10px'
              }}
            />
            <input
              type="text"
              value={kTags}
              onChange={(e) => setKTags(e.target.value)}
              placeholder="Tags (comma separated)"
              style={{
                borderRadius: 8,
                border: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--bg-pure)',
                color: 'var(--text-primary)',
                padding: '9px 10px'
              }}
            />
            <textarea
              rows={5}
              value={kContent}
              onChange={(e) => setKContent(e.target.value)}
              placeholder="Knowledge Content"
              style={{
                borderRadius: 8,
                border: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--bg-pure)',
                color: 'var(--text-primary)',
                padding: '9px 10px'
              }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
              <button
                type="button"
                onClick={() => setShowKnowledgeModal(false)}
                style={{ border: 'none', background: 'transparent', color: 'var(--text-secondary)' }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!kTitle.trim() || !kContent.trim()}
                onClick={() => {
                  onSaveKnowledge({
                    knowledgeId: editingKnowledge?.knowledgeId || `know_${Date.now()}`,
                    title: kTitle.trim(),
                    category: kCategory.trim() || 'General',
                    tags: kTags.trim(),
                    content: kContent.trim(),
                    status: 'ENABLED'
                  });
                  setShowKnowledgeModal(false);
                  setBannerMsg('Knowledge saved successfully');
                }}
                style={{
                  borderRadius: 8,
                  border: 'none',
                  backgroundColor: 'var(--brand-accent)',
                  color: 'var(--on-primary)',
                  padding: '8px 14px',
                  fontWeight: 600
                }}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const StatCard: React.FC<{
  title: string;
  value: string;
  subtitle: string;
  onClick: () => void;
}> = ({ title, value, subtitle, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    style={{
      borderRadius: 12,
      backgroundColor: 'var(--surface)',
      border: '1px solid var(--border-subtle)',
      padding: 16,
      textAlign: 'left',
      color: 'var(--text-primary)'
    }}
  >
    <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{title}</div>
    <div style={{ fontSize: 16, fontWeight: 700, marginTop: 8 }}>{value}</div>
    <div style={{ fontSize: 12, color: 'var(--brand-accent)', marginTop: 4 }}>{subtitle}</div>
  </button>
);
