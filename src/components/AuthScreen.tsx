import React from 'react';
import { Cloud, Brain, Zap, Download, Smartphone } from 'lucide-react';
import { MorphyCmykBackdrop } from './MorphyCmykBackdrop';
import { APK_DOWNLOAD_URL, APK_FILE_NAME } from '../types/models';

interface AuthScreenProps {
  isLoading: boolean;
  errorMessage: string | null;
  onGoogleSignIn: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  isLoading,
  errorMessage,
  onGoogleSignIn
}) => {
  return (
    <div
      style={{
        position: 'relative',
        minHeight: '100dvh',
        width: '100%',
        backgroundColor: 'var(--bg-pure)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflowY: 'auto'
      }}
    >
      <MorphyCmykBackdrop />

      <div
        style={{
          position: 'relative',
          zIndex: 1,
          width: '100%',
          maxWidth: 440,
          padding: '24px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          animation: 'splashEnter 550ms cubic-bezier(0.2, 0.8, 0.2, 1)'
        }}
      >
        {/* Morphing Logo Container */}
        <div
          style={{
            width: 76,
            height: 76,
            background:
              'linear-gradient(135deg, rgba(78, 140, 142, 0.24), rgba(150, 95, 118, 0.16), rgba(255, 255, 255, 0.06))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            animation: 'logoMorph 4.8s ease-in-out infinite'
          }}
        >
          <img
            src="/ic_launcher.png"
            alt="ShiPu AI Logo"
            style={{ width: 50, height: 50, borderRadius: 14, objectFit: 'cover' }}
          />
        </div>

        <div style={{ height: 16 }} />

        <div
          className="font-display"
          style={{
            fontSize: 18,
            fontWeight: 600,
            color: 'var(--text-primary)'
          }}
        >
          ShiPu AI
        </div>

        <div style={{ height: 8 }} />

        <h1
          className="font-display"
          style={{
            margin: 0,
            fontSize: 24,
            lineHeight: '30px',
            fontWeight: 600,
            color: 'var(--text-primary)',
            textAlign: 'center',
            letterSpacing: '-0.3px'
          }}
        >
          Your cloud-synced workspace
        </h1>

        <div style={{ height: 8 }} />

        <p
          style={{
            margin: 0,
            fontSize: 14,
            lineHeight: '21px',
            color: 'rgba(164, 167, 171, 0.88)',
            textAlign: 'center'
          }}
        >
          Sign in with Google to access your chats, personal memories, and preferences on any
          device.
        </p>

        <div style={{ height: 26 }} />

        {/* Borderless Glass Card */}
        <div
          className="glass-surface"
          style={{
            width: '100%',
            padding: '24px 20px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center'
          }}
        >
          {errorMessage && (
            <div
              style={{
                width: '100%',
                marginBottom: 16,
                borderRadius: 14,
                backgroundColor: 'rgba(150, 95, 118, 0.22)',
                padding: '11px 14px',
                fontSize: 12,
                fontWeight: 500,
                color: 'var(--text-primary)',
                textAlign: 'center'
              }}
            >
              {errorMessage}
            </div>
          )}

          <HighlightRow
            icon={<Cloud size={20} color="#4E8C8E" />}
            tint="rgba(78, 140, 142, 0.18)"
            title="Real-Time Cloud Sync"
            subtitle="Pick up conversations seamlessly between Android & Web"
          />
          <div style={{ height: 12 }} />
          <HighlightRow
            icon={<Brain size={20} color="#965F76" />}
            tint="rgba(150, 95, 118, 0.18)"
            title="Persistent Personal Memory"
            subtitle="Your AI context and settings stay safely backed up"
          />
          <div style={{ height: 12 }} />
          <HighlightRow
            icon={<Zap size={20} color="#C29754" />}
            tint="rgba(194, 151, 84, 0.18)"
            title="Instant Offline Access"
            subtitle="Read cached threads anytime, even without network"
          />

          <div style={{ height: 22 }} />

          <button
            type="button"
            disabled={isLoading}
            onClick={onGoogleSignIn}
            style={{
              width: '100%',
              height: 56,
              borderRadius: 18,
              border: 'none',
              background: isLoading
                ? 'linear-gradient(135deg, rgba(78, 140, 142, 0.45), rgba(58, 107, 105, 0.45))'
                : 'linear-gradient(135deg, #4E8C8E, #3A6B69)',
              color: '#F0EFEA',
              fontSize: 14,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              transition: 'transform 140ms ease, opacity 140ms ease'
            }}
          >
            {isLoading ? (
              <>
                <span className="spinner" style={{ width: 18, height: 18 }} />
                <span>Signing in with Google...</span>
              </>
            ) : (
              <>
                <span
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 8,
                    backgroundColor: 'rgba(255, 255, 255, 0.16)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    fontSize: 14,
                    color: '#FFFFFF'
                  }}
                >
                  G
                </span>
                <span>Continue with Google</span>
              </>
            )}
          </button>

          <div style={{ height: 12 }} />

          <p
            style={{
              margin: 0,
              fontSize: 11,
              color: 'rgba(131, 181, 179, 0.85)',
              textAlign: 'center'
            }}
          >
            One-tap Google sign-in creates or restores your account automatically.
          </p>

          <div style={{ height: 14 }} />

          {/* Download ShiPu AI for Android */}
          <a
            href={APK_DOWNLOAD_URL}
            download={APK_FILE_NAME}
            style={{
              width: '100%',
              height: 48,
              borderRadius: 16,
              backgroundColor: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              color: 'var(--text-primary)',
              textDecoration: 'none',
              fontSize: 13,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              transition: 'background-color 150ms ease'
            }}
          >
            <Smartphone size={16} color="var(--brand-accent-light)" />
            <span>Download ShiPu AI for Android</span>
            <Download size={15} color="var(--brand-accent-light)" />
          </a>
        </div>
      </div>
    </div>
  );
};

interface HighlightRowProps {
  icon: React.ReactNode;
  tint: string;
  title: string;
  subtitle: string;
}

const HighlightRow: React.FC<HighlightRowProps> = ({ icon, tint, title, subtitle }) => (
  <div
    style={{
      width: '100%',
      borderRadius: 16,
      backgroundColor: 'rgba(255, 255, 255, 0.04)',
      padding: '12px 14px',
      display: 'flex',
      alignItems: 'center',
      gap: 12
    }}
  >
    <div
      style={{
        width: 36,
        height: 36,
        borderRadius: 12,
        backgroundColor: tint,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0
      }}
    >
      {icon}
    </div>
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{title}</div>
      <div
        style={{
          fontSize: 12,
          color: 'var(--text-secondary)',
          opacity: 0.82,
          marginTop: 2
        }}
      >
        {subtitle}
      </div>
    </div>
  </div>
);
