# 🔧 Firebase Troubleshooting Guide - Network Request Failed

## Overview
This guide helps resolve "Network request failed" errors during signup and other Firebase operations.

---

## 🚨 Common Causes and Solutions

### 1. **Internet Connection Issue**
**Symptoms:**
- "Network request failed" error
- Error occurs consistently regardless of credentials
- Works on some devices but not others

**Solutions:**
```
✅ Check Device Internet:
   - Verify WiFi is connected and working
   - Try switching between WiFi and mobile data
   - Restart router/modem
   - Check if other apps can access internet

✅ Check Emulator/Device:
   - Restart the emulator
   - Restart the device
   - Clear app cache: Settings > Apps > Sanskar > Clear Cache
```

---

### 2. **Firebase Project Not Properly Initialized**
**Symptoms:**
- "Network request failed" on Firebase operations
- Works locally but fails on deployed build
- Errors in specific operations (auth, firestore, storage)

**Solutions:**

#### Check Firebase Configuration
1. Verify `google-services.json` exists in `android/app/`
2. Check Firebase Console for correct project ID

```bash
# Check if google-services.json is in the right place
ls -la android/app/google-services.json

# Expected output: File exists
```

#### Verify Build Configuration
```gradle
// android/build.gradle
buildscript {
  dependencies {
    classpath 'com.google.gms:google-services:4.3.15'  // ✅ Should be present
  }
}

// android/app/build.gradle
apply plugin: 'com.google.gms.google-services'  // ✅ Should be at the end
```

#### For iOS (if needed)
```bash
# Verify GoogleService-Info.plist exists
ls -la ios/Sanskar/GoogleService-Info.plist

# Run pod install
cd ios && pod install && cd ..
```

---

### 3. **Firebase Security Rules Blocking Access**
**Symptoms:**
- Login works but signup fails at Firestore write
- Photo upload fails
- "Permission denied" in console logs

**Solutions:**

#### Check Firestore Rules (Firebase Console)
Go to: **Firebase Console > Firestore > Rules**

Enable public read/write for testing:
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // ⚠️ WARNING: DO NOT USE IN PRODUCTION
    match /{document=**} {
      allow read, write: if true;
    }
  }
}
```

**Production Rules (Recommended):**
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Only authenticated users can access
    match /parents/{parentId} {
      allow read, write: if request.auth.uid == parentId;
      
      // Balaks sub-collection
      match /balaks/{balakId} {
        allow read, write: if request.auth.uid == parentId;
      }
    }
  }
}
```

#### Check Cloud Storage Rules
Go to: **Firebase Console > Storage > Rules**

For development/testing:
```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /{allPaths=**} {
      allow read, write: if true;  // ⚠️ Testing only
    }
  }
}
```

**Production:**
```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /parents/{parentId}/balaks/{balakId}/{allPaths=**} {
      allow read, write: if request.auth.uid == parentId;
    }
  }
}
```

---

### 4. **Firebase Services Not Enabled**
**Symptoms:**
- Specific operation fails (auth works, firestore fails)
- Error mentions service isn't available

**Solutions:**

#### Check Firebase Console
1. Go to [Firebase Console](https://console.firebase.google.com)
2. Select your project: `sanskar-f6525`
3. Verify these are enabled:

```
✅ Authentication > Sign-in method > Email/Password (ENABLED)
✅ Firestore Database (CREATED)
✅ Cloud Storage (CREATED)
```

**To Enable a Service:**
1. Click on the service in left sidebar
2. Click "Enable" or "Create"
3. Follow the setup wizard

---

### 5. **Project Quota Exceeded**
**Symptoms:**
- "Quota exceeded" error
- Errors start after many operations
- Error code: `quota-exceeded`

**Solutions:**
```
✅ Check Firebase Pricing Plan:
   - Go to Firebase Console > Settings > Plan details
   - Upgrade to Blaze (Pay-as-you-go) if on Spark
   
✅ Monitor Usage:
   - Dashboard > Overview > Usage
   - Check daily operation counts
   
✅ Optimize Code:
   - Batch write operations
   - Use transaction for atomic operations
```

---

## 📊 Step-by-Step Debugging Process

### Step 1: Check Console Logs
Look for detailed error messages:

```
When signing up, watch for logs like:
📝 Starting signup for: user@email.com
✅ User created: uid123
📝 Saving parent profile to Firestore...
❌ Error in console shows:
   - Error code
   - Error message
   - Which operation failed
```

### Step 2: Test with Minimal Data
Reduce complexity to isolate the issue:

```typescript
// First test: Auth only (no photo)
const testSignup = async () => {
  try {
    await authService.signupParent(
      'test@test.com',
      'password123',
      {
        parentName: 'Test Parent',
        occupation: 'Testing',
        contactNumber: '1234567890',
      }
    );
    console.log('✅ Auth signup works');
  } catch (error) {
    console.error('❌ Auth signup failed:', error);
  }
};
```

### Step 3: Test Each Firebase Service

```typescript
// Test Firestore
const testFirestore = async () => {
  try {
    const doc = await firebaseDB
      .collection('test')
      .doc('test-doc')
      .set({ test: 'data' });
    console.log('✅ Firestore write works');
  } catch (error) {
    console.error('❌ Firestore write failed:', error);
  }
};

// Test Storage
const testStorage = async () => {
  try {
    const blob = new Blob(['test data']);
    await firebaseStorage
      .ref('test/test.txt')
      .put(blob);
    console.log('✅ Storage upload works');
  } catch (error) {
    console.error('❌ Storage upload failed:', error);
  }
};
```

### Step 4: Check Network Conditions
Enable network throttling in DevTools:

```
Chrome DevTools:
1. Open DevTools (F12)
2. Network tab
3. Throttle to "Slow 3G"
4. Observe if errors persist
```

---

## 🔍 Network Error Details

### Understanding the Error
When you see "Network request failed", check:

```
Error message breakdown:
{
  code: 'auth/network-request-failed'  // Which service failed
    OR
  'firestore/...'
  'storage/...',
  
  message: 'Network request failed',  // Generic message
  
  originalError: {
    code: 'ECONNREFUSED'  // Socket-level error
  }
}
```

### Common Error Codes
```
ECONNREFUSED    → Connection rejected (server down)
ETIMEDOUT       → Request took too long
ENOTFOUND       → DNS resolution failed
403 Forbidden   → Permission denied
401 Unauthorized    → Not authenticated
500 Server Error    → Firebase server issue
```

---

## 🎯 Recommended Fix Order

1. **Check Internet Connection**
   - Test on device with WiFi
   - Test app internet access
   - Restart device

2. **Verify Firebase Setup**
   - Confirm `google-services.json` exists
   - Check Firebase Console project is correct
   - Enable all required services

3. **Check Security Rules**
   - Start with permissive rules
   - Check console logs for permission errors
   - Update rules in Firebase Console

4. **Test Step by Step**
   - Remove photo upload first (optional operation)
   - Sign up with minimal data
   - Verify each Firebase service separately

5. **Monitor App Logs**
   - Watch console for detailed error messages
   - Check Firebase Console logs
   - Look for rate limiting (too many requests)

---

## 📱 Testing on Real Device

### Best Practices
```bash
# 1. Clean build on actual device
npx react-native run-android --reset-cache

# 2. Monitor logs while testing
npx react-native log-android

# 3. Check device internet
# Settings > WiFi/Mobile > Test connection
# Open browser to verify internet works
```

### Real Device Network Issues
```
✅ WiFi connection:
   - Check if WiFi has internet (not just connected)
   - Restart WiFi router
   - Forget and rejoin WiFi network

✅ Mobile data:
   - Enable mobile data in settings
   - Check if unlimited or have reached limit
   - Toggle airplane mode on/off

✅ Proxy/VPN:
   - Disable VPN if running
   - Check if mobile carrier proxies traffic
```

---

## 🚀 Final Checklist

Before reporting an issue, verify:

- [ ] Device has internet connection (browser works)
- [ ] Firebase `google-services.json` is in `android/app/`
- [ ] Firebase Console shows all services enabled
- [ ] Firestore and Storage security rules allow testing
- [ ] App logs show which Firebase operation failed
- [ ] Error message is clearly displayed to user
- [ ] Photo upload is optional (doesn't block signup)
- [ ] Form validation works before Firebase call
- [ ] Error is caught with helpful message

---

## 📞 Getting Help

### If issue persists:

1. **Collect Information**
   ```
   - Device type and Android version
   - Network type (WiFi/Mobile)
   - Complete error message from console
   - Firebase project ID
   - Steps to reproduce
   ```

2. **Check Logs**
   ```bash
   # Android logs
   npx react-native log-android
   
   # Firebase Console: 
   # Go to Firestore > Logs tab
   # Go to Storage > Logs tab
   # Go to Authentication > Sign-in method > Logs tab
   ```

3. **Validate Setup**
   ```bash
   # Check file exists
   ls -la android/app/google-services.json
   
   # Check for obvious config issues
   cat android/app/google-services.json | grep project_id
   ```

---

## 💡 Key Improvements Made

✅ **Better Error Messages** - Shows which operation failed
✅ **Detailed Logging** - Console shows step-by-step progress
✅ **Graceful Degradation** - Photo upload doesn't block signup
✅ **Network Error Handling** - Detects and displays network issues
✅ **Non-Blocking Photo** - Account created even if photo upload fails
✅ **User-Friendly Alerts** - Clear messages about what went wrong

---

## 🎓 Learning Resources

- [Firebase Documentation](https://firebase.google.com/docs)
- [React Native Firebase](https://rnfirebase.io/)
- [Firebase Security Rules](https://firebase.google.com/docs/database/security)
- [Firebase Authentication](https://firebase.google.com/docs/auth)
- [Debugging React Native](https://reactnative.dev/docs/debugging)
