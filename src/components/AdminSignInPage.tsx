import { useState, type FormEvent } from 'react';
import { signInAdmin, SUPER_ADMIN_EMAIL, type AdminSession } from '../services/adminAuthService.ts';

interface AdminSignInPageProps {
  onAuthenticated: (session: AdminSession) => void;
}

export default function AdminSignInPage({ onAuthenticated }: AdminSignInPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !email.includes('@')) {
      setError('Enter a valid admin email address.');
      return;
    }
    if (password.trim().length < 4) {
      setError('Enter your password (at least 4 characters).');
      return;
    }
    try {
      onAuthenticated(await signInAdmin(email, password));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.');
    }
  };

  return (
    <main style={{ minHeight: '100vh', background: '#000000', color: '#FFFFFF', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '32px 16px' }}>
      <div style={{ maxWidth: 420, background: '#0F0F0F', border: '1px solid #262626', borderRadius: 16, padding: '32px 28px' }}>
        <h1>Mercenta Super Admin Sign-In</h1>
        <form onSubmit={handleSubmit}>
          <input id="admin-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input id="admin-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          {error ? <div role="alert">{error}</div> : null}
          <button type="submit">Sign In to Admin</button>
        </form>
      </div>
    </main>
  );
}
