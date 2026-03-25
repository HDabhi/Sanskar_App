import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

import { COLORS } from '../theme/colors';
import { SanskarScreen } from './SanskarScreen';
import { ShikhanScreen } from './ShikhanScreen';
import { SwasthyaScreen } from './SwasthyaScreen';
import { VolunteerParentReportsTabScreen } from './VolunteerParentReportsTabScreen';

type VolunteerParentTabsParamList = {
  VolunteerSanskar: {
    parentId: string;
    parentName?: string;
    showBackButton?: boolean;
  };
  VolunteerShikshan: {
    parentId: string;
    parentName?: string;
    showBackButton?: boolean;
  };
  VolunteerSwasthya: {
    parentId: string;
    parentName?: string;
    showBackButton?: boolean;
  };
  VolunteerReports: {
    parentId: string;
    parentName?: string;
    showBackButton?: boolean;
  };
};

const Tab = createBottomTabNavigator<VolunteerParentTabsParamList>();

export const VolunteerParentTabsScreen: React.FC<any> = ({ route }) => {
  const parentId: string | undefined = route?.params?.parentId;
  const parentName: string | undefined = route?.params?.parentName;
  const showBackButton: boolean = !!route?.params?.showBackButton;
  const hideCategoryTabBar: boolean = !!route?.params?.hideCategoryTabBar;
  const defaultCategoryTab: string | undefined = route?.params?.defaultCategoryTab;

  // Note: parentId is required for correct data scoping. If missing, screens will handle fallback UI.
  const commonParams = { parentId: parentId || '', parentName, showBackButton };

  return (
    <Tab.Navigator
      initialRouteName={
        defaultCategoryTab && ['VolunteerSanskar', 'VolunteerShikshan', 'VolunteerSwasthya', 'VolunteerReports'].includes(
          defaultCategoryTab,
        )
          ? (defaultCategoryTab as any)
          : 'VolunteerSanskar'
      }
      screenOptions={({ route: tabRoute }) => ({
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.tabInactive,
        tabBarStyle: {
          backgroundColor: COLORS.tabBackground,
          borderTopColor: COLORS.border,
          borderTopWidth: hideCategoryTabBar ? 0 : 1,
          height: hideCategoryTabBar ? 0 : 56,
          paddingBottom: hideCategoryTabBar ? 0 : 4,
          paddingTop: hideCategoryTabBar ? 0 : 4,
          overflow: 'hidden',
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
        tabBarIcon: ({ focused: _focused, color, size }) => {
          const iconName =
            tabRoute.name === 'VolunteerSanskar'
              ? 'self-improvement'
              : tabRoute.name === 'VolunteerShikshan'
              ? 'school'
              : tabRoute.name === 'VolunteerSwasthya'
              ? 'favorite'
              : 'bar-chart';

          return <MaterialIcons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="VolunteerSanskar"
        component={SanskarScreen as any}
        initialParams={commonParams}
        options={{ tabBarLabel: 'Sanskar' }}
      />
      <Tab.Screen
        name="VolunteerShikshan"
        component={ShikhanScreen as any}
        initialParams={commonParams}
        options={{ tabBarLabel: 'Shikshan' }}
      />
      <Tab.Screen
        name="VolunteerSwasthya"
        component={SwasthyaScreen as any}
        initialParams={commonParams}
        options={{ tabBarLabel: 'Swasthya' }}
      />
      <Tab.Screen
        name="VolunteerReports"
        component={VolunteerParentReportsTabScreen as any}
        initialParams={commonParams}
        options={{ tabBarLabel: 'Reports' }}
      />
    </Tab.Navigator>
  );
};

