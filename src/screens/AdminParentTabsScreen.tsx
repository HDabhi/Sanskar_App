import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useAuth } from '../context/AuthContext';
import { AppHeader } from '../components/AppHeader';
import { AdminDrawer } from '../components/AdminDrawer';
import { COLORS } from '../theme/colors';
import { TYPOGRAPHY } from '../theme/typography';
import { AdminVolunteerListScreen } from './AdminVolunteerListScreen';
import { AdminParentListScreen } from './AdminParentListScreen';
import { firebaseDB } from '../config/firebase';

const Tab = createBottomTabNavigator<any>();

const AdminInfoTabScreen: React.FC = () => {
  const { parentData } = useAuth();
  const [drawerVisible, setDrawerVisible] = useState(false);

  const adminName = parentData?.parentName || 'Admin';
  const adminEmail = parentData?.email || '—';

  const [statsLoading, setStatsLoading] = useState(true);
  const [stats, setStats] = useState({
    parents: 0,
    volunteers: 0,
    mainCategories: 0,
    subCategories: 0,
    questions: 0,
  });

  const formatNumber = (n: number) => n.toLocaleString();

  const statsItems = useMemo(
    () => [
      { key: 'parents', icon: 'people-alt' as const, label: 'Total Parents', value: stats.parents },
      { key: 'volunteers', icon: 'volunteer-activism' as const, label: 'Total Volunteers', value: stats.volunteers },
      { key: 'mainCategories', icon: 'category' as const, label: 'Total Main Categories', value: stats.mainCategories },
      { key: 'subCategories', icon: 'list' as const, label: 'Total Sub Categories', value: stats.subCategories },
      { key: 'questions', icon: 'question-answer' as const, label: 'Total Questions', value: stats.questions },
    ],
    [stats],
  );

  useEffect(() => {
    let cancelled = false;
    const loadStats = async () => {
      try {
        setStatsLoading(true);
        const [parentsSnap, volunteersSnap, mainSnap, subSnap, questionsSnap] =
          await Promise.all([
            firebaseDB.collection('users').where('role', '==', 'parent').get(),
            firebaseDB.collection('users').where('role', '==', 'volunteer').get(),
            firebaseDB.collection('mainCategories').get(),
            firebaseDB.collection('subCategories').get(),
            firebaseDB.collection('questions').get(),
          ]);

        if (cancelled) return;
        setStats({
          parents: parentsSnap.size,
          volunteers: volunteersSnap.size,
          mainCategories: mainSnap.size,
          subCategories: subSnap.size,
          questions: questionsSnap.size,
        });
      } catch (e) {
        console.error('Admin dashboard stats load error:', e);
      } finally {
        if (!cancelled) setStatsLoading(false);
      }
    };

    loadStats();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader
        title="Admin"
        showLogout={true}
        showDrawerIcon={true}
        onPressDrawerIcon={() => setDrawerVisible(true)}
      />
      <AdminDrawer visible={drawerVisible} onClose={() => setDrawerVisible(false)} />

      <View style={styles.content}>
        <View style={styles.card}>
          <Text style={styles.cardValue}>{adminName}</Text>
          <Text style={styles.cardSubtitle}>{adminEmail}</Text>
        </View>

        <View style={styles.statsCard}>
          <Text style={styles.statsTitle}>Overview</Text>

          <View style={styles.statsGrid}>
            {statsItems.map((item) => (
              <View key={item.key} style={styles.statTile}>
                <View style={styles.statIconWrap}>
                  <MaterialIcons
                    name={item.icon}
                    size={18}
                    color={COLORS.primary}
                  />
                </View>
                <View style={styles.statTextWrap}>
                  <Text style={styles.statLabel}>{item.label}</Text>
                  <Text style={styles.statValue}>
                    {statsLoading ? '—' : formatNumber(item.value)}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
};

export const AdminParentTabsScreen: React.FC = () => {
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
        tabBarIcon: ({ color, size }) => {
          const iconName =
            route.name === 'AdminInfo'
              ? 'admin-panel-settings'
              : route.name === 'AdminVolunteers'
              ? 'people-alt'
              : 'group';
          return <MaterialIcons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="AdminInfo"
        component={AdminInfoTabScreen}
        options={{ tabBarLabel: 'Admin' }}
      />
      <Tab.Screen
        name="AdminVolunteers"
        component={AdminVolunteerListScreen as any}
        initialParams={{ showDrawer: true }}
        options={{ tabBarLabel: 'Volunteers' }}
      />
      <Tab.Screen
        name="AdminParents"
        component={AdminParentListScreen as any}
        initialParams={{ showDrawer: true }}
        options={{ tabBarLabel: 'Parents' }}
      />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 16,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  cardTitle: {
    ...TYPOGRAPHY.heading4,
    color: COLORS.textLight,
    marginBottom: 8,
  },
  cardValue: {
    ...TYPOGRAPHY.heading2,
    color: COLORS.text,
    marginBottom: 6,
  },
  cardSubtitle: {
    ...TYPOGRAPHY.bodyLarge,
    color: COLORS.textLight,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  metaText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textLight,
  },
  noteCard: {
    marginTop: 14,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 16,
  },
  noteTitle: {
    ...TYPOGRAPHY.heading4,
    color: COLORS.primary,
    marginBottom: 6,
  },
  noteText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textLight,
    lineHeight: 18,
  },
  statsCard: {
    marginTop: 14,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 16,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  statsTitle: {
    ...TYPOGRAPHY.heading4,
    color: COLORS.textLight,
    marginBottom: 12,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statTile: {
    width: '48%',
    backgroundColor: COLORS.tabBackground,
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    flexDirection: 'row',
    gap: 10,
  },
  statIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 106, 0, 0.10)',
  },
  statTextWrap: {
    flex: 1,
  },
  statLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textLight,
    lineHeight: 16,
  },
  statValue: {
    ...TYPOGRAPHY.heading2,
    color: COLORS.text,
    marginTop: 4,
  },
});

