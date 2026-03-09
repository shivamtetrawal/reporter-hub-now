import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

const getSupabaseEnvHint = () => {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY;
  if (!url || !key) {
    return "Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY. Restart the dev server after updating .env.";
  }
  return "Check your internet connection, Supabase project status, and restart the dev server so env vars are reloaded.";
};

export interface Profile {
  id: string;
  email: string | null;
  full_name: string;
  username: string;
  phone: string | null;
  avatar_url: string | null;
  role: "free" | "paid" | "reporter" | "bureau" | "state_bureau" | "admin" | "channel";
  state: string | null;
  district: string | null;
  category: string | null;
  referral_code: string | null;
  approval_status: "pending" | "approved" | "rejected";
  yearly_fee_paid: boolean | null;
  monthly_sub_active: boolean | null;
  total_earnings: number | null;
  pending_payout: number | null;
  created_at: string | null;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  signUp: (data: SignUpData) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

interface SignUpData {
  email: string;
  password: string;
  fullName: string;
  username: string;
  phone?: string;
  role: "free" | "paid" | "reporter" | "channel";
  state?: string;
  district?: string;
  category?: string;
  referralCode?: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .maybeSingle();

      if (error) throw error;
      setProfile(data as Profile | null);
    } catch (error) {
      console.error("Error fetching profile:", error);
    }
  };

  const refreshProfile = async () => {
    if (user?.id) {
      await fetchProfile(user.id);
    }
  };

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);

        if (session?.user) {
          // Use setTimeout to avoid Supabase deadlock
          setTimeout(() => fetchProfile(session.user.id), 0);
        } else {
          setProfile(null);
        }

        if (event === "SIGNED_IN") {
          toast.success("Welcome back!");
        } else if (event === "SIGNED_OUT") {
          toast.info("You have been signed out");
        }
      }
    );

    // THEN check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchProfile(session.user.id);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signUp = async (data: SignUpData) => {
    setLoading(true);
    try {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          emailRedirectTo: window.location.origin,
          data: {
            full_name: data.fullName,
            username: data.username,
          },
        },
      });

      if (authError) throw authError;

      if (authData.user) {
        // Update profile with additional info
        const updateData: Record<string, unknown> = {
          full_name: data.fullName,
          username: data.username,
          phone: data.phone,
          role: data.role,
          state: data.state,
          district: data.district,
          approval_status: data.role === "reporter" ? "pending" : "approved",
          ...(data.role === "channel" ? { referral_code: null } : {}),
        };
        
        // Only add category if it's a valid value
        if (data.category) {
          updateData.category = data.category;
        }
        
        const { error: profileError } = await supabase
          .from("profiles")
          .update(updateData)
          .eq("id", authData.user.id);
        if (profileError) {
          console.error("Profile update error:", profileError);
        }

        // Handle referral - for both reporters and supporters
        if (data.referralCode && (data.role === "reporter" || data.role === "paid")) {
          const { data: referrer } = await supabase
            .from("profiles")
            .select("id")
            .eq("referral_code", data.referralCode)
            .maybeSingle();

          if (referrer) {
            await supabase
              .from("profiles")
              .update({ referred_by: referrer.id })
              .eq("id", authData.user.id);
          }
        }

        toast.success("Account created! Please check your email to verify.");
      }
    } catch (error: any) {
      if (error instanceof TypeError && typeof error.message === "string" && error.message.toLowerCase().includes("fetch")) {
        console.error("Supabase network error during signUp:", error);
        toast.error(`Unable to connect to Supabase. ${getSupabaseEnvHint()}`);
      } else {
        toast.error(error.message || "Failed to create account");
      }
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const signIn = async (email: string, password: string) => {
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;
    } catch (error: any) {
      if (error instanceof TypeError && typeof error.message === "string" && error.message.toLowerCase().includes("fetch")) {
        console.error("Supabase network error during signIn:", error);
        toast.error(`Unable to connect to Supabase. ${getSupabaseEnvHint()}`);
      } else {
        toast.error(error.message || "Failed to sign in");
      }
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const signOut = async () => {
    try {
      await supabase.auth.signOut();
      setProfile(null);
    } catch (error: any) {
      toast.error(error.message || "Failed to sign out");
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        loading,
        signUp,
        signIn,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
