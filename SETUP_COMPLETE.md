# 🕉️ Sanskar - Values Tracking App

A React Native application for tracking and assessing values, cultural practices, and personal growth in children based on the "Matru Devo Bhav" (Mother is God) philosophy.

## 📱 Project Overview

Sanskar is a mobile application built with **React Native (0.84.0)** and **TypeScript** that helps parents and educators track children's progress across 7 key areas of personal development:

1. **🙏 Respect for Parents (Matru Devo Bhav)** - 6 questions
2. **👥 Good Company & Good Behavior** - 6 questions  
3. **💪 Self-Sufficiency & Responsibility** - 5 questions
4. **🤝 Humanity, Gratitude & Introspection** - 5 questions
5. **🏠 Helping at Home (Seva)** - 5 questions
6. **📱 Disciplined Mobile Usage** - 4 questions
7. **🚫 Avoid Unnecessary Demands** - 4 questions

**Total: 35 questions** | **Max Score: 350 points**

## 🎨 Design Language

- **Primary Color**: Deep Saffron `#E8650A`
- **Secondary Color**: Warm Cream/Ivory `#FDF6EC`
- **Accent Color**: Deep Maroon `#8B1A1A`
- **Typography**: 
  - Headings: Poppins (bold, geometric)
  - Body: Lato (clean, readable)
- **Style**: Modern with warm, spiritual Indian aesthetic

## 📁 Project Structure

```
/Sanskar
├── android/                    # Auto-generated native Android project
├── ios/                        # Auto-generated native iOS project
├── src/
│   ├── screens/
│   │   ├── LoginScreen.tsx     # Authentication & login UI
│   │   ├── DashboardScreen.tsx # Home screen with profile & daily quote
│   │   └── MatruDevoBhavScreen.tsx # KPI assessment form
│   ├── navigation/
│   │   └── AppNavigator.tsx    # Navigation structure (Login + Bottom Tabs)
│   ├── components/
│   │   ├── ProfileCard.tsx     # Profile display component
│   │   └── KPICategoryCard.tsx # Expandable KPI category cards
│   ├── theme/
│   │   ├── colors.ts           # Color constants
│   │   └── typography.ts       # Typography styles
│   └── utils/
│       └── storage.ts          # AsyncStorage helpers
├── App.tsx                     # Root application component
├── index.js                    # Entry point
├── package.json
├── metro.config.js
├── babel.config.js
└── tsconfig.json
```

## 🚀 Getting Started

### Prerequisites

- **Node.js** 18+ and npm
- **Android Studio** with Android emulator OR **Xcode** with iOS simulator
- **CocoaPods** (for iOS)

### Installation

1. **Navigate to project:**
   ```bash
   cd /Users/hardikdabhi/Project/DemoApp/Sanskar
   ```

2. **Dependencies are already installed** (see package.json):
   ```
   - @react-navigation/native, @react-navigation/bottom-tabs, @react-navigation/native-stack
   - react-native-screens, react-native-safe-area-context
   - react-native-vector-icons
   - @react-native-async-storage/async-storage
   - react-native-linear-gradient
   ```

3. **iOS Setup** (already completed):
   ```bash
   cd ios && pod install && cd ..
   ```

4. **Android Vector Icons** (already configured in `android/app/build.gradle`):
   ```gradle
   apply from: "../../node_modules/react-native-vector-icons/fonts.gradle"
   ```

## ▶️ Running the App

### Android
```bash
npx react-native run-android
```
Requires Android emulator running (via Android Studio) or a connected Android device.

### iOS
```bash
npx react-native run-ios
```
Or open in Xcode:
```bash
xed -b ios
```

## 📊 App Features

### Login Screen
- Gradient background (saffron to cream)
- Logo: "🕉️ Sanskar"
- Tagline: "Good Values. Good Life."
- Username & password inputs
- Secure password toggle
- Fade-in + slide-up animation
- Demo mode (any credentials work)

### Dashboard Screen
- Greeting: "Namaste 🙏"
- Profile card with:
  - Initials-based avatar circle
  - Name and age
  - Decorative banner
  - Blessing text
- Daily inspirational quote (rotates from 8 quotes)
- Quick access info card

### Matru Devo Bhav Screen (Assessment)
- **Collapsible category cards** for each KPI
- **Per-question interface:**
  - Question text
  - 3-button toggle: `Never (0pts)` | `Sometimes (5pts)` | `Always (10pts)`
  - Category score tracking
  - Progress counter: "X / Y answered"
  
- **Bottom features:**
  - Overall score bar (visual progress)
  - Total score display: "Current / Max (Percentage)"
  - "Save Report" button with animation
  - Saves to AsyncStorage by month (YYYY-MM)

### Navigation Structure
- **Root Navigator:** Login → Main
- **Main (Bottom Tab Navigator):**
  - Dashboard (home icon)
  - Matru Devo Bhav (self-improvement icon)
- Smooth transitions between screens

## 💾 Data Persistence

All assessments are saved locally using **AsyncStorage**:
- **Monthly Reports**: Stored by month key (YYYY-MM)
- **User Profile**: Optional profile data
- Format: JSON with category scores and timestamp

### Storage Helper Functions
```typescript
// Save monthly report
saveMonthlyReport(monthKey: string, reportData: MonthlyReport)

// Get monthly report
getMonthlyReport(monthKey: string)

// Get all reports
getAllReports()

// Get current month key
getCurrentMonthKey() // Returns "2026-02"
```

## 🎯 Scoring System

| Rating | Points |
|--------|--------|
| Never | 0 |
| Sometimes | 5 |
| Always | 10 |

**Maximum Score:** 35 questions × 10 points = **350 points**

## 🔧 Technologies Used

- **React Native 0.84.0** - Cross-platform mobile framework
- **TypeScript** - Type-safe development
- **React Navigation 6.x** - Navigation library
- **React Native Vector Icons** - Material Design icons
- **AsyncStorage** - Local data persistence
- **Linear Gradient** - Gradient backgrounds
- **React Native Animated API** - Built-in animations

## 📝 Development Notes

### Font Setup
- Custom fonts (Poppins, Lato) referenced in styles
- Android: fonts in `android/app/src/main/assets/fonts/`
- iOS: fonts added to Info.plist via Xcode or fonts.gradle equivalent

### Safe Area
- `SafeAreaView` used on all screens for notch/status bar handling
- Works automatically for both iOS and Android

### Animations
- Uses React Native's built-in `Animated` API
- No external animation libraries needed
- Login screen: Fade-in + slide-up on mount
- Save button: Pulse animation on press

### Type Safety
- Full TypeScript implementation
- Custom interfaces for data structures
- PropTypes validation where needed

## 🏗️ Build & Run

### Development
```bash
# Start Metro bundler
npx react-native start

# In another terminal, run Android
npx react-native run-android

# Or run iOS
npx react-native run-ios
```

### Linting
```bash
npm run lint
```

### Type Checking
```bash
npx tsc --noEmit
```

## 📱 Supported Platforms

- **Android**: 6.0+ (API 23+)
- **iOS**: 11.0+

## 🔐 Demo Mode

The app runs in **demo mode** - no real authentication:
- Login accepts any username and password
- Data is stored locally, not on a server
- Perfect for prototype testing and demonstration

## 📞 Contact & Support

For questions or issues related to the Sanskar app development, refer to:
- React Native docs: https://reactnative.dev
- React Navigation: https://reactnavigation.org
- AsyncStorage: https://react-native-async-storage.github.io/async-storage

## 📄 License

This project is part of the Sanskar Values Initiative.

---

**Built with ❤️ for nurturing good values in children**
