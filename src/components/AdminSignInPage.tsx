import { useState, type FormEvent } from 'react';
import {
  signInAdmin,
  signInPreviewAdmin,
  type AdminSession,
} from '../services/adminAuthService.ts';
import { MERCENTA_ASSETS } from '../theme/mercentaTheme.ts';

interface AdminSignInPageProps {
  onAuthenticated: (session: AdminSession) => void;
}

export default function AdminSignInPage({ onAuthenticated }: AdminSignInPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid Mercenta admin email address.');
      return;
    }
    if (password.trim().length < 4) {
      setError('Enter your password (at least 4 characters).');
      return;
    }

    onAuthenticated(signInAdmin(email));
  };

  return (
    <main
      style={{
        minHeight: '100vh',
        width: '100%',
        background: '#000000',
        color: '#FFFFFF',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px 16px',
        boxSizing: 'border-box',
        fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 420,
          background: '#0F0F0F',
          border: '1px solid #262626',
          borderRadius: 16,
          padding: '32px 28px',
          boxSizing: 'border-box',
          boxShadow: '0 28px 80px rgba(0, 0, 0, 0.72)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            marginBottom: 22,
          }}
        >
          <img
            src={MERCENTA_ASSETS.pulseLogoDarkBg}
            alt="Pulse by Mercenta"
            style={{
              height: 28,
              width: 'auto',
              objectFit: 'contain',
              display: 'block',
              flexShrink: 0,
            }}
          />
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: '#FF6B00',
              background: 'rgba(255, 107, 0, 0.14)',
              border: '1px solid #FF6B00',
              borderRadius: 6,
              padding: '3px 8px',
              whiteSpace: 'nowrap',
            }}
          >
            Super Admin
          </span>
        </div>

        <h1
          style={{
            fontSize: 22,
            fontWeight: 800,
            letterSpacing: '-0.025em',
            margin: '0 0 6px',
          }}
        >
          Mercenta Super Admin Sign-In
        </h1>
        <p
          style={{
            fontSize: 13,
            lineHeight: 1.5,
            color: '#A3A3A3',
            margin: '0 0 22px',
          }}
        >
          Restricted internal console for Pulse operations, billing rails, and 1P distribution leads.
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label htmlFor="admin-email" style={{ fontSize: 12, fontWeight: 600, color: '#D4D4D4' }}>
              Admin Email
            </label>
            <input
              id="admin-email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@mercenta.co.uk"
              style={{
                background: '#000000',
                border: '1px solid #262626',
                borderRadius: 8,
                padding: '11px 12px',
                color: '#FFFFFF',
                fontSize: 14,
                outline: 'none',
              }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label htmlFor="admin-password" style={{ fontSize: 12, fontWeight: 600, color: '#D4D4D4' }}>
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter admin password"
              style={{
                background: '#000000',
                border: '1px solid #262626',
                borderRadius: 8,
                padding: '11px 12px',
                color: '#FFFFFF',
                fontSize: 14,
                outline: 'none',
              }}
            />
          </div>

          {error && (
            <div
              role="alert"
              style={{
                fontSize: 12,
                color: '#FFFFFF',
                background: 'rgba(255, 107, 0, 0.16)',
                border: '1px solid #FF6B00',
                borderRadius: 8,
                padding: '9px 11px',
              }}
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            style={{
              marginTop: 4,
              padding: '12px 16px',
              background: '#FF6B00',
              color: '#000000',
              fontWeight: 800,
              fontSize: 14,
              border: 'none',
              borderRadius: 8,
              cursor: 'pointer',
            }}
          >
            Sign In to Admin →
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '2px 0' }}>
            <div style={{ flex: 1, height: 1, background: '#262626' }} />
            <span style={{ fontSize: 11, color: '#737373', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              preview
            </span>
            <div style={{ flex: 1, height: 1, background: '#262626' }} />
          </div>

          <button
            type="button"
            onClick={() => onAuthenticated(signInPreviewAdmin())}
            style={{
              padding: '11px 16px',
              background: '#000000',
              color: '#FFFFFF',
              fontWeight: 600,
              fontSize: 13,
              border: '1px solid #3A3A3A',
              borderRadius: 8,
              cursor: 'pointer',
            }}
          >
            Preview Admin Login
          </button>
        </form>
      </div>

      <p style={{ marginTop: 20, fontSize: 12, color: '#666666' }}>
        Mercenta Partners · Internal Access Only
      </p>
    </main>
  );
}
