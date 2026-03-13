# Firebase Console Setup - Visual Guide

## What to Configure in Firebase Console

### 1. Authentication Setup

**Location:** Firebase Console → Project → Authentication → Sign-in method

**Enable Email/Password:**
- Click "Email/Password"
- Toggle "Enable"
- Click "Save"

**Screenshot shows:**
- Email/Password provider in "Enabled" state
- Password requirements settings
- Test mode option

---

### 2. Firestore Database Setup

**Location:** Firebase Console → Project → Firestore Database

**Create Database:**
- Click "Create database"
- Select location (closest to your users)
- Choose "Start in test mode" (for development)
- Click "Create"

**After Creation:**
- You'll see empty collections ready
- Database is now ready to receive data

---

### 3. Cloud Storage Setup

**Location:** Firebase Console → Project → Storage

**Create Bucket:**
- Click "Get started"
- Choose location (same as Firestore recommended)
- Click "Done"

**Bucket Structure:**
- Empty initially
- Will be populated with photos as users upload

---

### 4. Android Configuration

**Location:** Firebase Console → Project Settings → Your apps

**For Android App:**
1. Click the gear icon → "Project Settings"
2. Scroll to "Your apps" section
3. Find/Select your Android app
4. Click the menu icon → "Download config file"
5. Download `google-services.json`
6. Place in: `android/app/google-services.json`

**Download button:**
- Shows "google-services.json" file download

---

### 5. iOS Configuration

**Location:** Firebase Console → Project Settings → Your apps

**For iOS App:**
1. Click the gear icon → "Project Settings"
2. Scroll to "Your apps" section
3. Find/Select your iOS app
4. Click the menu icon → "Download GoogleService-Info.plist"
5. Download `GoogleService-Info.plist`
6. Add to Xcode project (Sanskar folder)

**Download button:**
- Shows "GoogleService-Info.plist" file download

---

### 6. Security Rules - Firestore

**Location:** Firebase Console → Firestore → Rules

**Replace default rules with:**
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Allow users to access their own parent profile
    match /parents/{parentID} {
      allow read, write: if request.auth.uid == parentID;
      
      // Allow users to access their own balaks subcollection
      match /balaks/{balakID} {
        allow read, write: if request.auth.uid == parentID;
      }

      // Allow users to access their own reports subcollections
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

**Steps:**
1. Click "Rules" tab
2. Replace all content with above rules
3. Click "Publish"

---

### 7. Security Rules - Cloud Storage

**Location:** Firebase Console → Storage → Rules

**Replace default rules with:**
```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    // Allow authenticated users to upload and download their own files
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

**Steps:**
1. Click "Rules" tab
2. Replace all content with above rules
3. Click "Publish"

---

## Firestore Data Structure

After users sign up, the database will look like:

```
firestore/
└── parents/
    ├── uid_user1/
    │   ├── email: "parent1@example.com"
    │   ├── parentName: "John Doe"
    │   ├── occupation: "Engineer"
    │   ├── contactNumber: "9876543210"
    │   ├── createdAt: 1708585200
    │   └── balaks/
    │       ├── balak_id_1/
    │       │   ├── fullName: "Raj Doe"
    │       │   ├── standard: "5th"
    │       │   ├── birthDate: "15/06/2015"
    │       │   ├── age: 9
    │       │   ├── satsangStatus: "satsangi"
    │       │   ├── photoUrl: "https://..."
    │       │   └── createdAt: 1708585300
    │       └── balak_id_2/
    │           └── ... (another child)
    │
    └── uid_user2/
        └── ... (another parent)
```

---

## Cloud Storage Data Structure

After users upload photos, storage will look like:

```
gs://project-bucket/
└── parents/
    ├── uid_user1/
    │   └── balaks/
    │       ├── balak_id_1/
    │       │   └── balak_photo_1708585300123.jpg
    │       └── balak_id_2/
    │           └── balak_photo_1708585400456.jpg
    │
    └── uid_user2/
        └── ... (another parent's photos)
```

---

## Indexes (Composite)

For advanced search queries, you may need to create composite indexes:

**Location:** Firebase Console → Firestore → Indexes

**If system suggests creating indexes:**
- Click "Create Index" when prompted
- Or manually create for:
  - Collection: `parents/{parentID}/balaks`
  - Fields: 
    - `satsangStatus` (Ascending)
    - `createdAt` (Descending)

---

## Monitoring Dashboard

**Location:** Firebase Console → Project Dashboard

**Monitor:**
- Real-time database connections
- Active users
- Authentication sign-ups
- Storage usage
- Firestore read/write operations

**Usage Quotas:**
- View your daily quota
- Monitor costs
- Set up alerts for high usage

---

## Project Settings

**Location:** Firebase Console → Project Settings (gear icon)

**Contains:**
- Project ID (needed for configuration)
- Project number
- Service accounts
- Web API key
- Configuration for all platforms

**Important:** 
- Project ID is used in code
- Keep this information secure

---

## Web API Key (Not Needed for React Native)

For reference, the Web API key is shown in Project Settings, but **NOT needed** for React Native Firebase since:
- Android uses `google-services.json`
- iOS uses `GoogleService-Info.plist`
- Both contain necessary authentication credentials

---

## Verify Setup

### Check Authentication is Enabled
1. Go to Authentication
2. Sign-in method tab
3. Should show "Email/Password" with checkmark ✓

### Check Firestore is Ready
1. Go to Firestore Database
2. Should show empty collection structure
3. Should show location (e.g., us-central1)

### Check Storage is Ready
1. Go to Storage
2. Should show bucket name
3. Should show location

### Check Config Files Downloaded
1. Android: `android/app/google-services.json` exists ✓
2. iOS: `GoogleService-Info.plist` in Xcode ✓

---

## Firebase Console Navigation

**Quick Links:**
- Dashboard: `https://console.firebase.google.com/`
- Project Selection: Top of console
- Authentication: Left menu → Build → Authentication
- Firestore: Left menu → Build → Firestore Database
- Storage: Left menu → Build → Storage
- Rules Editor: Select Database/Storage → Rules tab
- Settings: Gear icon → Project Settings

---

## Test Data Entry (Optional)

To manually test data in Firestore:

**Add Test Parent:**
1. Go to Firestore
2. Click "Start collection" → name it "parents"
3. Click "Auto ID"
4. Add fields:
   - `email`: "test@example.com"
   - `parentName`: "Test Parent"
   - `occupation`: "Test"
   - `contactNumber`: "1234567890"
   - `createdAt`: current timestamp
5. Save

**Add Test Balak:**
1. Click "Start subcollection" → name it "balaks"
2. Click "Auto ID"
3. Add fields:
   - `fullName`: "Test Child"
   - `standard`: "5th"
   - `birthDate`: "15/06/2015"
   - `age`: 9
   - `satsangStatus`: "satsangi"
   - `createdAt`: current timestamp
4. Save

---

## Troubleshooting Checklist

- [ ] Project created in Firebase Console
- [ ] Authentication enabled (Email/Password)
- [ ] Firestore database created
- [ ] Cloud Storage created
- [ ] google-services.json downloaded and placed in android/app/
- [ ] GoogleService-Info.plist downloaded and added to Xcode
- [ ] Firestore security rules published
- [ ] Storage security rules published
- [ ] Android build files updated with Google Services
- [ ] iOS build configured (if using iOS)
- [ ] Test signup works and creates data in Firestore
- [ ] Test login works with created credentials
- [ ] Photos upload to Cloud Storage

---

## Next Steps After Setup

1. ✅ Complete Firebase Console setup (this guide)
2. ✅ Add configuration files to app
3. ✅ Run `npm install` to install packages
4. ✅ Build and test the app
5. Create profile viewing screens
6. Create balak management screens
7. Add progress tracking
8. Set up push notifications
9. Configure analytics
10. Prepare for production

---

**Once all checkboxes are complete, you're ready to build and run the app! 🚀**

For detailed setup instructions, see [FIREBASE_SETUP.md](./FIREBASE_SETUP.md)
For API documentation, see [API_REFERENCE.md](./API_REFERENCE.md)
For implementation guide, see [IMPLEMENTATION_GUIDE.md](./IMPLEMENTATION_GUIDE.md)
