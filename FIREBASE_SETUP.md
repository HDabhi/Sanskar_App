# Firebase Setup Guide for Sanskar App

This document provides complete instructions for setting up Firebase for the Sanskar app with parent authentication and data management.

## 1. Create Firebase Project

### Step 1: Go to Firebase Console
1. Visit [Firebase Console](https://console.firebase.google.com/)
2. Click **"Create a project"** or **"Add project"**
3. Enter project name (e.g., "Sanskar")
4. Choose your country
5. Enable/Disable Google Analytics (optional)
6. Click **"Create project"**

### Step 2: Register Your App
1. In the Firebase Console, click the **Android icon** (or iOS icon for Apple)
2. Enter package name: `com.sanskar` (or your app's package name)
3. Optionally add app nickname and SHA-1 certificate fingerprint
4. Click **"Register app"**

## 2. Setup Authentication

### Enable Email/Password Authentication
1. Go to **Authentication** → **Sign-in method**
2. Click on **Email/Password**
3. Toggle **Enable**
4. Click **Save**

### Enable Firestore
1. Go to **Build** → **Firestore Database**
2. Click **"Create database"**
3. Choose location (closest to your users)
4. Start in **Test mode** (for development)
5. Click **"Create"**

### Enable Cloud Storage
1. Go to **Build** → **Storage**
2. Click **"Get started"**
3. Choose location (same as Firestore)
4. Click **"Done"**

## 3. Configure Android Project

### Step 1: Get Google Services Configuration

1. In Firebase Console, go to **Project Settings** (gear icon)
2. Go to **Your apps** section
3. Find your Android app
4. Download **google-services.json**
5. Place it in: `android/app/google-services.json`

### Step 2: Update Android Build Files

#### android/build.gradle
Add Google Services plugin:
```gradle
buildscript {
  repositories {
    google()
    mavenCentral()
  }
  dependencies {
    classpath 'com.android.tools.build:gradle:8.1.0'
    classpath 'com.google.gms:google-services:4.3.15'  // Add this line
  }
}
```

#### android/app/build.gradle
Add the plugin at the end of the file:
```gradle
apply plugin: 'com.android.application'
apply plugin: 'com.google.gms.google-services'  // Add this line

android {
  // ... existing configuration
}
```

## 4. Configure iOS Project

### Step 1: Get GoogleService-Info.plist

1. In Firebase Console, go to **Project Settings** (gear icon)
2. Go to **Your apps** section
3. Find your iOS app
4. Download **GoogleService-Info.plist**

### Step 2: Add to Xcode

1. Open `ios/Sanskar.xcworkspace` in Xcode
2. Right-click **Sanskar** folder
3. Select **"Add Files to Sanskar"**
4. Select downloaded **GoogleService-Info.plist**
5. Check **"Copy items if needed"**
6. Click **"Add"**

## 5. Firestore Database Structure

The app uses the following Firestore structure:

```
parents/
  └── {parentUID}
      ├── email: string
      ├── parentName: string
      ├── occupation: string
      ├── contactNumber: string
      ├── createdAt: timestamp
      └── balaks/
          └── {balakID}
              ├── fullName: string
              ├── standard: string
              ├── birthDate: string
              ├── age: number
              ├── satsangStatus: 'satsangi' | 'gunbhavi'
              ├── photoUrl: string
              └── createdAt: timestamp
```

### Create Firestore Indexes (If Needed)

For search queries to work efficiently, you may need to create composite indexes:

1. Go to **Firestore Database** → **Indexes**
2. Create index for:
   - Collection: `parents/{parentUID}/balaks`
   - Fields: `satsangStatus` (Ascending), `createdAt` (Descending)

## 6. Cloud Storage Structure

Photos are stored in the following structure:

```
parents/{parentUID}/
  └── balaks/{balakID}/
      └── balak_photo_images/
```

### Storage Rules

Set the following storage rules for security:

Go to **Storage** → **Rules** and use:

```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    // Allow authenticated users to read/write their own photos
    match /parents/{parentID}/balaks/{balakID}/{allPaths=**} {
      allow read, write: if request.auth.uid == parentID;
    }
    
    // Deny everything else
    match /{allPaths=**} {
      allow read, write: if false;
    }
  }
}
```

## 7. Firestore Security Rules

Set the following rules for security:

Go to **Firestore Database** → **Rules** and use:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Allow authenticated users to read/write their own parent profile
    match /parents/{parentID} {
      allow read, write: if request.auth.uid == parentID;
      
      // Allow reading balaks subcollection
      match /balaks/{balakID} {
        allow read, write: if request.auth.uid == parentID;
      }

      // Allow reading/writing reports subcollections (Sanskar / Shikshan)
      match /sanskarDailyReports/{reportId} {
        allow read, write: if request.auth.uid == parentID;
      }
      match /shikshanDailyReports/{reportId} {
        allow read, write: if request.auth.uid == parentID;
      }
      match /swasthyaDailyReports/{reportId} {
        allow read, write: if request.auth.uid == parentID;
      }
    }
    
    // Deny everything else
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

## 8. Install Dependencies

Run the following command to install Firebase packages:

```bash
npm install
# or
yarn install
```

## 9. Test the Setup

### Android
```bash
npx react-native run-android
```

### iOS
```bash
npx react-native run-ios
```

## 10. Common Issues and Solutions

### Issue: "FirebaseError: Firebase App is not initialized"
**Solution:** Ensure google-services.json (Android) or GoogleService-Info.plist (iOS) is properly placed and the app is rebuilt.

### Issue: "Permission denied" errors in Firestore/Storage
**Solution:** Check the security rules in Firebase Console and ensure they match the user's UID.

### Issue: "Could not find gradle build tools"
**Solution:** Run `gradlew clean` in the android folder and rebuild.

## 11. User Flow

### Signup Flow
1. Parent enters email, password, and personal information
2. Parent enters child's information and photo
3. Photo is uploaded to Cloud Storage
4. Parent profile is created in Firestore
5. User is authenticated and redirected to Main app

### Login Flow
1. Parent enters email and password
2. Authentication is verified with Firebase Auth
3. User is logged in and redirected to Main app
4. On app restart, auth state is checked and user is auto-logged in

## 12. Data Validation

The app includes validation for:
- **Email:** Valid email format
- **Password:** Minimum 6 characters
- **Phone Number:** 10-digit format
- **Date:** DD/MM/YYYY format
- **Age:** Valid number

## 13. Next Steps

After setup, you can:
1. Test signup/login functionality
2. Create parent profile viewing screen
3. Create balak management screen
4. Add progress tracking functionality
5. Implement push notifications
6. Add analytics

## Reference Files

- Firebase Config: [src/config/firebase.ts](../config/firebase.ts)
- Auth Service: [src/services/authService.ts](../services/authService.ts)
- Storage Service: [src/services/storageService.ts](../services/storageService.ts)
- Login Screen: [src/screens/LoginScreen.tsx](../screens/LoginScreen.tsx)
- Signup Screen: [src/screens/SignupScreen.tsx](../screens/SignupScreen.tsx)

---

For more information, visit [Firebase Documentation](https://firebase.google.com/docs)
