import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { COLORS } from '../theme/colors';
import { VolunteerParentListScreen } from './VolunteerParentListScreen';
import { VolunteerDashboardLandingScreen } from './VolunteerDashboardLandingScreen';

type VolunteerMainTabsParamList = {
  VolunteerDashboard: {};
  VolunteerParentList: { parentId?: string; parentName?: string };
};

const Tab = createBottomTabNavigator<VolunteerMainTabsParamList>();

export const VolunteerMainTabsScreen: React.FC = () => {
  return (
    <Tab.Navigator
      initialRouteName="VolunteerDashboard"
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
        tabBarIcon: ({ color, size }) => {
          const iconName =
            route.name === 'VolunteerDashboard'
              ? 'home'
              : route.name === 'VolunteerParentList'
                ? 'people-alt'
                : 'circle';
          return <MaterialIcons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="VolunteerDashboard"
        component={VolunteerDashboardLandingScreen}
        options={{ tabBarLabel: 'Dashboard' }}
      />
      <Tab.Screen
        name="VolunteerParentList"
        component={VolunteerParentListScreen as any}
        options={{ tabBarLabel: 'Parent List' }}
      />
    </Tab.Navigator>
  );
};

// Intentionally no additional wrapper styles:
// the tab screens themselves handle their own SafeArea/header layout.

