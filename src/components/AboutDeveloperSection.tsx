import React from 'react';
import { Code, ExternalLink, Globe, MessageCircle, Users } from 'lucide-react';

const DEVELOPER_AVATAR_URL =
  'https://chitron.iam.bd/api/images/optimize?url=https%3A%2F%2Fi.pinimg.com%2F736x%2F70%2F41%2Fc6%2F7041c6f26fe1b6a972f42e1a195adb18.jpg&w=1600';

export const AboutDeveloperSection: React.FC = () => {
  return (
    <div style={{ width: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
        <Code size={16} color="var(--brand-accent)" />
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            color: 'var(--brand-accent)',
            letterSpacing: '0.8px'
          }}
        >
          ABOUT DEVELOPER
        </span>
      </div>

      <div
        style={{
          borderRadius: 14,
          backgroundColor: 'var(--surface)',
          border: '1px solid var(--border-subtle)',
          padding: 20,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center'
        }}
      >
        <div
          style={{
            width: 84,
            height: 84,
            borderRadius: '50%',
            backgroundColor: 'var(--surface-variant)',
            overflow: 'hidden'
          }}
        >
          <img
            src={DEVELOPER_AVATAR_URL}
            alt="Chitron Bhattacharjee"
            style={{ width: 84, height: 84, objectFit: 'cover' }}
          />
        </div>

        <div style={{ height: 12 }} />

        <div style={{ fontSize: 17, fontWeight: 700, color: 'var(--text-primary)' }}>
          Chitron Bhattacharjee
        </div>
        <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
          Developer &amp; Creator of ShiPu AI
        </div>

        <div style={{ height: 16 }} />

        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <DeveloperLinkRow
            icon={<Users size={18} color="var(--brand-accent)" />}
            title="Follow on Facebook"
            subtitle="facebook.com/ssfadi"
            href="https://facebook.com/ssfadi"
          />
          <DeveloperLinkRow
            icon={<MessageCircle size={18} color="var(--brand-accent)" />}
            title="WhatsApp"
            subtitle="wa.me/+8801316655254"
            href="https://wa.me/+8801316655254"
          />
          <DeveloperLinkRow
            icon={<Globe size={18} color="var(--brand-accent)" />}
            title="Website"
            subtitle="chitron.iam.bd"
            href="https://chitron.iam.bd"
          />
        </div>
      </div>
    </div>
  );
};

const DeveloperLinkRow: React.FC<{
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  href: string;
}> = ({ icon, title, subtitle, href }) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    style={{
      width: '100%',
      minHeight: 48,
      borderRadius: 10,
      backgroundColor: 'rgba(164, 167, 171, 0.1)',
      padding: '10px 12px',
      display: 'flex',
      alignItems: 'center',
      gap: 10,
      textDecoration: 'none',
      color: 'inherit'
    }}
  >
    {icon}
    <div style={{ flex: 1 }}>
      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{title}</div>
      <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{subtitle}</div>
    </div>
    <ExternalLink size={16} color="var(--text-secondary)" />
  </a>
);
