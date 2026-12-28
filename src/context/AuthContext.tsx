import {
    createContext,
    useContext,
    useEffect,
    useSyncExternalStore
} from "react";

import type { ReactNode } from "react";

import {
    getSession,
    setSession,
    clearSession,
    subscribe
} from "../services/authSession";

import type {
    AuthSession
} from "../services/authSession";

interface LoginResponse {
    token: string;
    username: string;
    roles: string[];
    expiresIn: number;
}

interface AuthContextType {

    session: AuthSession | null;

    isAuthenticated: boolean;

    login: (
        username: string,
        password: string
    ) => Promise<void>;

    logout: () => void;

    hasRole: (role: string) => boolean;
}

const AuthContext = createContext<
    AuthContextType | undefined
>(undefined);

export function AuthProvider({
    children
}: {
    children: ReactNode;
}) {

    const session = useSyncExternalStore(
        subscribe,
        getSession
    );

    // Login
    async function login(
        username: string,
        password: string
    ): Promise<void> {

        const response = await fetch(
            "/api/auth/login",
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                cache: "no-store",

                body: JSON.stringify({
                    username,
                    password
                })
            }
        );

        if (response.status === 401) {

            throw new Error(
                "Invalid username or password."
            );
        }

        if (!response.ok) {

            throw new Error(
                "Unable to sign in. Please try again."
            );
        }

        const data: LoginResponse =
            await response.json();

        if (
            !data.token ||
            !Array.isArray(data.roles) ||
            !(data.expiresIn > 0)
        ) {

            throw new Error(
                "Invalid authentication response."
            );
        }

        setSession({
            token: data.token,
            username: data.username,
            roles: data.roles,
            expiresAt:
                Date.now() + data.expiresIn * 1000
        });
    }

    // Logout
    function logout(): void {

        clearSession();
    }

    // Verify user role
    function hasRole(role: string): boolean {

        return session?.roles.includes(role) ?? false;
    }

    // Automatic logout when token expires
    useEffect(() => {

        if (!session) {
            return;
        }

        const remainingTime =
            session.expiresAt - Date.now();

        if (remainingTime <= 0) {

            clearSession();
            return;
        }

        const timeout = window.setTimeout(
            clearSession,
            remainingTime
        );

        return () => {
            window.clearTimeout(timeout);
        };

    }, [session]);

    return (
        <AuthContext.Provider
            value={{
                session,
                isAuthenticated: session !== null,
                login,
                logout,
                hasRole
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

// Custom authentication hook
export function useAuth(): AuthContextType {

    const context = useContext(AuthContext);

    if (!context) {

        throw new Error(
            "useAuth must be used within AuthProvider"
        );
    }

    return context;
}