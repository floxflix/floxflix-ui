import { createContext, ReactNode, useContext, useState, useEffect, useCallback, useMemo } from "react";
import { LoginController } from "../../controllers";
import { SESSION_EXPIRED_EVENT } from "../../controllers/apiClient";
import { useNavigate } from "react-router-dom";
import {
    ADMIN_WILDCARD,
    canAccessDashboard as checkDashboardAccess,
    hasPrivilege as checkPrivilege,
    normalizePrivileges,
    PrivilegeScope,
} from "../../utils/privileges";

interface SessionUser {
    id?: string;
    username?: string;
    role?: string;
    privileges?: string[];
}

interface AuthContextType {
    isAuthenticated: boolean;
    isLoading: boolean;
    userId: string | null;
    username: string;
    userRole: string;
    privileges: string[];
    canAccessDashboard: boolean;
    error: string | null;
    hasPrivilege: (scope?: PrivilegeScope | string) => boolean;
    refreshAuth: () => Promise<void>;
    login: (username: string, password: string, role?: string) => Promise<void>;
    logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

interface AuthProviderProps {
    children: ReactNode;
}

const loginCtrl = new LoginController();

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [userId, setUserId] = useState<string | null>(null);
    const [username, setUsername] = useState('None');
    const [userRole, setUserRole] = useState('viewer');
    const [privileges, setPrivileges] = useState<string[]>([]);
    const [error, setError] = useState<string | null>(null);
    const navigate = useNavigate();

    const applySession = useCallback((data: SessionUser): string[] => {
        const role = data?.role || 'viewer';
        const normalized = role.toLowerCase() === 'admin'
            ? [ADMIN_WILDCARD]
            : normalizePrivileges(data?.privileges);
        setIsAuthenticated(true);
        setUserId(data?.id || null);
        setUsername(data?.username || 'None');
        setUserRole(role);
        setPrivileges(normalized);
        setError(null);
        return normalized;
    }, []);

    const clearSession = useCallback((message: string | null = null) => {
        setIsAuthenticated(false);
        setUserId(null);
        setUsername('None');
        setUserRole('viewer');
        setPrivileges([]);
        setError(message);
    }, []);

    const checkAuthentication = useCallback(async (silent: boolean = false) => {
        if (!silent) {
            setIsLoading(true);
        }
        setError(null);
        try {
            const res = await loginCtrl.checkAuth();

            if (res?.status === 200) {
                applySession(res.data.user);
            } else {
                clearSession('Authentication check failed');
            }
        } catch (err) {
            console.error('Auth check failed:', err);
            clearSession('Authentication check failed');
        } finally {
            if (!silent) {
                setIsLoading(false);
            }
        }
    }, [applySession, clearSession]);

    const refreshAuth = useCallback(async () => {
        await checkAuthentication(true);
    }, [checkAuthentication]);

    useEffect(() => {
        checkAuthentication();
    }, [checkAuthentication]);

    useEffect(() => {
        const onSessionExpired = () => {
            clearSession('Your session has expired. Please sign in again.');
        };
        window.addEventListener(SESSION_EXPIRED_EVENT, onSessionExpired);
        return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onSessionExpired);
    }, [clearSession]);

    const login = async (username: string, password: string, role: string = 'viewer'): Promise<void> => {
        try {
            setIsLoading(true);
            setError(null);
            const res = await loginCtrl.login(username, password, role);
            if (res.status === 200) {
                let sessionUser: SessionUser = {
                    id: res.data?.user?.id ?? res.data?.id,
                    username: res.data?.user?.username ?? res.data?.username,
                    role: res.data?.user?.role ?? res.data?.role ?? role,
                    privileges: res.data?.user?.privileges ?? res.data?.privileges,
                };

                // Hydrate privileges via /auth/check when /auth/login omits them.
                if (!Array.isArray(sessionUser.privileges)) {
                    try {
                        const checkRes = await loginCtrl.checkAuth();
                        if (checkRes?.status === 200 && checkRes.data?.user) {
                            sessionUser = checkRes.data.user;
                        }
                    } catch (checkErr) {
                        console.error('Failed to hydrate session privileges:', checkErr);
                    }
                }

                const nextPrivileges = applySession(sessionUser);
                if (checkDashboardAccess(nextPrivileges)) {
                    navigate("/dashboard/home");
                } else {
                    navigate("/");
                }
            }
        } catch (err) {
            console.error('Login failed:', err);
            setError('Login failed. Please check your credentials.');
            throw err;
        } finally {
            setIsLoading(false);
        }
    };

    const logout = async (): Promise<void> => {
        setIsLoading(true);
        setError(null);
        try {
            await loginCtrl.logout();
        } catch (err) {
            console.error('Logout failed:', err);
        } finally {
            clearSession();
            setIsLoading(false);
            navigate("/login");
        }
    };

    const hasPrivilege = useCallback(
        (scope?: PrivilegeScope | string) => checkPrivilege(privileges, scope),
        [privileges]
    );

    const canAccessDashboard = useMemo(
        () => checkDashboardAccess(privileges),
        [privileges]
    );

    const value: AuthContextType = {
        isAuthenticated,
        isLoading,
        userId,
        username,
        userRole,
        privileges,
        canAccessDashboard,
        error,
        hasPrivilege,
        refreshAuth,
        login,
        logout
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = (): AuthContextType => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
