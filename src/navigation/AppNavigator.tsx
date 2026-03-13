import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, ActivityIndicator } from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

import { LoginScreen } from '../screens/LoginScreen';
import { SignupScreen } from '../screens/SignupScreen';
import { DashboardScreen } from '../screens/DashboardScreen';
import { SanskarScreen } from '../screens/SanskarScreen';
import { ShikhanScreen } from '../screens/ShikhanScreen';
import { SwasthyaScreen } from '../screens/SwasthyaScreen';
import { ReportsScreen } from '../screens/ReportsScreen';
import { useAuth } from '../context/AuthContext';
import { AdminParentListScreen } from '../screens/AdminParentListScreen';
import { AdminParentReportsScreen } from '../screens/AdminParentReportsScreen';
import { COLORS } from '../theme/colors';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

/**
 * Bottom Tab Navigator
 * Shows Dashboard and Matru Devo Bhav screens
 */
const MainNavigator = () => {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.tabInactive,
        tabBarStyle: {
          backgroundColor: COLORS.tabBackground,
          borderTopColor: COLORS.border,
          borderTopWidth: 1,
          height: 56,
          paddingBottom: 4,
          paddingTop: 4,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
        tabBarIcon: ({ _focused, color, size }) => {
          let iconName: string;

          if (route.name === 'Dashboard') {
            iconName = 'home';
          } else if (route.name === 'Sanskar') {
            iconName = 'self-improvement';
          } else if (route.name === 'Shikshan') {
            iconName = 'school';
          } else if (route.name === 'Swasthya') {
            iconName = 'favorite';
          } else if (route.name === 'Reports') {
            iconName = 'bar-chart';
          } else {
            iconName = 'circle';
          }

          return (
            <MaterialIcons name={iconName} size={size} color={color} />
          );
        },
      })}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{
          tabBarLabel: 'Dashboard',
        }}
      />
      <Tab.Screen
        name="Sanskar"
        component={SanskarScreen}
        options={{
          tabBarLabel: 'Sanskar',
        }}
      />
      <Tab.Screen
        name="Shikshan"
        component={ShikhanScreen}
        options={{
          tabBarLabel: 'Shikshan',
        }}
      />
      <Tab.Screen
        name="Swasthya"
        component={SwasthyaScreen}
        options={{
          tabBarLabel: 'Swasthya',
        }}
      />
      <Tab.Screen
        name="Reports"
        component={ReportsScreen}
        options={{
          tabBarLabel: 'Reports',
        }}
      />
    </Tab.Navigator>
  );
};

/**
 * Root App Navigator
 * Handles authentication state and navigation
 */
const NavigatorContainer = () => {
  const { isAuthenticated, isLoading, isAdmin } = useAuth();

  // Show loading screen while checking authentication
  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.white }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      {isAuthenticated ? (
        isAdmin ? (
          <>
            <Stack.Screen
              name="AdminParentList"
              component={AdminParentListScreen}
              options={{
                headerShown: false,
                animationEnabled: false,
              }}
            />
            <Stack.Screen
              name="AdminParentReports"
              component={AdminParentReportsScreen}
              options={{
                headerShown: false,
                animationEnabled: true,
              }}
            />
          </>
        ) : (
          // Authenticated parent user, show Main Navigator with tab screens
          <Stack.Screen
            name="Main"
            component={MainNavigator}
            options={{
              animationEnabled: false,
            }}
          />
        )
      ) : (
        // User is not authenticated, show Login/Signup screens
        <>
          <Stack.Screen
            name="Login"
            component={LoginScreen}
            options={{
              animationEnabled: false,
            }}
          />
          <Stack.Screen
            name="Signup"
            component={SignupScreen}
            options={{
              animationEnabled: false,
            }}
          />
        </>
      )}
    </Stack.Navigator>
  );
};

/**
 * Root App Navigator
 * Entry point with NavigationContainer
 */
export const AppNavigator = () => {
  return (
    <NavigationContainer>
      <NavigatorContainer />
    </NavigationContainer>
  );
};
