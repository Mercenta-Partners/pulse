export interface AdminSession {
  id: string;
  email: string;
  role: "super-admin";
  signedInAt: string;
}

const ADMIN_SESSION_KEY = "pulse_super_admin_session_v1";

// The ONE configured super admin email (SUPER_ADMIN_EMAIL). The /admin route
// is gated behind this email plus a password; see AdminSignInPage.
export const SUPER_ADMIN_EMAIL = "admin@mercenta.co.uk";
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
    if (parsed && typeof parsed.email === "string" && parsed.email === SUPER_ADMIN_EMAIL && parsed.role === "super-admin") {
      return parsed as AdminSession;
    }
    window.localStorage.removeItem(ADMIN_SESSION_KEY);
  } catch {
    // Ignore malformed storage values
  }
  return null;
}

export function signInAdmin(email: string, password: string): AdminSession {
  const cleanEmail = email.trim().toLowerCase();
  if (cleanEmail !== SUPER_ADMIN_EMAIL) {
    throw new Error("Only the configured SUPER_ADMIN_EMAIL may sign in to /admin.");
  }
  if (!password || password.length < 4) {
    throw new Error("Enter your password (at least 4 characters).");
  }
  const session: AdminSession = {
    id: "adm-" + Date.now(),
    email: cleanEmail,
    role: "super-admin",
    signedInAt: new Date().toISOString(),
  };
  saveAdminSession(session);
  return session;
}

export function signOutAdmin(): void {
  saveAdminSession(null);
}
