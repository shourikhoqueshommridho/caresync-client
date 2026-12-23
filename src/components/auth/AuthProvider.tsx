"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  API_BASE_URL,
  fetchCurrentUserRequest,
  loginRequest,
  logoutRequest,
  refreshSessionRequest,
  type AuthApiResult,
  type AuthSessionData,
  type LoginRequest,
  type SafeUser,
} from "@/lib/auth";

type AuthContextValue = {
  user: SafeUser | null;
  accessToken: string | null;
  isInitializing: boolean;
  isAuthenticated: boolean;
  sessionRestoreError: string | null;
  login: (payload: LoginRequest) => Promise<AuthApiResult<AuthSessionData>>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<AuthSessionData | null>;
  refreshCurrentUser: () => Promise<SafeUser | null>;
  fetchWithAuth: (path: string, init?: RequestInit) => Promise<Response>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SafeUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState<boolean>(true);
  const [sessionRestoreError, setSessionRestoreError] = useState<string | null>(null);

  const initPromiseRef = useRef<Promise<AuthSessionData | null> | null>(null);
  const refreshInFlightRef = useRef<Promise<AuthSessionData | null> | null>(null);
  const accessTokenRef = useRef<string | null>(null);
  const isMountedRef = useRef(false);
  const sessionVersionRef = useRef(0);

  useEffect(() => {
    accessTokenRef.current = accessToken;
  }, [accessToken]);

  const clearClientSession = useCallback(() => {
    accessTokenRef.current = null;
    setAccessToken(null);
    setUser(null);
  }, []);

  const refreshSession = useCallback(async (): Promise<AuthSessionData | null> => {
    // Share a single in-flight refresh request to prevent rotation races
    // and infinite retry loops.
    if (refreshInFlightRef.current) {
      return refreshInFlightRef.current;
    }

    const requestVersion = sessionVersionRef.current;

    const promise = (async () => {
      try {
        const result = await refreshSessionRequest();

        // Ignore stale refresh responses if login/logout occurred while in flight.
        if (requestVersion !== sessionVersionRef.current) {
          return null;
        }

        if (!result.ok) {
          clearClientSession();
          // 401/403 means no valid session exists; 0/5xx are transient failures.
          const isTransient = result.status === 0 || result.status >= 500;
          setSessionRestoreError(isTransient ? result.message : null);
          return null;
        }

        accessTokenRef.current = result.data.accessToken;
        setAccessToken(result.data.accessToken);
        setUser(result.data.user);
        setSessionRestoreError(null);
        return result.data;
      } catch {
        if (requestVersion === sessionVersionRef.current) {
          clearClientSession();
          setSessionRestoreError(
            "Could not reach the CareSync server to restore your session.",
          );
        }
        return null;
      }
    })().finally(() => {
      refreshInFlightRef.current = null;
    });

    refreshInFlightRef.current = promise;
    return promise;
  }, [clearClientSession]);

  useEffect(() => {
    isMountedRef.current = true;

    // Ensure React 19 Strict Mode double-mount shares the single initial refresh
    // AND always resolves isInitializing to false on the active mount.
    if (!initPromiseRef.current) {
      initPromiseRef.current = refreshSession();
    }

    void initPromiseRef.current.finally(() => {
      if (isMountedRef.current) {
        setIsInitializing(false);
      }
    });

    return () => {
      isMountedRef.current = false;
    };
  }, [refreshSession]);

  const login = useCallback(
    async (payload: LoginRequest): Promise<AuthApiResult<AuthSessionData>> => {
      const result = await loginRequest(payload);
      if (result.ok) {
        sessionVersionRef.current += 1;
        accessTokenRef.current = result.data.accessToken;
        setAccessToken(result.data.accessToken);
        setUser(result.data.user);
        setSessionRestoreError(null);
        setIsInitializing(false);
      }
      return result;
    },
    [],
  );

  const logout = useCallback(async (): Promise<void> => {
    sessionVersionRef.current += 1;
    await logoutRequest();
    clearClientSession();
    setSessionRestoreError(null);
    setIsInitializing(false);
  }, [clearClientSession]);

  const refreshCurrentUser = useCallback(async (): Promise<SafeUser | null> => {
    let token = accessTokenRef.current;
    if (!token) {
      const session = await refreshSession();
      token = session?.accessToken ?? null;
    }
    if (!token) {
      return null;
    }

    const result = await fetchCurrentUserRequest(token);
    if (!result.ok) {
      if (result.status === 401) {
        const refreshed = await refreshSession();
        if (!refreshed) {
          return null;
        }
        const retry = await fetchCurrentUserRequest(refreshed.accessToken);
        if (retry.ok) {
          setUser(retry.data.user);
          return retry.data.user;
        }
      }
      clearClientSession();
      return null;
    }

    setUser(result.data.user);
    return result.data.user;
  }, [clearClientSession, refreshSession]);

  const fetchWithAuth = useCallback(
    async (path: string, init?: RequestInit): Promise<Response> => {
      const url = path.startsWith("http://") || path.startsWith("https://")
        ? path
        : `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;

      const buildHeaders = (token: string | null): Headers => {
        const headers = new Headers(init?.headers);
        if (token) {
          headers.set("Authorization", `Bearer ${token}`);
        }
        return headers;
      };

      const response = await fetch(url, {
        ...init,
        credentials: "include",
        headers: buildHeaders(accessTokenRef.current),
      });

      if (response.status !== 401) {
        return response;
      }

      const refreshed = await refreshSession();
      if (!refreshed) {
        return response;
      }

      return fetch(url, {
        ...init,
        credentials: "include",
        headers: buildHeaders(refreshed.accessToken),
      });
    },
    [refreshSession],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      accessToken,
      isInitializing,
      isAuthenticated: Boolean(user && accessToken),
      sessionRestoreError,
      login,
      logout,
      refreshSession,
      refreshCurrentUser,
      fetchWithAuth,
    }),
    [
      user,
      accessToken,
      isInitializing,
      sessionRestoreError,
      login,
      logout,
      refreshSession,
      refreshCurrentUser,
      fetchWithAuth,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return context;
}
