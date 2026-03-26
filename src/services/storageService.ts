import { firebaseDB, firebaseStorage } from '../config/firebase';
import { ParentData, BalakData } from './authService';

/**
 * Storage Service
 * All user data (parent, volunteer, admin) is stored in the users collection.
 * Balaks and reports are under users/{userId}/...
 */
class StorageService {
  /**
   * Get user profile from users collection.
   */
  async getParentProfile(userId: string): Promise<ParentData | null> {
    try {
      const doc = await firebaseDB.collection('users').doc(userId).get();
      if (doc.exists) {
        return doc.data() as ParentData;
      }
      return null;
    } catch (error) {
      throw this.handleError(error, 'Get parent profile');
    }
  }

  /**
   * Update user profile in users collection.
   */
  async updateParentProfile(
    userId: string,
    data: Partial<Omit<ParentData, 'uid' | 'createdAt'>>,
  ): Promise<void> {
    try {
      await firebaseDB.collection('users').doc(userId).update({
        ...data,
        updatedAt: Date.now(),
      });
    } catch (error) {
      throw this.handleError(error, 'Update parent profile');
    }
  }

  /**
   * Add balak (child) profile
   */
  async addBalakProfile(parentId: string, balakData: Omit<BalakData, 'parentId' | 'createdAt'>) {
    try {
      const balakDocument: BalakData = {
        parentId,
        ...balakData,
        createdAt: Date.now(),
      };

      const docRef = await firebaseDB
        .collection('users')
        .doc(parentId)
        .collection('balaks')
        .add(balakDocument);

      return {
        id: docRef.id,
        ...balakDocument,
      };
    } catch (error) {
      throw this.handleError(error, 'Add balak profile');
    }
  }

  /**
   * Get all balaks for a parent
   */
  async getBalaksForParent(parentId: string): Promise<(BalakData & { id: string })[]> {
    try {
      const snapshot = await firebaseDB
        .collection('users')
        .doc(parentId)
        .collection('balaks')
        .get();

      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      })) as (BalakData & { id: string })[];
    } catch (error) {
      throw this.handleError(error, 'Get balaks');
    }
  }

  /**
   * Get specific balak profile
   */
  async getBalakProfile(parentId: string, balakId: string): Promise<(BalakData & { id: string }) | null> {
    try {
      const doc = await firebaseDB
        .collection('users')
        .doc(parentId)
        .collection('balaks')
        .doc(balakId)
        .get();

      if (doc.exists) {
        return {
          id: doc.id,
          ...doc.data(),
        } as BalakData & { id: string };
      }
      return null;
    } catch (error) {
      throw this.handleError(error, 'Get balak profile');
    }
  }

  /**
   * Update balak profile
   */
  async updateBalakProfile(
    parentId: string,
    balakId: string,
    data: Partial<Omit<BalakData, 'parentId' | 'createdAt'>>,
  ): Promise<void> {
    try {
      await firebaseDB
        .collection('users')
        .doc(parentId)
        .collection('balaks')
        .doc(balakId)
        .update({
          ...data,
          updatedAt: Date.now(),
        });
    } catch (error) {
      throw this.handleError(error, 'Update balak profile');
    }
  }

  /**
   * Delete balak profile
   */
  async deleteBalakProfile(parentId: string, balakId: string): Promise<void> {
    try {
      await firebaseDB
        .collection('users')
        .doc(parentId)
        .collection('balaks')
        .doc(balakId)
        .delete();
    } catch (error) {
      throw this.handleError(error, 'Delete balak profile');
    }
  }

  /**
   * Upload balak photo to Firebase Storage
   */
  async uploadBalakPhoto(
    parentId: string,
    balakId: string,
    photoUri: string,
  ): Promise<string> {
    try {
      const filename = `balak_${balakId}_${Date.now()}.jpg`;
      const storagePath = `users/${parentId}/balaks/${balakId}/${filename}`;

      console.log('Uploading photo to:', storagePath);

      // Upload file from URI
      const response = await fetch(photoUri);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch image: ${response.status}`);
      }

      const blob = await response.blob();
      console.log('Blob created, size:', blob.size);

      // Upload to Firebase Storage
      const task = firebaseStorage.ref(storagePath).put(blob);
      
      // Monitor upload progress
      task.on('state_changed', snapshot => {
        const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
        console.log('Upload progress:', progress.toFixed(2) + '%');
      });

      await task;
      console.log('✅ File uploaded successfully');

      // Get download URL
      const downloadUrl = await firebaseStorage.ref(storagePath).getDownloadURL();
      console.log('✅ Download URL obtained');

      return downloadUrl;
    } catch (error: any) {
      console.error('❌ Photo upload error:', error);
      throw this.handleError(error, 'Photo upload failed');
    }
  }

  /**
   * Delete balak photo from Firebase Storage
   */
  async deleteBalakPhoto(parentId: string, balakId: string, photoUrl: string): Promise<void> {
    try {
      // Extract path from download URL
      const pathMatch = photoUrl.match(/o\/(.*?)\?/);
      if (pathMatch && pathMatch[1]) {
        const decodedPath = decodeURIComponent(pathMatch[1]);
        await firebaseStorage.ref(decodedPath).delete();
      }
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Check if email exists in users collection.
   */
  async checkEmailExists(email: string): Promise<boolean> {
    try {
      const snapshot = await firebaseDB
        .collection('users')
        .where('email', '==', email)
        .limit(1)
        .get();
      return !snapshot.empty;
    } catch (error) {
      throw this.handleError(error, 'Check email');
    }
  }

  /**
   * Search balaks by name
   */
  async searchBalaks(parentId: string, searchTerm: string): Promise<(BalakData & { id: string })[]> {
    try {
      const snapshot = await firebaseDB
        .collection('users')
        .doc(parentId)
        .collection('balaks')
        .get();

      return snapshot.docs
        .filter(doc => {
          const data = doc.data() as BalakData;
          return data.fullName.toLowerCase().includes(searchTerm.toLowerCase());
        })
        .map(doc => ({
          id: doc.id,
          ...doc.data(),
        })) as (BalakData & { id: string })[];
    } catch (error) {
      throw this.handleError(error, 'Search balaks');
    }
  }

  /**
   * Get balaks by satsang status
   *
   * NOTE: `satsangStatus` now lives on the parent (users) document, not balak.
   * This method is kept for backward-compat but no longer queries by status.
   */
  async getBalaksByStatus(
    parentId: string,
    status: 'satsangi' | 'gunbhavi',
  ): Promise<(BalakData & { id: string })[]> {
    try {
      void status;
      const snapshot = await firebaseDB
        .collection('users')
        .doc(parentId)
        .collection('balaks')
        .get();

      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      })) as (BalakData & { id: string })[];
    } catch (error) {
      throw this.handleError(error, 'Get balaks by status');
    }
  }

  /**
   * Handle errors with detailed messages
   */
  private handleError(error: any, context: string = 'Operation'): Error {
    let message = context + ' failed';

    if (error.code) {
      switch (error.code) {
        case 'storage/unauthorized':
          message = 'Storage access denied. Check Firebase Security Rules.';
          break;
        case 'storage/canceled':
          message = 'Upload was canceled.';
          break;
        case 'storage/unknown':
          message = 'An unknown error occurred during storage operation.';
          break;
        case 'permission-denied':
        case 'firestore/permission-denied':
          message = 'Permission denied. Check Firestore Security Rules.';
          break;
        case 'unauthenticated':
          message = 'User not authenticated.';
          break;
        case 'network-error':
          message = 'Network error. Please check your internet connection.';
          break;
        default:
          message = error.message || message;
      }
    } else if (error.message) {
      if (error.message.toLowerCase().includes('network')) {
        message = 'Network error. Please check your internet connection.';
      } else if (error.message.toLowerCase().includes('firebase')) {
        message = 'Firebase operation failed. ' + error.message;
      } else {
        message = error.message;
      }
    }

    console.error('❌ Storage Error:', { context, originalError: error, finalMessage: message });
    return new Error(message);
  }
}

export const storageService = new StorageService();
