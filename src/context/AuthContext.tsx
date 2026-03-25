import React, { createContext, useState, useContext, useEffect } from 'react';
import { firebaseAuth } from '../config/firebase';
import { storageService } from '../services/storageService';
import { authService, ParentData, UserRole } from '../services/authService';

interface AuthContextType {
  currentUser: any;
  parentData: ParentData | null;
  role: UserRole | null;
  isAdmin: boolean;
  isVolunteer: boolean;
  isLoading: boolean;
  isAuthenticated: boolean;
  error: string | null;
  refreshParentData: () => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const normalizeUserRole = (role: unknown): UserRole => {
  console.log('🔍 Normalizing role:', role);
  const value = String(role ?? '')
    .trim()
    .toLowerCase();

  if (value === 'admin' || value === 'parent' || value === 'volunteer') {
    return value;
  }

  // Default fallback for older/missing/invalid data
  return 'parent';
};

/**
 * Auth Provider Component
 * Manages global authentication state and Firebase integration
 * 
 * Features:
 * - Listens to Firebase auth state changes
 * - Auto-fetches parent profile data on login
 * - Handles logout and session cleanup
 * - Provides global auth state to the app
 */
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [parentData, setParentData] = useState<ParentData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /**
   * Listen to authentication state changes from Firebase
   * Automatically handle login/logout events
   */
  useEffect(() => {
    const unsubscribe = firebaseAuth.onAuthStateChanged(async user => {
      try {
        setError(null);
        if (user) {
          setCurrentUser(user);
          // Fetch parent data from Firestore
          const data = await storageService.getParentProfile(user.uid);
          if (data) {
            setParentData({
              ...data,
              role: normalizeUserRole((data as any).role),
            });
          } else {
            setParentData(null);
          }
          console.log('✅ User authenticated:', user.email);
        } else {
          setCurrentUser(null);
          setParentData(null);
          console.log('❌ User logged out');
        }
      } catch (error) {
        console.error('❌ Error in auth state listener:', error);
        const errorMessage = error instanceof Error ? error.message : 'Failed to load user data';
        setError(errorMessage);
        // Keep user logged in even if profile fetch fails
        // so they don't get logged out
      } finally {
        setIsLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  /**
   * Refresh parent data from Firestore
   * Useful after profile updates
   */
  const refreshParentData = async () => {
    if (currentUser) {
      try {
        setError(null);
        const data = await storageService.getParentProfile(currentUser.uid);
        setParentData(data);
        console.log('✅ Parent data refreshed');
      } catch (error) {
        console.error('❌ Error refreshing parent data:', error);
        const errorMessage = error instanceof Error ? error.message : 'Failed to refresh data';
        setError(errorMessage);
        throw error;
      }
    }
  };

  /**
   * Logout user
   * Clears auth state and Firestore data
   */
  const logout = async () => {
    try {
      setError(null);
      await authService.logout();
      // Clear local state
      setCurrentUser(null);
      setParentData(null);
      console.log('✅ Logout successful');
    } catch (error) {
      console.error('❌ Error logging out:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to logout';
      setError(errorMessage);
      throw error;
    }
  };

  /**
   * Clear error messages
   */
  const clearError = () => {
    setError(null);
  };

  const value: AuthContextType = {
    currentUser,
    parentData,
    role: parentData?.role ?? null,
    isAdmin: parentData?.role === 'admin',
    isVolunteer: parentData?.role === 'volunteer',
    isLoading,
    isAuthenticated: !!currentUser,
    error,
    refreshParentData,
    logout,
    clearError,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

/**
 * Hook to use Auth Context
 * Ensures context is used within AuthProvider
 */
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
