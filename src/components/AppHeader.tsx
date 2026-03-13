import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../theme/colors';

interface AppHeaderProps {
  title?: string;
  subtitle?: string;
  showLogout?: boolean;
}

/**
 * Common Header Component
 * Used across all screens (Dashboard, Matru Devo Bhav, etc.)
 */
export const AppHeader: React.FC<AppHeaderProps> = ({
  title = '',
  subtitle = '',
  showLogout = true,
}) => {
  const { logout } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    Alert.alert(
      'Logout Confirmation',
      'Are you sure you want to logout?',
      [
        {
          text: 'Cancel',
          onPress: () => {},
          style: 'cancel',
        },
        {
          text: 'Logout',
          onPress: async () => {
            try {
              setIsLoggingOut(true);
              await logout();
              // Navigation will be handled automatically by AppNavigator
              // when auth state updates in AuthContext
            } catch (error) {
              Alert.alert('Error', 'Failed to logout. Please try again.');
              setIsLoggingOut(false);
            }
          },
          style: 'destructive',
        },
      ],
    );
  };

  return (
    <View style={styles.headerBar}>
      <View style={styles.headerContent}>
        <Text style={styles.appTitle}>{title}</Text>
        {subtitle && <Text style={styles.appSubtitle}>{subtitle}</Text>}
      </View>
      
      {showLogout && (
        <TouchableOpacity
          style={styles.logoutIconButton}
          onPress={handleLogout}
          disabled={isLoggingOut}
        >
          {isLoggingOut ? (
            <ActivityIndicator color={COLORS.error} size="small" />
          ) : (
            <MaterialIcons name="logout" size={24} color={COLORS.error} />
          )}
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  headerContent: {
    flex: 1,
  },
  appTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.primary,
  },
  appSubtitle: {
    fontSize: 12,
    color: COLORS.textLight,
    marginTop: 2,
  },
  logoutIconButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center'
  },
});
