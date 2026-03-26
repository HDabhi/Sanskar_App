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
import { AdminParentTabsScreen } from '../screens/AdminParentTabsScreen';
import { AdminParentReportsScreen } from '../screens/AdminParentReportsScreen';
import { KpiAssignmentScreen } from '../screens/KpiAssignmentScreen';
import { KpiVolunteerSelectScreen } from '../screens/KpiVolunteerSelectScreen';
import { ParentsAssignVolunteerSelectScreen } from '../screens/ParentsAssignVolunteerSelectScreen';
import { ParentsAssignSelectParentsScreen } from '../screens/ParentsAssignSelectParentsScreen';
import { ParentsAssignAddMoreParentsScreen } from '../screens/ParentsAssignAddMoreParentsScreen';
import { VolunteerParentListScreen } from '../screens/VolunteerParentListScreen';
import { VolunteerParentReportsScreen } from '../screens/VolunteerParentReportsScreen';
import { VolunteerParentTabsScreen } from '../screens/VolunteerParentTabsScreen';
import { ProfileMissingScreen } from '../screens/ProfileMissingScreen';
import { VolunteerDashboardLandingScreen } from '../screens/VolunteerDashboardLandingScreen';
import { VolunteerMainTabsScreen } from '../screens/VolunteerMainTabsScreen';
import { AddNewVolunteerScreen } from '../screens/AddNewVolunteerScreen';
import { AdminAddParentScreen } from '../screens/AdminAddParentScreen';
import { VolunteerAddParentScreen } from '../screens/VolunteerAddParentScreen';
import { COLORS } from '../theme/colors';

const Stack = createNativeStackNavigator<any>();
const Tab = createBottomTabNavigator<any>();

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
        tabBarIcon: ({ focused: _focused, color, size }) => {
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
  const { isAuthenticated, isLoading, isAdmin, isVolunteer, parentData, error } = useAuth();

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
        // If authenticated but profile couldn't be loaded, don't fall back to parent UI
        !parentData && error ? (
          <Stack.Screen name="ProfileMissing" component={ProfileMissingScreen} options={{ animation: 'none' }} />
        ) : isAdmin ? (
          <>
            <Stack.Screen
              name="AdminParentTabs"
              component={AdminParentTabsScreen}
              options={{
                headerShown: false,
                animation: 'none',
              }}
            />
            <Stack.Screen
              name="KpiAssignment"
              component={KpiAssignmentScreen}
              options={{
                headerShown: false,
                animation: 'slide_from_right',
              }}
            />
            <Stack.Screen
              name="KpiVolunteerSelect"
              component={KpiVolunteerSelectScreen}
              options={{
                headerShown: false,
                animation: 'slide_from_right',
              }}
            />
            <Stack.Screen
              name="ParentsAssignVolunteerSelect"
              component={ParentsAssignVolunteerSelectScreen}
              options={{
                headerShown: false,
                animation: 'slide_from_right',
              }}
            />
            <Stack.Screen
              name="ParentsAssignSelectParents"
              component={ParentsAssignSelectParentsScreen}
              options={{
                headerShown: false,
                animation: 'slide_from_right',
              }}
            />
            <Stack.Screen
              name="ParentsAssignAddMoreParents"
              component={ParentsAssignAddMoreParentsScreen}
              options={{
                headerShown: false,
                animation: 'slide_from_right',
              }}
            />
            <Stack.Screen
              name="AdminParentReports"
              component={AdminParentReportsScreen}
              options={{
                headerShown: false,
                animation: 'slide_from_right',
              }}
            />
            <Stack.Screen
              name="AddNewVolunteer"
              component={AddNewVolunteerScreen}
              options={{
                headerShown: false,
                animation: 'slide_from_right',
              }}
            />
            <Stack.Screen
              name="AdminAddParent"
              component={AdminAddParentScreen}
              options={{
                headerShown: false,
                animation: 'slide_from_right',
              }}
            />
          </>
        ) : isVolunteer ? (
          <>
            <Stack.Screen
              name="VolunteerMainTabs"
              component={VolunteerMainTabsScreen}
              options={{
                headerShown: false,
                animation: 'none',
              }}
            />
            {/* Legacy routes (still kept in the stack for compatibility) */}
            <Stack.Screen
              name="VolunteerDashboardLanding"
              component={VolunteerDashboardLandingScreen}
              options={{
                headerShown: false,
                animation: 'none',
              }}
            />
            <Stack.Screen
              name="VolunteerParentList"
              component={VolunteerParentListScreen}
              options={{
                headerShown: false,
                animation: 'none',
              }}
            />
            <Stack.Screen
              name="VolunteerParentTabs"
              component={VolunteerParentTabsScreen}
              options={{
                headerShown: false,
                animation: 'slide_from_right',
              }}
            />
            <Stack.Screen
              name="VolunteerParentReports"
              component={VolunteerParentReportsScreen}
              options={{
                headerShown: false,
                animation: 'slide_from_right',
              }}
            />
            <Stack.Screen
              name="VolunteerAddParent"
              component={VolunteerAddParentScreen}
              options={{
                headerShown: false,
                animation: 'slide_from_right',
              }}
            />
          </>
        ) : (
          // Authenticated parent user, show Main Navigator with tab screens
          <Stack.Screen
            name="Main"
            component={MainNavigator}
            options={{
              animation: 'none',
            }}
          />
        )
      ) : (
        // User is not authenticated, show Login/Signup screens
        <>
          <Stack.Screen
            name="Login"
            component={LoginScreen as any}
            options={{
              animation: 'none',
            }}
          />
          <Stack.Screen
            name="Signup"
            component={SignupScreen as any}
            options={{
              animation: 'none',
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
