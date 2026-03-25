import React from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity } from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { AppHeader } from '../components/AppHeader';
import { COLORS } from '../theme/colors';
import { TYPOGRAPHY } from '../theme/typography';
import { useAuth } from '../context/AuthContext';

export const ProfileMissingScreen: React.FC = () => {
  const { logout } = useAuth();

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader title="Account" showLogout={false} />

      <View style={styles.content}>
        <MaterialIcons name="error-outline" size={64} color={COLORS.error} />
        <Text style={styles.title}>Profile not found</Text>
        <Text style={styles.subtitle}>
          Your login worked, but your profile record could not be loaded. This usually happens when
          the Firestore document `users/{uid}` is missing or access is blocked by Firestore rules.
        </Text>

        <TouchableOpacity style={styles.button} onPress={logout} activeOpacity={0.85}>
          <Text style={styles.buttonText}>Logout</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    ...TYPOGRAPHY.heading2,
    color: COLORS.text,
    marginTop: 12,
    textAlign: 'center',
  },
  subtitle: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textLight,
    marginTop: 8,
    textAlign: 'center',
    lineHeight: 20,
  },
  button: {
    marginTop: 18,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 18,
  },
  buttonText: {
    ...TYPOGRAPHY.bodyRegular,
    color: COLORS.white,
    fontWeight: '700',
  },
});

