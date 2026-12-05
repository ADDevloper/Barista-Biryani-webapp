import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase } from '../lib/supabaseClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (userId) => {
    if (!userId) {
      setProfile(null);
      return null;
    }
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();
    setProfile(data || null);
    return data || null;
  }, []);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(async ({ data: { session: initialSession } }) => {
      if (!mounted) return;
      setSession(initialSession);
      if (initialSession?.user?.id) {
        await loadProfile(initialSession.user.id);
      }
      if (mounted) setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      if (nextSession?.user?.id) {
        await loadProfile(nextSession.user.id);
      } else {
        setProfile(null);
      }
      if (mounted) setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadProfile]);

  const sendPhoneOtp = async (tenDigitPhone) => {
    const cleaned = String(tenDigitPhone || '').replace(/\D/g, '');
    if (cleaned.length !== 10) {
      throw new Error('Please enter a valid 10-digit mobile number');
    }
    const { error } = await supabase.auth.signInWithOtp({
      phone: `+91${cleaned}`,
    });
    if (error) throw error;
    return { phone: `+91${cleaned}` };
  };

  const verifyPhoneOtp = async (tenDigitPhone, token) => {
    const cleaned = String(tenDigitPhone || '').replace(/\D/g, '');
    const { data, error } = await supabase.auth.verifyOtp({
      phone: `+91${cleaned}`,
      token: String(token || '').trim(),
      type: 'sms',
    });
    if (error) throw error;
    const loadedProfile = data?.user?.id ? await loadProfile(data.user.id) : null;
    return { user: data.user, session: data.session, profile: loadedProfile };
  };

  const updateProfileName = async (fullName) => {
    const userId = session?.user?.id;
    if (!userId) throw new Error('Not signed in');
    const trimmed = String(fullName || '').trim();
    if (trimmed.length < 2) throw new Error('Please enter your name');
    const { data, error } = await supabase
      .from('profiles')
      .update({ full_name: trimmed })
      .eq('id', userId)
      .select()
      .single();
    if (error) throw error;
    setProfile(data);
    return data;
  };

  const signOut = () => supabase.auth.signOut();

  const user = session?.user ?? null;
  const role = user?.app_metadata?.role || profile?.role || 'customer';

  const value = {
    session,
    user,
    profile,
    role,
    loading,
    sendPhoneOtp,
    verifyPhoneOtp,
    updateProfileName,
    refreshProfile: () => loadProfile(user?.id),
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
