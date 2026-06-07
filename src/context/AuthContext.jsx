import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [socket, setSocket] = useState(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    const init = async () => {
      const { data } = await supabase.auth.getSession();
      const sessionUser = data?.session?.user || null;
      if (sessionUser) {
        setUser({
          email: sessionUser.email,
          fullName: sessionUser.user_metadata?.full_name || sessionUser.email,
          role: sessionUser.user_metadata?.role || 'user',
          id: sessionUser.id
        });
      }
      setInitializing(false);
    };
    init();

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      const sessionUser = session?.user || null;
      if (sessionUser) {
        setUser({
          email: sessionUser.email,
          fullName: sessionUser.user_metadata?.full_name || sessionUser.email,
          role: sessionUser.user_metadata?.role || 'user',
          id: sessionUser.id
        });
      } else {
        setUser(null);
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  const login = async ({ email, password }) => {
    const { error, data } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    const sessionUser = data.user;
    setUser({
      email: sessionUser.email,
      fullName: sessionUser.user_metadata?.full_name || sessionUser.email,
      role: sessionUser.user_metadata?.role || 'user',
      id: sessionUser.id
    });
  };

  const register = async ({ email, password, fullName }) => {
    const role = email === 'admin@fraudshield.com' ? 'admin' : 'user';
    const { error, data } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName, role } }
    });
    if (error) throw error;
    const newUser = data.user;
    if (newUser) {
      setUser({
        email: newUser.email,
        fullName: fullName || newUser.email,
        role,
        id: newUser.id
      });
    }
  };

  const logout = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, socket, setSocket, initializing }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
