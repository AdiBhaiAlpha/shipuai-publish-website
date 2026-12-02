import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Copy,
  Lightbulb,
  Mic,
  MoreHorizontal,
  RefreshCw,
  Send,
  Square,
  ThumbsDown,
  ThumbsUp,
  User as UserIcon,
  X
} from 'lucide-react';
import { type Message, type QueuedPrompt } from '../types/models';
import { MarkdownText } from './MarkdownText';

function formatTimestamp(ms: number): string {
  if (!ms || ms <= 0) return '';
  try {
    return new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  } catch {
    return '';
  }
}

export const EmptyChatView: React.FC<{ onPromptSelected: (prompt: string) => void }> = ({
  onPromptSelected
}) => {
  const suggestions = [
    'Explain Quantum Computing in plain terms',
    'Write a Python script for async Web Scraping',
    'Give me 5 strategies for deep focus at work',
    'Help me draft a polite project status email'
  ];

  return (
    <div
      style={{
        width: '100%',
        maxWidth: 720,
        margin: '0 auto',
        padding: '24px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center'
      }}
    >
      <div
        style={{
          width: 56,
          height: 56,
          borderRadius: 14,
          backgroundColor: 'rgba(39, 42, 46, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        <img
          src="/ic_launcher.png"
          alt="ShiPu AI Logo"
          style={{ width: 44, height: 44, borderRadius: 10 }}
        />
      </div>

      <div style={{ height: 16 }} />

      <div className="font-display" style={{ fontSize: 18, fontWeight: 600 }}>
        Welcome to ShiPu AI
      </div>
      <div
        style={{
          fontSize: 12,
          color: 'var(--text-secondary)',
          marginTop: 4,
          marginBottom: 24
        }}
      >
        Your personal AI workspace with context memory and markdown support.
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 8,
          justifyContent: 'center',
          width: '100%'
        }}
      >
        {suggestions.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            onClick={() => onPromptSelected(suggestion)}
            style={{
              borderRadius: 10,
              backgroundColor: 'var(--surface)',
              border: '1px solid var(--border-subtle)',
              padding: '10px 14px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              color: 'var(--text-primary)',
              fontSize: 12,
              textAlign: 'left'
            }}
          >
            <Lightbulb size={15} color="var(--text-secondary)" style={{ flexShrink: 0 }} />
            <span>{suggestion}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export const ChatMessageItem: React.FC<{
  message: Message;
  isHighlighted?: boolean;
  onRegenerate: () => void;
  onToast: (msg: string) => void;
}> = ({ message, isHighlighted = false, onRegenerate, onToast }) => {
  const isUser = message.role === 'user';
  const [liked, setLiked] = useState<boolean | null>(null);

  const copyText = (text: string, label: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    onToast(label);
  };

  return (
    <div
      id={`msg-${message.messageId}`}
      style={{
        display: 'flex',
        justifyContent: isUser ? 'flex-end' : 'flex-start',
        padding: '6px 16px',
        width: '100%'
      }}
    >
      {!isUser && (
        <div
          style={{
            width: 28,
            height: 28,
            borderRadius: 8,
            backgroundColor: 'rgba(39, 42, 46, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 10,
            flexShrink: 0
          }}
        >
          <img
            src="/ic_launcher.png"
            alt="ShiPu AI Avatar"
            style={{ width: 20, height: 20, borderRadius: 5 }}
          />
        </div>
      )}

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: isUser ? 'flex-end' : 'flex-start',
          maxWidth: 'min(760px, 84%)'
        }}
      >
        <div
          style={{
            borderRadius: isUser ? '14px 14px 2px 14px' : '14px 14px 14px 2px',
            backgroundColor: isUser ? 'var(--user-bubble)' : 'var(--assistant-bubble)',
            border: isHighlighted
              ? '2px solid var(--brand-accent)'
              : '1px solid var(--border-subtle)',
            padding: '10px 14px',
            width: '100%'
          }}
        >
          <MarkdownText markdown={message.content} />
        </div>

        {isUser ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              marginTop: 4,
              color: 'var(--text-secondary)',
              fontSize: 11
            }}
          >
            <span style={{ opacity: 0.7 }}>{formatTimestamp(message.createdAt)}</span>
            <button
              type="button"
              onClick={() => copyText(message.content, 'Copied')}
              title="Copy message"
              style={{
                border: 'none',
                background: 'transparent',
                color: 'var(--text-secondary)',
                padding: 4,
                display: 'inline-flex',
                opacity: 0.75
              }}
            >
              <Copy size={12} />
            </button>
          </div>
        ) : (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              marginTop: 4,
              color: 'var(--text-secondary)',
              fontSize: 11
            }}
          >
            <span style={{ opacity: 0.7, marginRight: 4 }}>
              {formatTimestamp(message.createdAt)}
            </span>
            <ActionTinyButton
              title="Copy message text"
              onClick={() => copyText(message.content, 'Copied to clipboard')}
            >
              <Copy size={13} />
            </ActionTinyButton>
            <ActionTinyButton title="Regenerate response" onClick={onRegenerate}>
              <RefreshCw size={13} />
            </ActionTinyButton>
            <ActionTinyButton
              title="Helpful response"
              active={liked === true}
              onClick={() => {
                const next = liked === true ? null : true;
                setLiked(next);
                onToast(next === true ? 'Feedback: Helpful' : 'Feedback reset');
              }}
            >
              <ThumbsUp size={13} />
            </ActionTinyButton>
            <ActionTinyButton
              title="Unhelpful response"
              error={liked === false}
              onClick={() => {
                const next = liked === false ? null : false;
                setLiked(next);
                onToast(next === false ? 'Feedback noted' : 'Feedback reset');
              }}
            >
              <ThumbsDown size={13} />
            </ActionTinyButton>
            <ActionTinyButton
              title="More message options"
              onClick={() => copyText(message.content, 'Full message copied')}
            >
              <MoreHorizontal size={13} />
            </ActionTinyButton>
          </div>
        )}
      </div>

      {isUser && (
        <div
          style={{
            width: 28,
            height: 28,
            borderRadius: '50%',
            backgroundColor: 'var(--surface-variant)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginLeft: 10,
            flexShrink: 0
          }}
        >
          <UserIcon size={15} color="var(--text-secondary)" />
        </div>
      )}
    </div>
  );
};

const ActionTinyButton: React.FC<{
  title: string;
  onClick: () => void;
  active?: boolean;
  error?: boolean;
  children: React.ReactNode;
}> = ({ title, onClick, active, error, children }) => (
  <button
    type="button"
    title={title}
    aria-label={title}
    onClick={onClick}
    style={{
      width: 28,
      height: 28,
      borderRadius: 6,
      border: 'none',
      background: 'transparent',
      color: active ? 'var(--brand-accent)' : error ? 'var(--error)' : 'var(--text-secondary)',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center'
    }}
  >
    {children}
  </button>
);

export const StreamingMessageItem: React.FC<{ streamingChunk: string }> = ({
  streamingChunk
}) => (
  <div style={{ display: 'flex', justifyContent: 'flex-start', padding: '6px 16px', width: '100%' }}>
    <div
      style={{
        width: 28,
        height: 28,
        borderRadius: 8,
        backgroundColor: 'rgba(39, 42, 46, 0.6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 10,
        flexShrink: 0
      }}
    >
      <img
        src="/ic_launcher.png"
        alt="ShiPu AI Generating Response"
        style={{
          width: 20,
          height: 20,
          borderRadius: 5,
          animation: 'avatarBreathe 1.6s ease-in-out infinite'
        }}
      />
    </div>

    <div
      style={{
        borderRadius: '14px 14px 14px 2px',
        backgroundColor: 'var(--assistant-bubble)',
        border: '1px solid var(--border-subtle)',
        padding: '10px 14px',
        maxWidth: 'min(760px, 84%)'
      }}
    >
      {streamingChunk.length === 0 ? (
        <span style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
          ShiPu AI is thinking...
        </span>
      ) : (
        <MarkdownText markdown={`${streamingChunk} ▍`} />
      )}
    </div>
  </div>
);

interface VoiceOption {
  id: 'AUTO' | 'ENGLISH' | 'BANGLA' | 'HINDI' | 'URDU';
  shortLabel: string;
  displayName: string;
  localeTag: string;
}

const VOICE_OPTIONS: VoiceOption[] = [
  { id: 'AUTO', shortLabel: 'Auto', displayName: 'Auto (EN/BN/HI/UR)', localeTag: '' },
  { id: 'ENGLISH', shortLabel: 'EN', displayName: 'English', localeTag: 'en-US' },
  { id: 'BANGLA', shortLabel: 'বাংলা', displayName: 'Bangla', localeTag: 'bn-BD' },
  { id: 'HINDI', shortLabel: 'हिन्दी', displayName: 'Hindi', localeTag: 'hi-IN' },
  { id: 'URDU', shortLabel: 'اردو', displayName: 'Urdu (PK)', localeTag: 'ur-PK' }
];

interface SpeechRecLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }> }) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export const ChatInputBar: React.FC<{
  inputPrompt: string;
  onInputChanged: (val: string) => void;
  onSendText: (text: string, isSteer: boolean) => void;
  isStreaming: boolean;
  onStop: () => void;
  queuedPrompts: QueuedPrompt[];
  onPrioritizeSteer: (id: string) => void;
  onRemoveQueued: (id: string) => void;
  onToast: (msg: string) => void;
}> = ({
  inputPrompt,
  onInputChanged,
  onSendText,
  isStreaming,
  onStop,
  queuedPrompts,
  onPrioritizeSteer,
  onRemoveQueued,
  onToast
}) => {
  const [isListening, setIsListening] = useState(false);
  const [voiceLang, setVoiceLang] = useState<VoiceOption>(VOICE_OPTIONS[0]);
  const [transcript, setTranscript] = useState('');
  const [voiceStatus, setVoiceStatus] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecLike | null>(null);
  const shouldKeepListeningRef = useRef(false);

  const startVoiceSession = (langOpt: VoiceOption) => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecLike;
      webkitSpeechRecognition?: new () => SpeechRecLike;
    };
    const RecCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!RecCtor) {
      setVoiceStatus('Speech recognition is unavailable in this browser.');
      onToast('Voice input requires Chrome, Edge, or Safari.');
      return;
    }

    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }

    const rec = new RecCtor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = langOpt.localeTag || navigator.language || 'en-US';
    shouldKeepListeningRef.current = true;
    setIsListening(true);
    setVoiceStatus(null);

    let committed = '';
    rec.onresult = (event) => {
      let interim = '';
      let finalChunk = '';
      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i];
        const piece = res[0]?.transcript || '';
        if (res.isFinal) {
          finalChunk += piece + ' ';
        } else {
          interim += piece;
        }
      }
      committed = finalChunk.trim();
      setTranscript([committed, interim.trim()].filter(Boolean).join(' ').trim());
    };

    rec.onerror = (ev) => {
      if (ev.error === 'not-allowed') {
        setVoiceStatus('Microphone permission is required.');
        shouldKeepListeningRef.current = false;
        setIsListening(false);
      }
    };

    rec.onend = () => {
      if (shouldKeepListeningRef.current) {
        try {
          rec.start();
        } catch {
          shouldKeepListeningRef.current = false;
          setIsListening(false);
        }
      }
    };

    recognitionRef.current = rec;
    try {
      rec.start();
    } catch {
      setVoiceStatus('Unable to start speech recognition.');
      shouldKeepListeningRef.current = false;
      setIsListening(false);
    }
  };

  useEffect(() => {
    return () => {
      shouldKeepListeningRef.current = false;
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
    };
  }, []);

  const stopVoiceInternal = (): string => {
    shouldKeepListeningRef.current = false;
    setIsListening(false);
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    const captured = transcript.trim();
    setTranscript('');
    return captured;
  };

  const stopVoiceToInputBox = () => {
    const captured = stopVoiceInternal();
    if (captured) {
      const merged = [inputPrompt.trim(), captured].filter(Boolean).join(' ');
      onInputChanged(merged);
    }
  };

  const sendVoiceDirectly = () => {
    const captured = stopVoiceInternal();
    const combined = [inputPrompt.trim(), captured].filter(Boolean).join(' ').trim();
    if (combined) {
      onInputChanged('');
      onSendText(combined, false);
    } else {
      onToast('Speak a message before sending');
    }
  };

  const submitCurrent = (isSteer = false) => {
    const text = inputPrompt.trim();
    if (!text) return;
    onInputChanged('');
    onSendText(text, isSteer);
  };

  return (
    <div
      style={{
        width: '100%',
        backgroundColor: 'var(--bg-pure)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)'
      }}
    >
      <div style={{ maxWidth: 860, margin: '0 auto', width: '100%' }}>
        {/* Follow-up Prompt Queue & Steering Tray */}
        {queuedPrompts.length > 0 && (
          <div style={{ padding: '4px 16px', display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
              {isStreaming
                ? `Queued (${queuedPrompts.length}) · Will send without interrupting AI`
                : `Queued (${queuedPrompts.length})`}
            </div>
            {queuedPrompts.map((queued, index) => (
              <div
                key={queued.id}
                style={{
                  borderRadius: 12,
                  backgroundColor: 'rgba(39, 42, 46, 0.55)',
                  border:
                    queued.isSteer || index === 0
                      ? '1px solid rgba(86, 148, 146, 0.55)'
                      : '1px solid var(--border-subtle)',
                  padding: '4px 6px 4px 10px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8
                }}
              >
                <span
                  style={{
                    borderRadius: 6,
                    padding: '2px 6px',
                    fontSize: 11,
                    fontWeight: 600,
                    backgroundColor: queued.isSteer
                      ? 'rgba(86, 148, 146, 0.18)'
                      : 'var(--surface)',
                    color: queued.isSteer ? 'var(--brand-accent)' : 'var(--text-secondary)'
                  }}
                >
                  {queued.isSteer ? 'Steer' : `#${index + 1}`}
                </span>
                <span
                  style={{
                    flex: 1,
                    fontSize: 12,
                    color: 'var(--text-primary)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {queued.text}
                </span>
                {(index > 0 || !queued.isSteer) && (
                  <button
                    type="button"
                    onClick={() => onPrioritizeSteer(queued.id)}
                    title="Steer to front of queue"
                    style={{
                      width: 34,
                      height: 34,
                      border: 'none',
                      background: 'transparent',
                      color: 'var(--brand-accent)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <ArrowUp size={16} />
                  </button>
                )}
                {!isStreaming && (
                  <button
                    type="button"
                    onClick={() => {
                      onRemoveQueued(queued.id);
                      onSendText(queued.text, queued.isSteer);
                    }}
                    title="Send queued prompt"
                    style={{
                      width: 34,
                      height: 34,
                      border: 'none',
                      background: 'transparent',
                      color: 'var(--brand-accent)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <Send size={15} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onRemoveQueued(queued.id)}
                  title="Remove queued prompt"
                  style={{
                    width: 34,
                    height: 34,
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--text-secondary)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <X size={16} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Multilingual Voice Input Bar */}
        {(isListening || voiceStatus) && (
          <div
            style={{
              margin: '4px 16px',
              borderRadius: 14,
              backgroundColor: 'rgba(39, 42, 46, 0.72)',
              border: isListening
                ? '1px solid rgba(86, 148, 146, 0.55)'
                : '1px solid var(--border-subtle)',
              padding: '8px 12px',
              display: 'flex',
              flexDirection: 'column',
              gap: 6
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {isListening && (
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: '50%',
                    backgroundColor: 'var(--error)',
                    flexShrink: 0
                  }}
                />
              )}
              <span style={{ fontSize: 12, color: 'var(--text-primary)' }}>
                {voiceStatus
                  ? voiceStatus
                  : transcript
                    ? transcript
                    : `Listening (${voiceLang.displayName}) · Tap Stop to edit or Send`}
              </span>
            </div>

            <div style={{ display: 'flex', gap: 6, overflowX: 'auto' }}>
              {VOICE_OPTIONS.map((opt) => {
                const selected = opt.id === voiceLang.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setVoiceLang(opt);
                      if (isListening) startVoiceSession(opt);
                    }}
                    style={{
                      borderRadius: 8,
                      border: selected ? 'none' : '1px solid var(--border-subtle)',
                      backgroundColor: selected ? 'var(--brand-accent)' : 'var(--surface)',
                      color: selected ? 'var(--on-primary)' : 'var(--text-primary)',
                      padding: '5px 10px',
                      fontSize: 11,
                      fontWeight: selected ? 600 : 400
                    }}
                  >
                    {opt.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Typing Box & Action Buttons */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            gap: 8,
            padding: '8px 16px 12px'
          }}
        >
          <div
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'flex-end',
              borderRadius: 20,
              backgroundColor: 'var(--surface)',
              border: '1px solid var(--border-subtle)',
              padding: '4px 6px 4px 14px'
            }}
          >
            <textarea
              rows={1}
              value={inputPrompt}
              onChange={(e) => onInputChanged(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  submitCurrent(false);
                }
              }}
              placeholder={
                isListening
                  ? 'Listening... Stop to edit or Send'
                  : isStreaming
                    ? 'Queue follow-up or steer AI...'
                    : 'Message ShiPu AI...'
              }
              style={{
                flex: 1,
                border: 'none',
                outline: 'none',
                resize: 'none',
                background: 'transparent',
                color: 'var(--text-primary)',
                fontSize: 14,
                lineHeight: '21px',
                maxHeight: 120,
                padding: '9px 0'
              }}
            />
            <button
              type="button"
              onClick={() => {
                if (isListening) {
                  stopVoiceToInputBox();
                } else {
                  setTranscript('');
                  startVoiceSession(voiceLang);
                }
              }}
              title={isListening ? 'Stop voice recording and edit text' : 'Start voice input'}
              style={{
                width: 44,
                height: 44,
                border: 'none',
                background: 'transparent',
                color: isListening ? 'var(--error)' : 'var(--text-secondary)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <Mic size={20} />
            </button>
          </div>

          {isListening ? (
            <>
              <button
                type="button"
                onClick={stopVoiceToInputBox}
                title="Stop recording and edit in input box"
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: '50%',
                  border: 'none',
                  backgroundColor: 'var(--surface-variant)',
                  color: 'var(--text-primary)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 4,
                  flexShrink: 0
                }}
              >
                <Square size={18} />
              </button>
              <button
                type="button"
                onClick={sendVoiceDirectly}
                title="Send voice message as text"
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: '50%',
                  border: 'none',
                  backgroundColor: 'var(--brand-accent)',
                  color: 'var(--on-primary)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 4,
                  flexShrink: 0
                }}
              >
                <Send size={18} />
              </button>
            </>
          ) : isStreaming ? (
            <>
              {inputPrompt.trim().length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => submitCurrent(true)}
                    title="Steer next response without interrupting AI"
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: '50%',
                      border: 'none',
                      backgroundColor: 'var(--surface-variant)',
                      color: 'var(--text-primary)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: 4,
                      flexShrink: 0
                    }}
                  >
                    <ArrowUp size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={() => submitCurrent(false)}
                    title="Queue follow-up without interrupting AI"
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: '50%',
                      border: 'none',
                      backgroundColor: 'var(--brand-accent)',
                      color: 'var(--on-primary)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: 4,
                      flexShrink: 0
                    }}
                  >
                    <Send size={16} />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={onStop}
                title="Stop AI generation"
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: '50%',
                  border: 'none',
                  backgroundColor: inputPrompt.trim()
                    ? 'var(--surface-variant)'
                    : 'var(--brand-accent)',
                  color: inputPrompt.trim() ? 'var(--text-primary)' : 'var(--on-primary)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 4,
                  flexShrink: 0
                }}
              >
                <Square size={18} />
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={!inputPrompt.trim()}
              onClick={() => submitCurrent(false)}
              title="Send message"
              style={{
                width: 44,
                height: 44,
                borderRadius: '50%',
                border: 'none',
                backgroundColor: inputPrompt.trim()
                  ? 'var(--brand-accent)'
                  : 'var(--surface-variant)',
                color: inputPrompt.trim() ? 'var(--on-primary)' : 'var(--text-secondary)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 4,
                flexShrink: 0
              }}
            >
              <Send size={18} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
