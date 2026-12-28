export interface AuthSession {
    token: string;
    username: string;
    roles: string[];
    expiresAt: number;
}

let session: AuthSession | null = null;

const listeners = new Set<() => void>();

export function getSession(): AuthSession | null {

    return session;
}

export function setSession(
    newSession: AuthSession | null
): void {

    session = newSession;

    listeners.forEach((listener) => listener());
}

export function clearSession(): void {

    setSession(null);
}

export function subscribe(
    listener: () => void
): () => void {

    listeners.add(listener);

    return () => {
        listeners.delete(listener);
    };
}