import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { User, UserRole } from "../types";
import { auth, syncUserProfile, updateSafeUserProfile } from "../firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { CAN_USE_TEST_TOOLS } from "../config/env";
import { sanitizeExternalUrl } from "../utils/security";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isFirebaseBacked: boolean;
  loginTestUser: (role: UserRole, roleName: string) => void;
  logout: () => Promise<void>;
  updateProfilePicture: (url: string) => Promise<void>;
  updateProfile: (data: Record<string, unknown>) => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const loadFirebaseUser = async () => {
    const firebaseUser = auth.currentUser;
    if (!firebaseUser) {
      setUser(null);
      return;
    }
    const profile = await syncUserProfile(firebaseUser);
    setUser(profile);
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const profile = await syncUserProfile(firebaseUser);
          setUser(profile);
        } catch (e) {
          console.warn("Failed to load user profile:", e);
          setUser({
            id: firebaseUser.uid,
            name: firebaseUser.displayName || firebaseUser.email?.split("@")[0] || "Player",
            email: firebaseUser.email || "",
            emailVerified: firebaseUser.emailVerified,
            role: UserRole.USER,
            profilePicture: firebaseUser.photoURL || undefined,
          });
        }
      } else {
        setUser((prev) => (CAN_USE_TEST_TOOLS && prev?.isTestSession ? prev : null));
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const loginTestUser = (role: UserRole, roleName: string) => {
    if (!CAN_USE_TEST_TOOLS) {
      throw new Error("Test clearance switching is disabled in production builds.");
    }
    setUser({
      id: `demo-${roleName.toLowerCase()}`,
      name: `${roleName}_Preview`,
      email: `${roleName.toLowerCase()}@staging.local`,
      emailVerified: true,
      role,
      isTestSession: true,
      profilePicture:
        "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=200&auto=format&fit=crop&q=80",
    });
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.warn("Sign out error:", e);
    }
    setUser(null);
  };

  const updateProfilePicture = async (rawUrl: string) => {
    if (!user) return;
    const cleanUrl = sanitizeExternalUrl(rawUrl);
    if (!cleanUrl) {
      throw new Error("Avatar URL must be a valid https:// or http:// link.");
    }
    if (!user.isTestSession) {
      await updateSafeUserProfile(user.id, { profilePicture: cleanUrl });
    }
    setUser((prev) => (prev ? { ...prev, profilePicture: cleanUrl } : null));
  };

  const updateProfile = async (data: Record<string, unknown>) => {
    if (!user) return;
    let applied = data;
    if (!user.isTestSession) {
      applied = await updateSafeUserProfile(user.id, data);
    }
    setUser((prev) => (prev ? { ...prev, ...applied } : null));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isFirebaseBacked: Boolean(user && !user.isTestSession),
        loginTestUser,
        logout,
        updateProfilePicture,
        updateProfile,
        refreshProfile: loadFirebaseUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
