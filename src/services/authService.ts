import { firebaseAuth } from '../config/firebase';
import { firebaseDB } from '../config/firebase';

/**
 * Parent / User data interface
 */
export type UserRole = 'parent' | 'admin';

export interface ParentData {
  email: string;
  parentName: string;
  occupation: string;
  contactNumber: string;
  createdAt: number;
  uid: string;
  role: UserRole;
}

/**
 * Balak (child) data interface
 */
export interface BalakData {
  parentId: string;
  fullName: string;
  standard: string;
  birthDate: string;
  age: number;
  satsangStatus: 'satsangi' | 'gunbhavi';
  photoUrl?: string;
  createdAt: number;
}

/**
 * Authentication Service
 * Handles Firebase Authentication operations
 */
class AuthService {
  /**
   * Sign up a new parent with email and password
   */
  async signupParent(
    email: string,
    password: string,
    parentData: Omit<ParentData, 'uid' | 'createdAt' | 'email'>,
  ): Promise<{ userId: string; credential: any }> {
    try {
      console.log('🔐 Starting signup for:', email);
      
      // Create user with email and password
      const credential = await firebaseAuth.createUserWithEmailAndPassword(
        email,
        password,
      );

      if (!credential.user) {
        throw new Error('Failed to create user');
      }

      console.log('✅ User created:', credential.user.uid);

      // Store parent data in Firestore
      const parentDocument: ParentData = {
        email,
        ...parentData,
        uid: credential.user.uid,
        createdAt: Date.now(),
        role: 'parent',
      };

      console.log('📝 Saving parent profile to Firestore...');
      await firebaseDB.collection('parents').doc(credential.user.uid).set(parentDocument);
      console.log('✅ Parent profile saved');

      return {
        userId: credential.user.uid,
        credential,
      };
    } catch (error) {
      console.error('❌ Signup error:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Login with email and password
   */
  async loginWithEmailPassword(
    email: string,
    password: string,
  ): Promise<any> {
    try {
      console.log('🔐 Logging in with:', email);
      const credential = await firebaseAuth.signInWithEmailAndPassword(
        email,
        password,
      );
      console.log('✅ Login successful:', credential.user?.uid);
      return credential;
    } catch (error) {
      console.error('❌ Login error:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Get current logged in user
   */
  getCurrentUser() {
    return firebaseAuth.currentUser;
  }

  /**
   * Logout
   */
  async logout(): Promise<void> {
    try {
      console.log('🚪 Logging out...');
      await firebaseAuth.signOut();
      console.log('✅ Logout successful');
    } catch (error) {
      console.error('❌ Logout error:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Send password reset email
   */
  async sendPasswordResetEmail(email: string): Promise<void> {
    try {
      await firebaseAuth.sendPasswordResetEmail(email);
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Update user email
   */
  async updateEmail(newEmail: string): Promise<void> {
    try {
      const user = firebaseAuth.currentUser;
      if (!user) {
        throw new Error('No user logged in');
      }
      await user.updateEmail(newEmail);

      // Update email in Firestore
      if (user.uid) {
        await firebaseDB.collection('parents').doc(user.uid).update({
          email: newEmail,
        });
      }
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Update user password
   */
  async updatePassword(newPassword: string): Promise<void> {
    try {
      const user = firebaseAuth.currentUser;
      if (!user) {
        throw new Error('No user logged in');
      }
      await user.updatePassword(newPassword);
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Handle Firebase errors with detailed messages
   */
  private handleError(error: any): Error {
    let message = 'An error occurred';

    if (error.code) {
      switch (error.code) {
        case 'auth/email-already-in-use':
          message = 'Email already in use. Please use a different email.';
          break;
        case 'auth/invalid-email':
          message = 'Invalid email address.';
          break;
        case 'auth/weak-password':
          message = 'Password is too weak. Use at least 6 characters.';
          break;
        case 'auth/user-not-found':
          message = 'User not found. Please sign up first.';
          break;
        case 'auth/wrong-password':
          message = 'Incorrect password.';
          break;
        case 'auth/user-disabled':
          message = 'User account has been disabled.';
          break;
        case 'auth/too-many-requests':
          message = 'Too many login attempts. Please try again later.';
          break;
        case 'auth/network-request-failed':
          message = 'Network error. Please check your internet connection and try again.';
          break;
        default:
          message = error.message || 'An error occurred';
      }
    } else if (error.message) {
      // Handle non-code errors
      if (error.message.toLowerCase().includes('network')) {
        message = 'Network error. Please check your internet connection and try again.';
      } else {
        message = error.message;
      }
    }

    console.error('❌ Auth Error:', { code: error.code, message: error.message, finalMessage: message });
    return new Error(message);
  }
}

export const authService = new AuthService();
