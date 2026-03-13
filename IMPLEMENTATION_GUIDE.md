# Firebase Implementation Guide

## Quick Start

### 1. Install Dependencies
```bash
cd /Users/hardikdabhi/Project/DemoApp/Sanskar
npm install
```

### 2. Set Up Firebase Project
Follow the steps in [FIREBASE_SETUP.md](./FIREBASE_SETUP.md):
- Create Firebase project
- Enable Authentication (Email/Password)
- Enable Firestore Database
- Enable Cloud Storage
- Download configuration files
- Update Android and iOS build files

### 3. Update App.tsx to Use AuthProvider

```typescript
import React from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppNavigator } from './src/navigation/AppNavigator';
import { AuthProvider } from './src/context/AuthContext';
import { COLORS } from './src/theme/colors';

function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar
          barStyle="dark-content"
          backgroundColor={COLORS.white}
          translucent={false}
        />
        <AppNavigator />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

export default App;
```

### 4. Build and Run

**Android:**
```bash
npx react-native run-android
```

**iOS:**
```bash
npx react-native run-ios
```

## Project Structure

```
src/
├── config/
│   └── firebase.ts                 # Firebase initialization
├── services/
│   ├── authService.ts              # Authentication logic
│   └── storageService.ts           # Firestore & Storage logic
├── context/
│   └── AuthContext.tsx             # Global auth context
├── screens/
│   ├── LoginScreen.tsx             # Login page
│   ├── SignupScreen.tsx            # Signup page
│   ├── DashboardScreen.tsx         # Main dashboard
│   └── MatruDevoBhavScreen.tsx     # Values screen
└── navigation/
    └── AppNavigator.tsx            # Navigation setup
```

## Feature Overview

### Authentication Features
- ✅ Email/Password Signup
- ✅ Email/Password Login
- ✅ Automatic login persistence
- ✅ Logout functionality
- ✅ Password reset support
- ✅ Update email/password

### Parent Profile
- Email
- Full name
- Occupation
- Contact number
- Firestore storage

### Balak (Child) Profile
- Full name
- Standard/Grade
- Birth date
- Age
- Satsang status (satsangi/gunbhavi)
- Photo upload and storage
- Firestore storage

### Data Management
- Create balak profiles
- Edit balak profiles
- Delete balak profiles
- Search balaks by name
- Filter balaks by satsang status
- Upload and store photos in Cloud Storage

## Usage Examples

### Signup
```typescript
import { authService } from '../services/authService';
import { storageService } from '../services/storageService';

// 1. Create parent account
const { userId } = await authService.signupParent(
  'parent@example.com',
  'password123',
  {
    parentName: 'John Doe',
    occupation: 'Engineer',
    contactNumber: '9876543210',
  }
);

// 2. Add balak profile
const balak = await storageService.addBalakProfile(userId, {
  fullName: 'Raj Doe',
  standard: '5th',
  birthDate: '15/06/2015',
  age: 9,
  satsangStatus: 'satsangi',
});

// 3. Upload photo
const photoUrl = await storageService.uploadBalakPhoto(
  userId,
  balak.id,
  photoUri
);

// 4. Update balak with photo
await storageService.updateBalakProfile(userId, balak.id, {
  photoUrl,
});
```

### Login
```typescript
import { authService } from '../services/authService';

await authService.loginWithEmailPassword(
  'parent@example.com',
  'password123'
);
// User is automatically logged in via onAuthStateChanged
```

### Access User Data
```typescript
import { useAuth } from '../context/AuthContext';

function MyComponent() {
  const { currentUser, parentData, isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Text>Please login first</Text>;
  }

  return (
    <Text>Welcome, {parentData?.parentName}!</Text>
  );
}
```

### Get Balaks
```typescript
import { storageService } from '../services/storageService';

const balaks = await storageService.getBalaksForParent(userId);
```

## Database Schema

### Firestore Collections

**Parents Collection:**
```
parents/
└── {uid}/
    ├── email: "parent@example.com"
    ├── parentName: "John Doe"
    ├── occupation: "Engineer"
    ├── contactNumber: "9876543210"
    └── createdAt: 1234567890
```

**Balaks Subcollection:**
```
parents/{uid}/balaks/
└── {balakId}/
    ├── fullName: "Raj Doe"
    ├── standard: "5th"
    ├── birthDate: "15/06/2015"
    ├── age: 9
    ├── satsangStatus: "satsangi"
    ├── photoUrl: "https://..."
    └── createdAt: 1234567890
```

### Cloud Storage Structure

```
gs://project-name/
└── parents/
    └── {uid}/
        └── balaks/
            └── {balakId}/
                └── balak_photo_123456.jpg
```

## Security Considerations

### Firestore Rules
- Users can only access their own data
- Parent can only modify their own balaks
- All unauthorized access is denied

### Cloud Storage Rules
- Users can only access their own photos
- No public access to personal photos
- All uploads must be authenticated

### Password Security
- Minimum 6 characters required
- Passwords are securely stored with Firebase
- Password reset available via email

## Testing

### Test Signup
1. Go to Signup screen
2. Fill in parent information
3. Fill in balak information
4. Select a photo
5. Click "Create Account"
6. Should navigate to login on success

### Test Login
1. Go to Login screen
2. Enter email and password from signup
3. Click "Login"
4. Should navigate to Main app

### Test Persistence
1. Login to app
2. Close and reopen app
3. Should automatically be logged in

### Test Balak Management
1. After login, access dashboard
2. Should be able to view, add, edit, delete balaks
3. Photos should upload and display correctly

## Troubleshooting

### Firebase Not Initializing
- Check google-services.json (Android) placement
- Check GoogleService-Info.plist (iOS) is added to Xcode
- Rebuild the app

### Authentication Errors
- Check email format
- Check password length (min 6)
- Verify Firestore rules allow signup
- Check network connectivity

### Photo Upload Issues
- Verify Cloud Storage rules allow uploads
- Check file size and format
- Ensure user is authenticated
- Check network connectivity

### Firestore Query Issues
- Verify Firestore rules allow reads
- Check if composite indexes are created
- Verify collection paths are correct
- Check field names match exactly

## Next Steps

After basic setup is complete:

1. **Profile Screen** - Display parent and balak profiles
2. **Balak Management** - Edit/delete balak profiles
3. **Progress Tracking** - Track values and progress
4. **Push Notifications** - Send updates to parents
5. **Analytics** - Track user engagement
6. **Backup & Export** - Allow data export

## Documentation

- [FIREBASE_SETUP.md](./FIREBASE_SETUP.md) - Complete Firebase setup guide
- [API_REFERENCE.md](./API_REFERENCE.md) - Detailed API documentation
- [Firebase Docs](https://firebase.google.com/docs) - Official Firebase documentation

## Support

For issues or questions:
1. Check the troubleshooting section
2. Review Firebase error codes in authService.ts
3. Check Firestore/Storage rules in Firebase Console
4. Visit Firebase documentation

---

**Happy coding! 🚀**
