import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { COLORS } from '../theme/colors';
import { TYPOGRAPHY } from '../theme/typography';

interface ProfileCardProps {
  name?: string;
  age?: string;
  photoUrl?: string;
}

export const ProfileCard: React.FC<ProfileCardProps> = ({ 
  name = 'User', 
  age = '12',
  photoUrl,
}) => {
  // Debug logging
  console.log('🎯 ProfileCard rendered with props:', { name, age, photoUrl });
  
  // Generate initials-based avatar
  const initials = name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase();

  return (
    <View style={styles.card}>
      {/* Background banner */}
      <View style={styles.banner} />

      {/* Content */}
      <View style={styles.content}>
      {/* Avatar Circle */}
        <View style={styles.avatarContainer}>
          <View style={styles.avatar}>
            {photoUrl ? (
              <Image
                source={{ uri: photoUrl }}
                style={styles.profileImage}
              />
            ) : (
              <Text style={styles.initialsText}>{initials}</Text>
            )}
          </View>
        </View>

        {/* Name and Age */}
        <Text style={styles.name}>{name}</Text>
        {/* Divider */}
        <View style={styles.divider} />
        <Text style={styles.age}>Age: {age}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    width: '100%',
    backgroundColor: COLORS.white,
    borderRadius: 16,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
    overflow: 'hidden',
  },
  banner: {
    height: 60,
    backgroundColor: COLORS.primary,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  content: {
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 16,
  },
  avatarContainer: {
    marginTop: -50,
    marginBottom: 16,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: COLORS.white,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  initialsText: {
    fontSize: 32,
    fontWeight: '700',
    color: COLORS.white,
    fontFamily: 'Poppins',
  },
  profileImage: {
    width: '100%',
    height: '100%',
    borderRadius: 40,
    resizeMode: 'cover',
  },
  name: {
    ...TYPOGRAPHY.heading3,
    marginBottom: 4,
  },
  age: {
    ...TYPOGRAPHY.bodyRegular,
    color: COLORS.textLight,
    marginBottom: 12,
  },
  divider: {
    width: 60,
    height: 2,
    backgroundColor: COLORS.primary,
    marginVertical: 6,
  },
  blessingText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.accent,
    fontStyle: 'italic',
    marginTop: 8,
  },
});
