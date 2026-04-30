import React, { createContext, useState, useEffect, useContext } from 'react';
import { User, getMe, setAuthToken } from '../services/api';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  loginUser: (token: string, user: User) => void;
  logoutUser: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const refreshUser = async () => {
    const token = localStorage.getItem('ttm_token');
    if (token) {
      try {
        setAuthToken(token);
        const res = await getMe();
        setUser(res.user);
      } catch (err) {
        console.error('Failed to authenticate token', err);
        logoutUser();
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const loginUser = (token: string, userData: User) => {
    setAuthToken(token);
    setUser(userData);
  };

  const logoutUser = () => {
    setAuthToken(null);
    setUser(null);
    localStorage.removeItem('ttm_current_user');
  };

  return (
    <AuthContext.Provider value={{ user, loading, loginUser, logoutUser, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};