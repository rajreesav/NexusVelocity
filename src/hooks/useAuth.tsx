import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Session } from '@supabase/supabase-js';
import { supabase } from '../services/supabase';
import { registerForPushNotifications, savePushToken } from '../services/notifications';
import { Profile } from '../types';

type AuthContextType = {
    session: Session | null;
    profile: Profile | null;
    isLoading: boolean;
    signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType>({
    session: null,
    profile: null,
    isLoading: true,
    signOut: async () => { },
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
    const [session, setSession] = useState<Session | null>(null);
    const [profile, setProfile] = useState<Profile | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const isMounted = useRef(true);

    useEffect(() => {
        isMounted.current = true;

        // Single source of truth: onAuthStateChange
        // This fires immediately with the current session (replaces the getSession() call)
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
            async (_event, newSession) => {
                if (!isMounted.current) return;
                console.log(`[Auth] State change: ${_event}, user: ${newSession?.user?.id}`);
                setSession(newSession);

                if (newSession?.user) {
                    await fetchProfile(newSession.user.id);
                } else {
                    setProfile(null);
                    if (isMounted.current) setIsLoading(false);
                }
            }
        );

        return () => {
            isMounted.current = false;
            subscription.unsubscribe();
        };
    }, []);

    const fetchProfile = async (userId: string): Promise<void> => {
        try {
            console.log(`[Auth] Fetching profile for: ${userId}`);
            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', userId)
                .single();

            if (error) {
                console.error('[Auth] fetchProfile DB error:', error.message, error.details, error.hint);
                throw error;
            }
            if (isMounted.current) setProfile(data as Profile);

            // Register push token after profile load (non-blocking)
            registerForPushNotifications()
                .then(token => token && savePushToken(userId, token))
                .catch(err => console.error('[Auth] Push registration error:', err));
        } catch (err: any) {
            console.error('[Auth] fetchProfile catch:', err.message || err);
            if (isMounted.current) setProfile(null);
        } finally {
            if (isMounted.current) {
                console.log('[Auth] Initialized, setting isLoading = false');
                setIsLoading(false);
            }
        }
    };

    const signOut = async () => {
        await supabase.auth.signOut();
    };

    return (
        <AuthContext.Provider value={{ session, profile, isLoading, signOut }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
