'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signInWithPopup, GoogleAuthProvider, signOut } from 'firebase/auth';
import { auth } from '@/app/lib/firebase';
import api from '@/app/lib/api';
import { User } from '@/app/types';

interface AuthContextType {
  user: Partial<User> | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  register: (email: string, password: string, name: string, phone: string) => Promise<void>;
  updateProfile: (data: Partial<User>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<Partial<User> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const profile = await api.auth.getProfile();
          setUser({
            uid: firebaseUser.uid,
            email: firebaseUser.email || '',
            name: profile.data?.name || firebaseUser.displayName || '',
            phone: profile.data?.phone || '',
            role: profile.data?.role || 'customer',
            emailVerified: firebaseUser.emailVerified,
            avatar: profile.data?.avatar || firebaseUser.photoURL || '',
            loyaltyPoints: profile.data?.loyaltyPoints || 0,
            ...profile.data,
          });
        } catch (error) {
          console.error("Failed to fetch user profile", error);
          setUser({
            uid: firebaseUser.uid,
            email: firebaseUser.email || '',
            name: firebaseUser.displayName || '',
            role: 'customer',
            loyaltyPoints: 0
          } as Partial<User>);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } finally {
      setLoading(false);
    }
  };

  const loginWithGoogle = async () => {
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      await api.auth.register({
        email: result.user.email,
        name: result.user.displayName,
        phone: result.user.phoneNumber || '',
      }).catch((e) => console.error('User might already exist', e));
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      await api.auth.logout().catch(console.error);
      await signOut(auth);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const register = async (email: string, password: string, name: string, phone: string) => {
    setLoading(true);
    try {
      await createUserWithEmailAndPassword(auth, email, password);
      await api.auth.register({ email, password, name, phone });
    } finally {
      setLoading(false);
    }
  };

  const updateProfile = async (data: Partial<User>) => {
    setLoading(true);
    try {
      await api.auth.updateProfile(data);
      const profile = await api.auth.getProfile();
      setUser((prev) => ({ ...prev, ...profile.data }));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, loginWithGoogle, logout, register, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
