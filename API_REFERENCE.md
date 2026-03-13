# API Reference - Sanskar App

## Authentication Service (`src/services/authService.ts`)

### `authService.signupParent()`
Creates a new parent account and stores parent information in Firestore.

```typescript
async signupParent(
  email: string,
  password: string,
  parentData: {
    parentName: string;
    occupation: string;
    contactNumber: string;
  }
): Promise<{ userId: string; credential: UserCredential }>
```

**Parameters:**
- `email` - Parent's email address (must be unique)
- `password` - Password (minimum 6 characters)
- `parentData` - Object containing:
  - `parentName` - Full name of responsible parent
  - `occupation` - Parent's occupation
  - `contactNumber` - Contact number (10 digits)

**Returns:** Object with `userId` and Firebase credential

**Errors:**
- `auth/email-already-in-use` - Email already registered
- `auth/invalid-email` - Invalid email format
- `auth/weak-password` - Password too weak

**Example:**
```typescript
try {
  const { userId } = await authService.signupParent(
    'parent@example.com',
    'password123',
    {
      parentName: 'John Doe',
      occupation: 'Engineer',
      contactNumber: '9876543210',
    }
  );
  console.log('User created:', userId);
} catch (error) {
  console.error('Signup failed:', error.message);
}
```

---

### `authService.loginWithEmailPassword()`
Authenticates a parent with email and password.

```typescript
async loginWithEmailPassword(
  email: string,
  password: string
): Promise<UserCredential>
```

**Parameters:**
- `email` - Parent's email address
- `password` - Parent's password

**Returns:** Firebase UserCredential object

**Errors:**
- `auth/user-not-found` - Email not registered
- `auth/wrong-password` - Incorrect password
- `auth/too-many-requests` - Too many login attempts

**Example:**
```typescript
try {
  await authService.loginWithEmailPassword(
    'parent@example.com',
    'password123'
  );
  // User is now logged in
} catch (error) {
  console.error('Login failed:', error.message);
}
```

---

### `authService.getCurrentUser()`
Returns the currently logged-in user.

```typescript
getCurrentUser(): User | null
```

**Returns:** Firebase User object or null if not authenticated

**Example:**
```typescript
const user = authService.getCurrentUser();
if (user) {
  console.log('Logged in as:', user.email);
}
```

---

### `authService.logout()`
Logs out the current user.

```typescript
async logout(): Promise<void>
```

**Example:**
```typescript
await authService.logout();
// User is now logged out
```

---

### `authService.sendPasswordResetEmail()`
Sends password reset email to the provided address.

```typescript
async sendPasswordResetEmail(email: string): Promise<void>
```

**Parameters:**
- `email` - Email address to send reset link to

**Example:**
```typescript
try {
  await authService.sendPasswordResetEmail('parent@example.com');
  console.log('Reset email sent');
} catch (error) {
  console.error('Failed to send reset email:', error.message);
}
```

---

### `authService.updateEmail()`
Updates the current user's email address.

```typescript
async updateEmail(newEmail: string): Promise<void>
```

**Parameters:**
- `newEmail` - New email address

**Example:**
```typescript
try {
  await authService.updateEmail('newemail@example.com');
  console.log('Email updated');
} catch (error) {
  console.error('Failed to update email:', error.message);
}
```

---

### `authService.updatePassword()`
Updates the current user's password.

```typescript
async updatePassword(newPassword: string): Promise<void>
```

**Parameters:**
- `newPassword` - New password (minimum 6 characters)

**Example:**
```typescript
try {
  await authService.updatePassword('newpassword123');
  console.log('Password updated');
} catch (error) {
  console.error('Failed to update password:', error.message);
}
```

---

## Storage Service (`src/services/storageService.ts`)

### `storageService.getParentProfile()`
Retrieves parent profile information from Firestore.

```typescript
async getParentProfile(parentId: string): Promise<ParentData | null>
```

**Parameters:**
- `parentId` - Parent's user ID (UID)

**Returns:** ParentData object or null if not found

**Example:**
```typescript
const parentData = await storageService.getParentProfile(userId);
if (parentData) {
  console.log('Parent:', parentData.parentName);
}
```

---

### `storageService.updateParentProfile()`
Updates parent profile information.

```typescript
async updateParentProfile(
  parentId: string,
  data: Partial<ParentData>
): Promise<void>
```

**Parameters:**
- `parentId` - Parent's user ID
- `data` - Object with fields to update:
  - `parentName` - Parent's name
  - `occupation` - Parent's occupation
  - `contactNumber` - Contact number

**Example:**
```typescript
await storageService.updateParentProfile(userId, {
  occupation: 'Doctor',
  contactNumber: '9876543210',
});
```

---

### `storageService.addBalakProfile()`
Creates a new balak (child) profile under a parent.

```typescript
async addBalakProfile(
  parentId: string,
  balakData: {
    fullName: string;
    standard: string;
    birthDate: string;
    age: number;
    satsangStatus: 'satsangi' | 'gunbhavi';
    photoUrl?: string;
  }
): Promise<BalakData & { id: string }>
```

**Parameters:**
- `parentId` - Parent's user ID
- `balakData` - Balak information:
  - `fullName` - Child's full name
  - `standard` - Grade/Standard
  - `birthDate` - Birth date (DD/MM/YYYY format)
  - `age` - Age in years
  - `satsangStatus` - 'satsangi' or 'gunbhavi'
  - `photoUrl` - (Optional) URL to child's photo

**Returns:** Balak data with generated ID

**Example:**
```typescript
const balak = await storageService.addBalakProfile(userId, {
  fullName: 'Raj Doe',
  standard: '5th',
  birthDate: '15/06/2015',
  age: 9,
  satsangStatus: 'satsangi',
});
console.log('Balak ID:', balak.id);
```

---

### `storageService.getBalaksForParent()`
Retrieves all balaks (children) for a parent.

```typescript
async getBalaksForParent(
  parentId: string
): Promise<(BalakData & { id: string })[]>
```

**Parameters:**
- `parentId` - Parent's user ID

**Returns:** Array of balak objects with IDs

**Example:**
```typescript
const balaks = await storageService.getBalaksForParent(userId);
console.log(`Parent has ${balaks.length} children`);
balaks.forEach(balak => {
  console.log(`${balak.fullName} - ${balak.standard}`);
});
```

---

### `storageService.getBalakProfile()`
Retrieves a specific balak's profile.

```typescript
async getBalakProfile(
  parentId: string,
  balakId: string
): Promise<(BalakData & { id: string }) | null>
```

**Parameters:**
- `parentId` - Parent's user ID
- `balakId` - Balak's ID

**Returns:** Balak data or null if not found

**Example:**
```typescript
const balak = await storageService.getBalakProfile(userId, balakId);
if (balak) {
  console.log('Name:', balak.fullName);
  console.log('Age:', balak.age);
}
```

---

### `storageService.updateBalakProfile()`
Updates balak profile information.

```typescript
async updateBalakProfile(
  parentId: string,
  balakId: string,
  data: Partial<BalakData>
): Promise<void>
```

**Parameters:**
- `parentId` - Parent's user ID
- `balakId` - Balak's ID
- `data` - Fields to update

**Example:**
```typescript
await storageService.updateBalakProfile(userId, balakId, {
  standard: '6th',
  age: 10,
});
```

---

### `storageService.deleteBalakProfile()`
Deletes a balak's profile.

```typescript
async deleteBalakProfile(
  parentId: string,
  balakId: string
): Promise<void>
```

**Parameters:**
- `parentId` - Parent's user ID
- `balakId` - Balak's ID

**Example:**
```typescript
await storageService.deleteBalakProfile(userId, balakId);
```

---

### `storageService.uploadBalakPhoto()`
Uploads a balak's photo to Cloud Storage.

```typescript
async uploadBalakPhoto(
  parentId: string,
  balakId: string,
  photoUri: string
): Promise<string>
```

**Parameters:**
- `parentId` - Parent's user ID
- `balakId` - Balak's ID
- `photoUri` - Local file URI of the photo

**Returns:** Download URL of the uploaded photo

**Example:**
```typescript
const photoUrl = await storageService.uploadBalakPhoto(
  userId,
  balakId,
  'file:///path/to/photo.jpg'
);
console.log('Photo uploaded:', photoUrl);
```

---

### `storageService.deleteBalakPhoto()`
Deletes a balak's photo from Cloud Storage.

```typescript
async deleteBalakPhoto(
  parentId: string,
  balakId: string,
  photoUrl: string
): Promise<void>
```

**Parameters:**
- `parentId` - Parent's user ID
- `balakId` - Balak's ID
- `photoUrl` - Download URL of the photo

**Example:**
```typescript
await storageService.deleteBalakPhoto(userId, balakId, photoUrl);
```

---

### `storageService.searchBalaks()`
Searches balaks by name.

```typescript
async searchBalaks(
  parentId: string,
  searchTerm: string
): Promise<(BalakData & { id: string })[]>
```

**Parameters:**
- `parentId` - Parent's user ID
- `searchTerm` - Name to search for (case-insensitive)

**Returns:** Array of matching balak objects

**Example:**
```typescript
const results = await storageService.searchBalaks(userId, 'Raj');
console.log(`Found ${results.length} balaks named 'Raj'`);
```

---

### `storageService.getBalaksByStatus()`
Retrieves balaks filtered by satsang status.

```typescript
async getBalaksByStatus(
  parentId: string,
  status: 'satsangi' | 'gunbhavi'
): Promise<(BalakData & { id: string })[]>
```

**Parameters:**
- `parentId` - Parent's user ID
- `status` - Filter by 'satsangi' or 'gunbhavi'

**Returns:** Array of matching balak objects

**Example:**
```typescript
const satsangis = await storageService.getBalaksByStatus(userId, 'satsangi');
console.log(`${satsangis.length} satsangi balaks`);
```

---

## Auth Context Hook (`src/context/AuthContext.tsx`)

### `useAuth()`
React hook to access authentication context.

```typescript
const {
  currentUser,      // Firebase User object
  parentData,       // ParentData from Firestore
  isLoading,        // Boolean - true while loading
  isAuthenticated,  // Boolean - true if user is logged in
  refreshParentData // Function to refresh parent data
} = useAuth();
```

**Example:**
```typescript
import { useAuth } from '../context/AuthContext';

function MyComponent() {
  const { currentUser, parentData, isLoading } = useAuth();

  if (isLoading) {
    return <Text>Loading...</Text>;
  }

  if (!currentUser) {
    return <Text>Not logged in</Text>;
  }

  return (
    <Text>Welcome, {parentData?.parentName}!</Text>
  );
}
```

---

## Data Types

### ParentData
```typescript
interface ParentData {
  email: string;
  parentName: string;
  occupation: string;
  contactNumber: string;
  createdAt: number;
  uid: string;
}
```

### BalakData
```typescript
interface BalakData {
  parentId: string;
  fullName: string;
  standard: string;
  birthDate: string;
  age: number;
  satsangStatus: 'satsangi' | 'gunbhavi';
  photoUrl?: string;
  createdAt: number;
}
```

---

## Error Handling

All service methods throw errors with descriptive messages. Common patterns:

```typescript
try {
  // Perform operation
} catch (error: any) {
  // error.message contains user-friendly error description
  Alert.alert('Error', error.message);
}
```

---

## Best Practices

1. **Always check auth state** before accessing user data
2. **Use try-catch** around all async operations
3. **Validate input** before making API calls
4. **Handle loading states** in UI
5. **Refresh data** after updates
6. **Cache frequently accessed data** to reduce Firestore reads

---

For more information, see [FIREBASE_SETUP.md](./FIREBASE_SETUP.md)
