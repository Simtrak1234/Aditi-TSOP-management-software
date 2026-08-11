import { createContext, useContext, useState, useEffect } from 'react';
import api from '../api';

const AuthContext = createContext(null);

// Role label helpers
export const ROLE_LABELS = {
    superadmin:   'Super Admin',
    admin:        'Administrator',
    team_manager: 'Team Manager',
};

export const ROLE_COLORS = {
    superadmin:   'bg-purple-100 text-purple-800 border-purple-200',
    admin:        'bg-blue-100 text-blue-800 border-blue-200',
    team_manager: 'bg-surface-100 text-surface-700 border-surface-200',
};

// Initialize token from localStorage synchronously on module load
const initialToken = localStorage.getItem('tsop_token') || null;
if (initialToken) {
    api.defaults.headers.common['Authorization'] = `Bearer ${initialToken}`;
}

export function AuthProvider({ children }) {
    const [user, setUser]   = useState(null);
    const [token, setToken] = useState(initialToken);
    const [loading, setLoading] = useState(true);

    // Sync token → axios headers + localStorage (fallback safety)
    useEffect(() => {
        if (token) {
            api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
            localStorage.setItem('tsop_token', token);
        } else {
            delete api.defaults.headers.common['Authorization'];
            localStorage.removeItem('tsop_token');
            setUser(null);
        }
    }, [token]);

    // Hydrate user on startup
    useEffect(() => {
        const initAuth = async () => {
            if (initialToken) {
                try {
                    const { data } = await api.get('/api/auth/me');
                    setUser(data);
                } catch (err) {
                    console.error('Session expired or invalid, logging out', err);
                    delete api.defaults.headers.common['Authorization'];
                    localStorage.removeItem('tsop_token');
                    setToken(null);
                    setUser(null);
                }
            }
            setLoading(false);
        };
        initAuth();
    }, []);

    const login = async (username, password) => {
        const { data } = await api.post('/api/auth/login', { username, password });
        // Synchronously set header & storage to prevent race conditions during navigation
        api.defaults.headers.common['Authorization'] = `Bearer ${data.token}`;
        localStorage.setItem('tsop_token', data.token);
        setUser(data.user);
        setToken(data.token);
        return data.user;
    };

    const register = async (username, password) => {
        const { data } = await api.post('/api/auth/register', { username, password });
        // Synchronously set header & storage to prevent race conditions during navigation
        api.defaults.headers.common['Authorization'] = `Bearer ${data.token}`;
        localStorage.setItem('tsop_token', data.token);
        setUser(data.user);
        setToken(data.token);
        return data.user;
    };

    const logout = () => {
        delete api.defaults.headers.common['Authorization'];
        localStorage.removeItem('tsop_token');
        setToken(null);
        setUser(null);
    };

    // Derived permission helpers
    const isSuperAdmin = user?.role === 'superadmin';
    // isAdmin is TRUE for both superadmin and admin — use for any elevated-access check
    const isAdmin      = user?.role === 'superadmin' || user?.role === 'admin';
    const isTeamManager = user?.role === 'team_manager';

    const getRoleLabel = (role) => ROLE_LABELS[role] ?? role;

    const value = {
        user,
        token,
        loading,
        login,
        register,
        logout,
        // Role booleans
        isSuperAdmin,
        isAdmin,
        isTeamManager,
        // Backwards-compatible alias (was isTac)
        isTac: isTeamManager,
        // Helpers
        getRoleLabel,
        setUser,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}