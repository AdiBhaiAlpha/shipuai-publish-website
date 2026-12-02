import React, { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { type UserMemory } from '../types/models';

interface MemoryManagerDialogProps {
  memories: UserMemory[];
  onDismiss: () => void;
  onAddMemory: (fact: string, category: string) => void;
  onUpdateMemory: (memoryId: string, fact: string, category: string) => void;
  onDeleteMemory: (memoryId: string) => void;
  onClearAll: () => void;
}

export const MemoryManagerDialog: React.FC<MemoryManagerDialogProps> = ({
  memories,
  onDismiss,
  onAddMemory,
  onUpdateMemory,
  onDeleteMemory,
  onClearAll
}) => {
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newFactInput, setNewFactInput] = useState('');
  const [memoryToEdit, setMemoryToEdit] = useState<UserMemory | null>(null);
  const [editFactInput, setEditFactInput] = useState('');
  const [showConfirmClearAll, setShowConfirmClearAll] = useState(false);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0,0,0,0.6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 60,
        padding: 16
      }}
      onClick={onDismiss}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 440,
          borderRadius: 24,
          backgroundColor: 'var(--surface)',
          border: '1px solid var(--border-subtle)',
          padding: 20,
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '85dvh'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 8
          }}
        >
          <h3 style={{ margin: 0, fontSize: 17, fontWeight: 600 }}>Saved Memories</h3>
          {memories.length > 0 && (
            <button
              type="button"
              onClick={() => setShowConfirmClearAll(true)}
              title="Clear All"
              style={{
                border: 'none',
                background: 'transparent',
                color: 'var(--error)',
                padding: 6,
                display: 'inline-flex'
              }}
            >
              <Trash2 size={18} />
            </button>
          )}
        </div>

        <p style={{ margin: '0 0 12px', fontSize: 12, color: 'var(--text-secondary)' }}>
          ShiPu AI recalls facts automatically or from manually saved memories below.
        </p>

        <button
          type="button"
          onClick={() => setIsAddingNew(!isAddingNew)}
          style={{
            width: '100%',
            borderRadius: 8,
            border: 'none',
            backgroundColor: 'var(--brand-accent)',
            color: 'var(--on-primary)',
            padding: '10px 14px',
            fontSize: 13,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6
          }}
        >
          <Plus size={16} />
          <span>{isAddingNew ? 'Cancel' : 'Add New Fact'}</span>
        </button>

        {isAddingNew && (
          <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <textarea
              rows={2}
              value={newFactInput}
              onChange={(e) => setNewFactInput(e.target.value)}
              placeholder="e.g. User prefers Python and Kotlin for coding"
              style={{
                width: '100%',
                borderRadius: 8,
                border: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--bg-pure)',
                color: 'var(--text-primary)',
                padding: 10,
                fontSize: 13,
                outline: 'none'
              }}
            />
            <button
              type="button"
              onClick={() => {
                if (newFactInput.trim()) {
                  onAddMemory(newFactInput.trim(), 'general');
                  setNewFactInput('');
                  setIsAddingNew(false);
                }
              }}
              style={{
                alignSelf: 'flex-end',
                borderRadius: 8,
                border: 'none',
                backgroundColor: 'var(--brand-accent)',
                color: 'var(--on-primary)',
                padding: '7px 14px',
                fontSize: 12,
                fontWeight: 600
              }}
            >
              Save Memory
            </button>
          </div>
        )}

        <div style={{ height: 12 }} />

        <div style={{ overflowY: 'auto', maxHeight: 280, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {memories.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 24, fontSize: 13, color: 'var(--text-secondary)' }}>
              No saved memories yet.
            </div>
          ) : (
            memories.map((mem) => (
              <div
                key={mem.memoryId}
                style={{
                  borderRadius: 8,
                  backgroundColor: 'var(--surface)',
                  border: '1px solid var(--border-subtle)',
                  padding: 10
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 4
                  }}
                >
                  <span
                    style={{
                      borderRadius: 4,
                      backgroundColor: 'var(--surface-variant)',
                      border: '1px solid var(--border-subtle)',
                      padding: '2px 6px',
                      fontSize: 9,
                      fontWeight: 700,
                      color: 'var(--text-secondary)'
                    }}
                  >
                    {mem.category.toUpperCase()}
                  </span>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button
                      type="button"
                      onClick={() => {
                        setMemoryToEdit(mem);
                        setEditFactInput(mem.fact);
                      }}
                      style={{
                        width: 28,
                        height: 28,
                        border: 'none',
                        background: 'transparent',
                        color: 'var(--text-secondary)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteMemory(mem.memoryId)}
                      style={{
                        width: 28,
                        height: 28,
                        border: 'none',
                        background: 'transparent',
                        color: 'var(--error)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                <div style={{ fontSize: 13, color: 'var(--text-primary)' }}>{mem.fact}</div>
              </div>
            ))
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
          <button
            type="button"
            onClick={onDismiss}
            style={{
              border: 'none',
              background: 'transparent',
              color: 'var(--text-secondary)',
              fontSize: 13,
              padding: '6px 12px'
            }}
          >
            Close
          </button>
        </div>
      </div>

      {memoryToEdit && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 70,
            padding: 16
          }}
          onClick={() => setMemoryToEdit(null)}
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
            <h4 style={{ margin: '0 0 12px', fontSize: 16 }}>Edit Memory</h4>
            <textarea
              rows={3}
              value={editFactInput}
              onChange={(e) => setEditFactInput(e.target.value)}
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
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 14 }}>
              <button
                type="button"
                onClick={() => setMemoryToEdit(null)}
                style={{ border: 'none', background: 'transparent', color: 'var(--text-secondary)' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (editFactInput.trim()) {
                    onUpdateMemory(memoryToEdit.memoryId, editFactInput.trim(), memoryToEdit.category);
                  }
                  setMemoryToEdit(null);
                }}
                style={{
                  borderRadius: 8,
                  border: 'none',
                  backgroundColor: 'var(--brand-accent)',
                  color: 'var(--on-primary)',
                  padding: '8px 14px',
                  fontSize: 13
                }}
              >
                Update
              </button>
            </div>
          </div>
        </div>
      )}

      {showConfirmClearAll && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 70,
            padding: 16
          }}
          onClick={() => setShowConfirmClearAll(false)}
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
            <h4 style={{ margin: '0 0 8px', fontSize: 16 }}>Clear All Memories?</h4>
            <p style={{ margin: '0 0 16px', fontSize: 13, color: 'var(--text-secondary)' }}>
              Are you sure you want to delete all saved memories? The AI will forget previously
              saved long-term context.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                type="button"
                onClick={() => setShowConfirmClearAll(false)}
                style={{ border: 'none', background: 'transparent', color: 'var(--text-secondary)' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearAll();
                  setShowConfirmClearAll(false);
                }}
                style={{
                  borderRadius: 8,
                  border: 'none',
                  backgroundColor: 'var(--error)',
                  color: '#fff',
                  padding: '8px 14px',
                  fontSize: 13
                }}
              >
                Clear All
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
