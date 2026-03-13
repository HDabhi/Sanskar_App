import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useAuth } from '../context/AuthContext';
import { storageService } from '../services/storageService';
import { BalakData } from '../services/authService';
import { COLORS } from '../theme/colors';
import { TYPOGRAPHY } from '../theme/typography';
import { AppHeader } from '../components/AppHeader';
import { ProfileCard } from '../components/ProfileCard';

const SPIRITUAL_QUOTES = [
  'A child who respects their parents, walks the path of truth.',
  'Good values build a strong nation.',
  'Gratitude is the foundation of a happy life.',
  'Service to others is service to God.',
  'Honesty is the best policy.',
  'Discipline today, freedom tomorrow.',
  'The greatest strength is kindness.',
  'Knowledge with virtue is wisdom.',
];

export const DashboardScreen: React.FC = () => {
  const { currentUser, parentData, isLoading } = useAuth();
  const [balakData, setBalakData] = useState<(BalakData & { id: string }) | null>(null);
  const [loadingBalak, setLoadingBalak] = useState(false);

  // Get random quote
  const dailyQuote = SPIRITUAL_QUOTES[Math.floor(Math.random() * SPIRITUAL_QUOTES.length)];

  // Fetch balak data when component mounts or when currentUser/parentData changes
  useEffect(() => {
    console.log('🔄 DashboardScreen useEffect triggered');
    console.log('📋 currentUser?.uid:', currentUser?.uid);
    console.log('👤 parentData exists:', !!parentData);
    if (currentUser?.uid && parentData) {
      console.log('✨ Both uid and parentData ready, fetching balak data...');
      fetchBalakData();
    } else {
      console.log('⏳ Waiting for data - uid ready:', !!currentUser?.uid, ', parentData ready:', !!parentData);
    }
  }, [currentUser?.uid, parentData]);

  const fetchBalakData = async () => {
    if (!currentUser?.uid) {
      console.warn('⚠️ No currentUser UID available');
      return;
    }

    try {
      setLoadingBalak(true);
      console.log('� DashboardScreen: Starting to fetch balak data...');
      console.log('📝 Parent UID:', currentUser.uid);
      const balaks = await storageService.getBalaksForParent(currentUser.uid);
      console.log('✅ Balaks retrieved from Firestore:', balaks);
      console.log('📊 Number of balaks:', balaks?.length || 0);
      
      if (balaks && balaks.length > 0) {
        console.log('🎯 Setting first balak to state:', balaks[0]);
        console.log('📋 Balak details - Name:', balaks[0].fullName, ', Age:', balaks[0].age);
        setBalakData(balaks[0]);
      } else {
        console.warn('⚠️ No balaks found for parent UID:', currentUser.uid);
        console.warn('💭 Check if balaks were created during signup');
        setBalakData(null);
      }
    } catch (error) {
      console.error('❌ Error fetching balak data:', error);
      console.error('📎 Error details:', JSON.stringify(error, null, 2));
      setBalakData(null);
    } finally {
      setLoadingBalak(false);
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <AppHeader title="Sanskar" showLogout={true} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading your dashboard...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Common Header */}
      <AppHeader title={`Welcome, ${parentData?.parentName || 'User'}!`} showLogout={true} />

      {/* Main Content */}
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Greeting Header */}
        {/* <View style={styles.greetingSection}>
          <Text style={styles.greeting}>Namaste 🙏</Text>
          <Text style={styles.subGreeting}>
            Welcome, {parentData?.parentName || 'User'}!
          </Text>
        </View> */}

        {/* Child Profile Card */}
        {loadingBalak ? (
          <View style={styles.profileSection}>
            <ActivityIndicator size="small" color={COLORS.primary} />
          </View>
        ) : balakData ? (
          <View style={styles.profileSection}>
            <ProfileCard 
              name={balakData.fullName} 
              age={balakData.age.toString()}
              photoUrl={balakData.photoUrl}
            />
          </View>
        ) : null}

        {/* Parent Info Card */}
        {parentData && (
          <View style={styles.parentInfoSection}>
            <View style={styles.infoCard}>
              <Text style={styles.sectionTitle}>👤 Parent Information</Text>
              
              <View style={styles.infoRow}>
                <MaterialIcons name="person" size={20} color={COLORS.primary} />
                <View style={styles.infoText}>
                  <Text style={styles.infoLabel}>Name</Text>
                  <Text style={styles.infoValue}>{parentData.parentName}</Text>
                </View>
              </View>

              <View style={styles.infoRow}>
                <MaterialIcons name="email" size={20} color={COLORS.primary} />
                <View style={styles.infoText}>
                  <Text style={styles.infoLabel}>Email</Text>
                  <Text style={styles.infoValue}>{parentData.email}</Text>
                </View>
              </View>

              <View style={styles.infoRow}>
                <MaterialIcons name="work" size={20} color={COLORS.primary} />
                <View style={styles.infoText}>
                  <Text style={styles.infoLabel}>Occupation</Text>
                  <Text style={styles.infoValue}>{parentData.occupation}</Text>
                </View>
              </View>

              <View style={styles.infoRow}>
                <MaterialIcons name="phone" size={20} color={COLORS.primary} />
                <View style={styles.infoText}>
                  <Text style={styles.infoLabel}>Contact</Text>
                  <Text style={styles.infoValue}>{parentData.contactNumber}</Text>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* Quote Section */}
        <View style={styles.quoteSection}>
          <View style={styles.quoteCard}>
            <View style={styles.quoteIcon}>
              <Text style={styles.quoteIconText}>✨</Text>
            </View>
            <Text style={styles.quoteLabel}>Today's Inspiration</Text>
            <Text style={styles.quoteText}>"{dailyQuote}"</Text>
            <View style={styles.quoteDecoration} />
          </View>
        </View>

        {/* Additional Info Section */}
        <View style={styles.infoSection}>
          <View style={styles.infoCardBox}>
            <Text style={styles.infoTitle}>Track Your Progress</Text>
            <Text style={styles.infoDescription}>
              Visit the "Matru Devo Bhav" tab to assess your values and track your monthly progress through 7 key areas of personal growth.
            </Text>
          </View>
        </View>

        {/* Spacing */}
        <View style={styles.bottomSpacing} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingVertical: 20,
    paddingHorizontal: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: COLORS.textLight,
    fontWeight: '500',
  },
  greetingSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  greeting: {
    ...TYPOGRAPHY.heading2,
    color: COLORS.primary,
    marginBottom: 8,
  },
  subGreeting: {
    ...TYPOGRAPHY.bodyRegular,
    color: COLORS.textLight,
  },
  parentInfoSection: {
    marginBottom: 28,
  },
  infoCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    paddingVertical: 20,
    paddingHorizontal: 16,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },
  sectionTitle: {
    ...TYPOGRAPHY.heading4,
    color: COLORS.primary,
    marginBottom: 16,
    fontWeight: '600',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  infoText: {
    marginLeft: 12,
    flex: 1,
  },
  infoLabel: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textLight,
    fontWeight: '500',
    marginBottom: 4,
  },
  infoValue: {
    ...TYPOGRAPHY.bodyRegular,
    color: COLORS.text,
    fontWeight: '600',
  },
  profileSection: {
    marginBottom: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quoteSection: {
    marginBottom: 24,
  },
  quoteCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    paddingVertical: 24,
    paddingHorizontal: 20,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },
  quoteIcon: {
    alignItems: 'center',
    marginBottom: 12,
  },
  quoteIconText: {
    fontSize: 32,
  },
  quoteLabel: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.primary,
    marginBottom: 8,
    textAlign: 'center',
    fontWeight: '600',
  },
  quoteText: {
    ...TYPOGRAPHY.bodyRegular,
    color: COLORS.text,
    fontStyle: 'italic',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 12,
  },
  quoteDecoration: {
    height: 2,
    width: 40,
    backgroundColor: COLORS.secondary,
    alignSelf: 'center',
  },
  infoSection: {
    marginBottom: 24,
  },
  infoCardBox: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    paddingVertical: 20,
    paddingHorizontal: 16,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  infoTitle: {
    ...TYPOGRAPHY.heading4,
    color: COLORS.accent,
    marginBottom: 12,
  },
  infoDescription: {
    ...TYPOGRAPHY.bodyRegular,
    color: COLORS.textLight,
    lineHeight: 22,
  },
  bottomSpacing: {
    height: 20,
  },
});
