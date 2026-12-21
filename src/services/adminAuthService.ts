export interface AdminSession {
  id: string;
  email: string;
  role: 'super-admin';
  signedInAt: string;
}

const ADMIN_SESSION_KEY = 'pulse_super_admin_session_v1';

function saveAdminSession(session: AdminSession | null): void {
  try {
    if (!session) window.localStorage.removeItem(ADMIN_SESSION_KEY);
    else window.localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage issues
  }
}

export function loadAdminSession(): AdminSession | null {
  try {
    const raw = window.localStorage.getItem(ADMIN_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AdminSession>;
    if (parsed && typeof parsed.email === 'string' && parsed.role === 'super-admin') {
      return parsed as AdminSession;
    }
    window.localStorage.removeItem(ADMIN_SESSION_KEY);
  } catch {
    // Ignore malformed storage values
  }
  return null;
}

export function signInAdmin(email: string): AdminSession {
  const session: AdminSession = {
    id: `adm-${Date.now()}`,
    email: email.trim().toLowerCase(),
    role: 'super-admin',
    signedInAt: new Date().toISOString(),
  };
  saveAdminSession(session);
  return session;
}

export function signInPreviewAdmin(): AdminSession {
  return signInAdmin('admin@mercenta.co.uk');
}

export function signOutAdmin(): void {
  saveAdminSession(null);
}
