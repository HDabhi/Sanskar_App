import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Platform,
  Image,
  StyleSheet,
} from 'react-native';
import { COLORS } from '../theme/colors';
import { TYPOGRAPHY } from '../theme/typography';
import { authService } from '../services/authService';
import { storageService } from '../services/storageService';
import { firebaseAuth } from '../config/firebase';
import { launchImageLibrary } from 'react-native-image-picker';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

interface SignupFormData {
  // Parent information
  email: string;
  password: string;
  confirmPassword: string;
  parentName: string;
  occupation: string;
  contactNumber: string;
  // Balak information
  balakFullName: string;
  standard: string;
  birthDate: string;
  age: string;
  satsangStatus: 'satsangi' | 'gunbhavi';
  balakPhoto: { uri: string; type: string; name: string } | null;
}

interface SignupScreenProps {
  navigation: any;
}

export const SignupScreen: React.FC<SignupScreenProps> = ({ navigation }) => {
  const [formData, setFormData] = useState<SignupFormData>({
    email: '',
    password: '',
    confirmPassword: '',
    parentName: '',
    occupation: '',
    contactNumber: '',
    balakFullName: '',
    standard: '',
    birthDate: '',
    age: '',
    satsangStatus: 'satsangi',
    balakPhoto: null,
  });

  const [isLoading, setIsLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState<'parent' | 'balak'>('parent');

  const validateParentStep = (): boolean => {
    if (!formData.email.trim()) {
      Alert.alert('Error', 'Please enter email address');
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      Alert.alert('Error', 'Please enter a valid email address');
      return false;
    }

    if (!formData.password.trim()) {
      Alert.alert('Error', 'Please enter password');
      return false;
    }

    if (formData.password.length < 6) {
      Alert.alert('Error', 'Password should be at least 6 characters');
      return false;
    }

    if (formData.password !== formData.confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return false;
    }

    if (!formData.parentName.trim()) {
      Alert.alert('Error', 'Please enter parent name');
      return false;
    }

    if (!formData.occupation.trim()) {
      Alert.alert('Error', 'Please enter occupation');
      return false;
    }

    if (!formData.contactNumber.trim()) {
      Alert.alert('Error', 'Please enter contact number');
      return false;
    }

    const phoneRegex = /^[0-9]{10}$/;
    if (!phoneRegex.test(formData.contactNumber.replace(/\D/g, ''))) {
      Alert.alert('Error', 'Please enter a valid 10-digit phone number');
      return false;
    }

    return true;
  };

  const validateBalakStep = (): boolean => {
    if (!formData.balakFullName.trim()) {
      Alert.alert('Error', 'Please enter balak full name');
      return false;
    }

    if (!formData.standard.trim()) {
      Alert.alert('Error', 'Please enter standard');
      return false;
    }

    if (!formData.birthDate.trim()) {
      Alert.alert('Error', 'Please enter birth date (DD/MM/YYYY)');
      return false;
    }

    const dateRegex = /^(0[1-9]|[12]\d|3[01])\/(0[1-9]|1[012])\/\d{4}$/;
    if (!dateRegex.test(formData.birthDate)) {
      Alert.alert('Error', 'Please enter date in DD/MM/YYYY format');
      return false;
    }

    if (!formData.age.trim() || isNaN(parseInt(formData.age))) {
      Alert.alert('Error', 'Please enter valid age');
      return false;
    }

    if (!formData.balakPhoto) {
      Alert.alert('Error', 'Please select balak photo');
      return false;
    }

    return true;
  };

  const handleSelectPhoto = async () => {
    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        quality: 0.8,
      });

      if (result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setFormData({
          ...formData,
          balakPhoto: {
            uri: asset.uri || '',
            type: asset.type || 'image/jpeg',
            name: asset.fileName || 'balak_photo.jpg',
          },
        });
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to select photo');
    }
  };

  const handleSignup = async () => {
    // Validate both parent and balak steps
    if (!validateParentStep()) {
      return;
    }

    if (!validateBalakStep()) {
      return;
    }

    setIsLoading(true);

    try {
      // 1. Create user with email and password
      console.log('📝 Creating user account...');
      const { userId } = await authService.signupParent(
        formData.email,
        formData.password,
        {
          parentName: formData.parentName,
          occupation: formData.occupation,
          contactNumber: formData.contactNumber,
        },
      );
      console.log('✅ User account created:', userId);

      // 2. Add balak profile
      console.log('📝 Adding balak profile...');
      const balakData = await storageService.addBalakProfile(userId, {
        fullName: formData.balakFullName,
        standard: formData.standard,
        birthDate: formData.birthDate,
        age: parseInt(formData.age),
        satsangStatus: formData.satsangStatus,
      });
      console.log('✅ Balak profile added:', balakData.id);

      // 3. Upload balak photo (with error handling)
      if (formData.balakPhoto) {
        try {
          console.log('📝 Uploading balak photo...');
          const photoUrl = await storageService.uploadBalakPhoto(
            userId,
            balakData.id,
            formData.balakPhoto.uri,
          );
          console.log('✅ Photo uploaded successfully');

          // Update balak profile with photo URL
          await storageService.updateBalakProfile(userId, balakData.id, {
            photoUrl,
          });
          console.log('✅ Balak profile updated with photo URL');
        } catch (photoError) {
          // Photo upload failed but don't block signup
          console.warn('⚠️ Photo upload failed (non-blocking):', photoError);
        }
      }

      // 4. Sign out the user immediately after account creation
      // This prevents the Dashboard from loading in the background
      console.log('🚪 Signing out after account creation...');
      await firebaseAuth.signOut();
      console.log('✅ User signed out successfully');

      // 5. Now that we're signed out, show success message and navigate
      setIsLoading(false);
      
      Alert.alert(
        'Success',
        'Account created successfully! Please login with your email and password.',
        [
          {
            text: 'OK',
            onPress: () => {
              // Navigate to Login screen
              navigation.navigate('Login');
            },
          },
        ],
      );
    } catch (error: any) {
      console.error('❌ Signup error:', error);
      setIsLoading(false);
      
      // Provide detailed error message
      let errorMessage = error.message || 'An error occurred during signup';
      
      // Handle specific Firebase errors
      if (error.code) {
        switch (error.code) {
          case 'auth/email-already-in-use':
            errorMessage = 'This email is already registered. Please try logging in.';
            break;
          case 'auth/weak-password':
            errorMessage = 'Password is too weak. Please use at least 6 characters.';
            break;
          case 'auth/invalid-email':
            errorMessage = 'Please enter a valid email address.';
            break;
          case 'firestore/permission-denied':
            errorMessage = 'Permission denied. Please check Firebase settings.';
            break;
          case 'storage/unauthorized':
            errorMessage = 'Storage access denied. Please check Firebase settings.';
            break;
          case 'network-error':
          case 'NETWORK_ERROR':
            errorMessage = 'Network error. Please check your internet connection and try again.';
            break;
        }
      }
      
      // Handle network-related errors
      if (error.message && error.message.toLowerCase().includes('network')) {
        errorMessage = 'Network error. Please check your internet connection and try again.';
      }
      
      Alert.alert('Signup Error', errorMessage);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Creating your account...</Text>
        </View>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <MaterialIcons name="arrow-back" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <Text style={styles.title}>
          {currentStep === 'parent' ? 'Parent Information' : 'Balak Information'}
        </Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.content}>
        {currentStep === 'parent' ? (
          <>
            {/* Email */}
            <View style={styles.formGroup}>
              <Text style={styles.label}>Email Address *</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter email address"
                placeholderTextColor={COLORS.placeholder}
                value={formData.email}
                onChangeText={text => setFormData({ ...formData, email: text })}
                keyboardType="email-address"
                editable={!isLoading}
              />
            </View>

            {/* Password */}
            <View style={styles.formGroup}>
              <Text style={styles.label}>Password *</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter password (min 6 characters)"
                placeholderTextColor={COLORS.placeholder}
                value={formData.password}
                onChangeText={text => setFormData({ ...formData, password: text })}
                secureTextEntry
                editable={!isLoading}
              />
            </View>

            {/* Confirm Password */}
            <View style={styles.formGroup}>
              <Text style={styles.label}>Confirm Password *</Text>
              <TextInput
                style={styles.input}
                placeholder="Re-enter password"
                placeholderTextColor={COLORS.placeholder}
                value={formData.confirmPassword}
                onChangeText={text =>
                  setFormData({ ...formData, confirmPassword: text })
                }
                secureTextEntry
                editable={!isLoading}
              />
            </View>

            {/* Parent Name */}
            <View style={styles.formGroup}>
              <Text style={styles.label}>Name of Responsible Parent *</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter parent name"
                placeholderTextColor={COLORS.placeholder}
                value={formData.parentName}
                onChangeText={text =>
                  setFormData({ ...formData, parentName: text })
                }
                editable={!isLoading}
              />
            </View>

            {/* Occupation */}
            <View style={styles.formGroup}>
              <Text style={styles.label}>Occupation *</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter occupation"
                placeholderTextColor={COLORS.placeholder}
                value={formData.occupation}
                onChangeText={text =>
                  setFormData({ ...formData, occupation: text })
                }
                editable={!isLoading}
              />
            </View>

            {/* Contact Number */}
            <View style={styles.formGroup}>
              <Text style={styles.label}>Contact Number *</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter 10-digit phone number"
                placeholderTextColor={COLORS.placeholder}
                value={formData.contactNumber}
                onChangeText={text =>
                  setFormData({ ...formData, contactNumber: text })
                }
                keyboardType="phone-pad"
                maxLength={10}
                editable={!isLoading}
              />
            </View>

            {/* Next Button */}
            <TouchableOpacity
              style={[styles.button, styles.primaryButton]}
              onPress={() => {
                if (validateParentStep()) {
                  setCurrentStep('balak');
                }
              }}
              disabled={isLoading}
            >
              <Text style={styles.buttonText}>Next: Balak Information</Text>
            </TouchableOpacity>

            {/* Login Link */}
            <View style={styles.footer}>
              <Text style={styles.footerText}>Already have an account? </Text>
              <TouchableOpacity onPress={() => navigation.goBack()}>
                <Text style={styles.footerLink}>Login</Text>
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <>
            {/* Balak Full Name */}
            <View style={styles.formGroup}>
              <Text style={styles.label}>Full Name of Balak *</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter balak full name"
                placeholderTextColor={COLORS.placeholder}
                value={formData.balakFullName}
                onChangeText={text =>
                  setFormData({ ...formData, balakFullName: text })
                }
                editable={!isLoading}
              />
            </View>

            {/* Standard */}
            <View style={styles.formGroup}>
              <Text style={styles.label}>Standard/Grade *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., 1st, 5th, 10th"
                placeholderTextColor={COLORS.placeholder}
                value={formData.standard}
                onChangeText={text =>
                  setFormData({ ...formData, standard: text })
                }
                editable={!isLoading}
              />
            </View>

            {/* Birth Date */}
            <View style={styles.formGroup}>
              <Text style={styles.label}>Birth Date *</Text>
              <TextInput
                style={styles.input}
                placeholder="DD/MM/YYYY"
                placeholderTextColor={COLORS.placeholder}
                value={formData.birthDate}
                onChangeText={text =>
                  setFormData({ ...formData, birthDate: text })
                }
                editable={!isLoading}
              />
            </View>

            {/* Age */}
            <View style={styles.formGroup}>
              <Text style={styles.label}>Age *</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter age"
                placeholderTextColor={COLORS.placeholder}
                value={formData.age}
                onChangeText={text => setFormData({ ...formData, age: text })}
                keyboardType="number-pad"
                editable={!isLoading}
              />
            </View>

            {/* Satsang Status */}
            <View style={styles.formGroup}>
              <Text style={styles.label}>Satsang Status *</Text>
              <View style={styles.radioGroup}>
                <TouchableOpacity
                  style={styles.radioOption}
                  onPress={() =>
                    setFormData({ ...formData, satsangStatus: 'satsangi' })
                  }
                >
                  <View
                    style={[
                      styles.radioCircle,
                      formData.satsangStatus === 'satsangi' &&
                        styles.radioCircleSelected,
                    ]}
                  />
                  <Text style={styles.radioLabel}>Satsangi</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.radioOption}
                  onPress={() =>
                    setFormData({ ...formData, satsangStatus: 'gunbhavi' })
                  }
                >
                  <View
                    style={[
                      styles.radioCircle,
                      formData.satsangStatus === 'gunbhavi' &&
                        styles.radioCircleSelected,
                    ]}
                  />
                  <Text style={styles.radioLabel}>Gunbhavi</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Balak Photo */}
            <View style={styles.formGroup}>
              <Text style={styles.label}>Balak Photo *</Text>
              {formData.balakPhoto ? (
                <View style={styles.photoContainer}>
                  <Image
                    source={{ uri: formData.balakPhoto.uri }}
                    style={styles.selectedPhoto}
                  />
                  <TouchableOpacity
                    style={styles.changePhotoButton}
                    onPress={handleSelectPhoto}
                  >
                    <MaterialIcons name="edit" size={20} color={COLORS.white} />
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity
                  style={styles.photoButton}
                  onPress={handleSelectPhoto}
                  disabled={isLoading}
                >
                  <MaterialIcons name="add-a-photo" size={32} color={COLORS.primary} />
                  <Text style={styles.photoButtonText}>Select Photo</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Sign Up Button */}
            <TouchableOpacity
              style={[styles.button, styles.primaryButton]}
              onPress={handleSignup}
              disabled={isLoading}
            >
              <Text style={styles.buttonText}>Create Account</Text>
            </TouchableOpacity>

            {/* Back Button */}
            <TouchableOpacity
              style={[styles.button, styles.secondaryButton]}
              onPress={() => setCurrentStep('parent')}
              disabled={isLoading}
            >
              <Text style={styles.secondaryButtonText}>Back</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  loadingOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.white,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: COLORS.text,
    fontWeight: '500',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  formGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.text,
    backgroundColor: COLORS.inputBackground,
  },
  radioGroup: {
    flexDirection: 'row',
    gap: 24,
  },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  radioCircleSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary,
  },
  radioLabel: {
    fontSize: 14,
    color: COLORS.text,
  },
  photoButton: {
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderStyle: 'dashed',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
    gap: 8,
  },
  photoButtonText: {
    fontSize: 14,
    color: COLORS.primary,
    fontWeight: '500',
  },
  photoContainer: {
    position: 'relative',
    width: '100%',
    height: 200,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: COLORS.inputBackground,
  },
  selectedPhoto: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  changePhotoButton: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: COLORS.primary,
    borderRadius: 20,
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  button: {
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    marginTop: 24,
  },
  secondaryButton: {
    backgroundColor: COLORS.inputBackground,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.white,
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.primary,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 16,
  },
  footerText: {
    fontSize: 14,
    color: COLORS.text,
  },
  footerLink: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
});
