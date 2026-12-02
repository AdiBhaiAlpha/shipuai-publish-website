import React, { useEffect } from 'react';

interface SplashScreenProps {
  onSplashFinished: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onSplashFinished }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onSplashFinished();
    }, 900);
    return () => clearTimeout(timer);
  }, [onSplashFinished]);

  return (
    <div
      style={{
        height: '100dvh',
        width: '100%',
        backgroundColor: 'var(--bg-pure)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          animation: 'splashEnter 500ms cubic-bezier(0.2, 0.8, 0.2, 1) forwards'
        }}
      >
        <div
          style={{
            width: 80,
            height: 80,
            borderRadius: 20,
            backgroundColor: 'rgba(39, 42, 46, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <img
            src="/ic_launcher.png"
            alt="ShiPu AI Official Logo"
            style={{ width: 62, height: 62, borderRadius: 14, objectFit: 'cover' }}
          />
        </div>

        <div style={{ height: 20 }} />

        <h1
          className="font-display"
          style={{
            margin: 0,
            fontSize: 24,
            fontWeight: 600,
            color: 'var(--text-primary)',
            letterSpacing: '-0.3px'
          }}
        >
          ShiPu AI
        </h1>

        <div style={{ height: 6 }} />

        <p
          style={{
            margin: 0,
            fontSize: 14,
            color: 'var(--text-secondary)'
          }}
        >
          Personal Intelligent Assistant
        </p>

        <div style={{ height: 28 }} />

        <div
          className="spinner"
          style={{ width: 18, height: 18, color: 'var(--brand-accent)' }}
          aria-label="Loading"
        />
      </div>
    </div>
  );
};
