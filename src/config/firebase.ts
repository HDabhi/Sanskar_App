import firebase from '@react-native-firebase/app';
import '@react-native-firebase/auth';
import '@react-native-firebase/firestore';
import '@react-native-firebase/storage';

/**
 * Firebase Configuration
 * Initialize Firebase with your credentials from Firebase Console
 * 
 * IMPORTANT: Firebase is automatically initialized by React Native Firebase
 * Configuration is picked up from google-services.json (Android) and GoogleService-Info.plist (iOS)
 * 
 * Alternatively, you can pass configuration options:
 */

// Firebase is automatically initialized with native configuration
// If you need to pass custom config, use:
// const firebaseConfig = {
//   apiKey: process.env.REACT_APP_FIREBASE_API_KEY || '',
//   authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN || '',
//   projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID || '',
//   storageBucket: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET || '',
//   messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID || '',
//   appId: process.env.REACT_APP_FIREBASE_APP_ID || '',
// };

// Get Firebase services
export const firebaseAuth = firebase.auth();
export const firebaseDB = firebase.firestore();
export const firebaseStorage = firebase.storage();

export default firebase;
