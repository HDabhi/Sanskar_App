import firebase, { firebaseAuth, firebaseDB } from '../config/firebase';

/**
 * Parent / User data interface
 */
export type UserRole = 'parent' | 'admin' | 'volunteer';

export interface ParentData {
  email: string;
  parentName: string;
  occupation: string;
  contactNumber: string;
  satsangStatus?: 'satsangi' | 'gunbhavi';
  createdAt: number;
  uid: string;
  role: UserRole;
  /** Parent: true by default; volunteer: false by default (admin can activate) */
  isActive?: boolean;
  area?: string;
  city?: string;
  state?: string;
  /** Volunteer-only fields */
  gender?: string;
  region?: string;
  kshetra?: string;
  /** Set when a volunteer is linked via admin “Assign parents” (prevents duplicate assignment) */
  assignedVolunteerId?: string | null;
  assignedToVolunteerAt?: number;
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
  /**
   * Optional so older records / other screens remain compatible.
   * Collected during parent signup (Balak info).
   */
  sabhaDurationValue?: number;
  sabhaDurationUnit?: 'month' | 'year';
  sabhaPresence?: 'Regular' | 'Irregular';
  gender?: string;
  region?: string;
  kshetra?: string;
  area?: string;
  city?: string;
  state?: string;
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
    parentData: Omit<ParentData, 'uid' | 'createdAt' | 'email' | 'role'>,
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

      const uid = credential.user.uid;
      const now = Date.now();

      const userDocument: ParentData = {
        email,
        ...parentData,
        uid,
        createdAt: now,
        role: 'parent',
        isActive: true,
      };

      console.log('📝 Saving parent profile to Firestore (users)...');
      await firebaseDB.collection('users').doc(uid).set(userDocument);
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
   * Sign up a new volunteer with email and password.
   * Stores full profile in users collection.
   */
  async signupVolunteer(
    email: string,
    password: string,
    volunteerData: Omit<ParentData, 'uid' | 'createdAt' | 'email' | 'role'>,
  ): Promise<{ userId: string; credential: any }> {
    try {
      console.log('🔐 Starting volunteer signup for:', email);

      const credential = await firebaseAuth.createUserWithEmailAndPassword(
        email,
        password,
      );

      if (!credential.user) {
        throw new Error('Failed to create volunteer user');
      }

      const uid = credential.user.uid;
      const now = Date.now();

      const volunteerDocument: ParentData = {
        email,
        ...volunteerData,
        uid,
        createdAt: now,
        role: 'volunteer',
        isActive: false,
      };
      console.log('📝 Saving volunteer profile to Firestore (users)...');
      await firebaseDB.collection('users').doc(uid).set(volunteerDocument);
      console.log('✅ Volunteer profile saved');

      return {
        userId: uid,
        credential,
      };
    } catch (error) {
      console.error('❌ Volunteer signup error:', error);
      throw this.handleError(error);
    }
  }

  /**
   * Create a volunteer account without switching the current session.
   * Uses a secondary Firebase app instance for Auth.
   */
  async signupVolunteerWithoutSwitchingSession(
    email: string,
    password: string,
    volunteerData: Omit<ParentData, 'uid' | 'createdAt' | 'email' | 'role'>,
  ): Promise<{ userId: string; credential: any }> {
    const secondaryAppName = 'SecondaryAuth';
    let secondaryAuth: any | null = null;
    let credential: any;

    try {
      const existing = firebase.apps.find((a: any) => a.name === secondaryAppName);
      const baseOptions = ((firebase.app() as any)?.options ?? {}) as Record<string, any>;
      const projectId = String(baseOptions.projectId || '');
      if (!projectId) {
        throw new Error(
          'Firebase configuration is missing projectId; cannot create secondary auth app.',
        );
      }

      // Some RN Firebase builds omit databaseURL in app options, but initializeApp requires it.
      // We don't use RTDB here; this is just to satisfy the options contract.
      const optionsWithDbUrl = baseOptions.databaseURL
        ? baseOptions
        : { ...baseOptions, databaseURL: `https://${projectId}.firebaseio.com` };

      const app = (existing ??
        (await (firebase.initializeApp(optionsWithDbUrl as any, secondaryAppName) as any))) as any;
      secondaryAuth = app.auth();

      credential = await secondaryAuth.createUserWithEmailAndPassword(email, password);
      if (!credential.user) throw new Error('Failed to create volunteer user');

      const uid = credential.user.uid;
      const now = Date.now();

      const volunteerDocument: ParentData = {
        email,
        ...volunteerData,
        uid,
        createdAt: now,
        role: 'volunteer',
        isActive: true,
      };

      await firebaseDB.collection('users').doc(uid).set(volunteerDocument);

      return { userId: uid, credential };
    } catch (error) {
      console.error('❌ Volunteer signup (no switch) error:', error);
      throw this.handleError(error);
    } finally {
      try {
        await secondaryAuth?.signOut?.();
      } catch {
        // ignore
      }
    }
  }

  /**
   * Create a parent account without switching the current session (admin use-case).
   * Uses a secondary Firebase app instance for Auth.
   */
  async signupParentWithoutSwitchingSession(
    email: string,
    password: string,
    parentData: Omit<ParentData, 'uid' | 'createdAt' | 'email' | 'role'>,
  ): Promise<{ userId: string; credential: any }> {
    const secondaryAppName = 'SecondaryAuthParent';
    let secondaryAuth: any | null = null;
    let credential: any;

    try {
      const existing = firebase.apps.find((a: any) => a.name === secondaryAppName);
      const baseOptions = ((firebase.app() as any)?.options ?? {}) as Record<string, any>;
      const projectId = String(baseOptions.projectId || '');
      if (!projectId) {
        throw new Error(
          'Firebase configuration is missing projectId; cannot create secondary auth app.',
        );
      }

      const optionsWithDbUrl = baseOptions.databaseURL
        ? baseOptions
        : { ...baseOptions, databaseURL: `https://${projectId}.firebaseio.com` };

      const app = (existing ??
        (await (firebase.initializeApp(optionsWithDbUrl as any, secondaryAppName) as any))) as any;
      secondaryAuth = app.auth();

      credential = await secondaryAuth.createUserWithEmailAndPassword(email, password);
      if (!credential.user) throw new Error('Failed to create parent user');

      const uid = credential.user.uid;
      const now = Date.now();

      const parentDocument: ParentData = {
        email,
        ...parentData,
        uid,
        createdAt: now,
        role: 'parent',
        isActive: true,
      };

      await firebaseDB.collection('users').doc(uid).set(parentDocument);
      return { userId: uid, credential };
    } catch (error) {
      console.error('❌ Parent signup (no switch) error:', error);
      throw this.handleError(error);
    } finally {
      try {
        await secondaryAuth?.signOut?.();
      } catch {
        // ignore
      }
    }
  }

  /**
   * Sign up a new admin (e.g. for future admin invite flow).
   * Stores full profile in users collection.
   */
  async signupAdmin(
    email: string,
    password: string,
    adminData: Omit<ParentData, 'uid' | 'createdAt' | 'email' | 'role'>,
  ): Promise<{ userId: string; credential: any }> {
    try {
      const credential = await firebaseAuth.createUserWithEmailAndPassword(
        email,
        password,
      );
      if (!credential.user) throw new Error('Failed to create admin user');

      const uid = credential.user.uid;
      const now = Date.now();
      const adminDocument: ParentData = {
        email,
        ...adminData,
        uid,
        createdAt: now,
        role: 'admin',
        isActive: true,
      };
      await firebaseDB.collection('users').doc(uid).set(adminDocument);
      return { userId: uid, credential };
    } catch (error) {
      console.error('❌ Admin signup error:', error);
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
   * Update user email in Firebase Auth and in Firestore (users collection).
   */
  async updateEmail(newEmail: string): Promise<void> {
    try {
      const user = firebaseAuth.currentUser;
      if (!user?.uid) {
        throw new Error('No user logged in');
      }
      await user.updateEmail(newEmail);
      await firebaseDB.collection('users').doc(user.uid).update({ email: newEmail });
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
