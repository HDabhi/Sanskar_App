import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Platform,
  StyleSheet,
  BackHandler,
} from 'react-native';
import { COLORS } from '../theme/colors';
import { TYPOGRAPHY } from '../theme/typography';
import { authService } from '../services/authService';
import { storageService } from '../services/storageService';
import { firebaseAuth } from '../config/firebase';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';

interface SignupFormData {
  // Parent information
  email: string;
  password: string;
  confirmPassword: string;
  volunteerName: string;
  parentName: string;
  occupation: string;
  contactNumber: string;
  gender: string;
  region: string;
  kshetra: string;
  area: string;
  city: string;
  state: string;
  satsangStatus: 'satsangi' | 'gunbhavi';
  // Balak information
  balakFullName: string;
  standard: string;
  birthDate: string;
  age: string;
  balakGender: string;
  sabhaDuration: string;
  sabhaPresence: 'Regular' | 'Irregular';
  balakRegion: string;
  balakKshetra: string;
  balakArea: string;
  balakCity: string;
  balakState: string;
}

interface SignupScreenProps {
  navigation: any;
}

export const SignupScreen: React.FC<SignupScreenProps> = ({ navigation }) => {
  const [formData, setFormData] = useState<SignupFormData>({
    email: '',
    password: '',
    confirmPassword: '',
    volunteerName: '',
    parentName: '',
    occupation: '',
    contactNumber: '',
    gender: '',
    region: '',
    kshetra: '',
    area: '',
    city: '',
    state: '',
    balakFullName: '',
    standard: '',
    birthDate: '',
    age: '',
    balakGender: '',
    sabhaDuration: '',
    sabhaPresence: 'Regular',
    balakRegion: '',
    balakKshetra: '',
    balakArea: '',
    balakCity: '',
    balakState: '',
    satsangStatus: 'satsangi',
  });

  const [isLoading, setIsLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState<'parent' | 'balak' | 'volunteer'>('parent');
  const [signupRole, setSignupRole] = useState<'parent' | 'volunteer' | null>(null);

  const [isBirthDatePickerOpen, setIsBirthDatePickerOpen] = useState(false);
  const [birthDateValue, setBirthDateValue] = useState<Date | undefined>(undefined);

  const pad2 = (n: number) => String(n).padStart(2, '0');

  const formatDDMMYYYY = (d: Date) => {
    return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
  };

  const calculateAgeFromBirthDate = (birthDate: Date) => {
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    const dayDiff = today.getDate() - birthDate.getDate();
    if (monthDiff < 0 || (monthDiff === 0 && dayDiff < 0)) {
      age -= 1;
    }
    return Math.max(age, 0);
  };

  const parseDDMMYYYY = (s: string): Date | null => {
    const parts = s.trim().split('/');
    if (parts.length !== 3) return null;
    const [dd, mm, yyyy] = parts;
    const day = Number(dd);
    const month = Number(mm);
    const year = Number(yyyy);
    if (!Number.isFinite(day) || !Number.isFinite(month) || !Number.isFinite(year)) return null;
    const date = new Date(year, month - 1, day);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
    return date;
  };

  const parseSabhaDuration = (
    input: string,
  ): { value: number; unit: 'month' | 'year' } | null => {
    const s = input.trim().toLowerCase();
    if (!s) return null;

    // Accept: "6 months", "6 month", "6m", "1 year", "1y"
    const m = s.match(/^(\d+)\s*(m|mo|mon|month|months|y|yr|year|years)$/i);
    if (!m) return null;

    const value = Number(m[1]);
    if (!Number.isFinite(value) || value <= 0) return null;

    const unitRaw = m[2].toLowerCase();
    const unit: 'month' | 'year' =
      unitRaw.startsWith('y') ? 'year' : 'month';

    return { value, unit };
  };

  const openBirthDatePicker = () => {
    const parsed = formData.birthDate ? parseDDMMYYYY(formData.birthDate) : null;
    setBirthDateValue(parsed ?? new Date());
    setIsBirthDatePickerOpen(true);
  };

  const handleBirthDateChange = (
    event: DateTimePickerEvent,
    selectedDate?: Date,
  ) => {
    if (event.type === 'dismissed') {
      setIsBirthDatePickerOpen(false);
      return;
    }
    if (!selectedDate) return;
    const calculatedAge = calculateAgeFromBirthDate(selectedDate);
    setBirthDateValue(selectedDate);
    setFormData((prev) => ({
      ...prev,
      birthDate: formatDDMMYYYY(selectedDate),
      age: String(calculatedAge),
    }));
    setIsBirthDatePickerOpen(false);
  };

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

    if (!formData.satsangStatus) {
      Alert.alert('Error', 'Please select satsang status');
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

    if (!formData.age.trim() || isNaN(parseInt(formData.age, 10))) {
      Alert.alert('Error', 'Unable to calculate age from birth date');
      return false;
    }

    if (!formData.balakGender.trim()) {
      Alert.alert('Error', 'Please select gender');
      return false;
    }

    const parsedDuration = parseSabhaDuration(formData.sabhaDuration);
    if (!parsedDuration) {
      Alert.alert(
        'Error',
        'Please enter balak sabha duration in months or years (e.g., "6 months" or "1 year")',
      );
      return false;
    }

    if (!formData.sabhaPresence) {
      Alert.alert('Error', 'Please select sabha presence (Regular/Irregular)');
      return false;
    }

    if (!formData.balakRegion.trim()) {
      Alert.alert('Error', 'Please enter region');
      return false;
    }

    if (!formData.balakKshetra.trim()) {
      Alert.alert('Error', 'Please enter kshetra');
      return false;
    }

    if (!formData.balakArea.trim()) {
      Alert.alert('Error', 'Please enter area');
      return false;
    }

    if (!formData.balakCity.trim()) {
      Alert.alert('Error', 'Please enter city');
      return false;
    }

    if (!formData.balakState.trim()) {
      Alert.alert('Error', 'Please enter state');
      return false;
    }

    return true;
  };

  const validateVolunteerStep = (): boolean => {
    if (!formData.volunteerName.trim()) {
      Alert.alert('Error', 'Please enter name');
      return false;
    }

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

    if (!formData.gender.trim()) {
      Alert.alert('Error', 'Please select gender');
      return false;
    }

    if (!formData.region.trim()) {
      Alert.alert('Error', 'Please enter region');
      return false;
    }

    if (!formData.kshetra.trim()) {
      Alert.alert('Error', 'Please enter kshetra');
      return false;
    }

    if (!formData.area.trim()) {
      Alert.alert('Error', 'Please enter area');
      return false;
    }

    if (!formData.city.trim()) {
      Alert.alert('Error', 'Please enter city');
      return false;
    }

    if (!formData.state.trim()) {
      Alert.alert('Error', 'Please enter state');
      return false;
    }

    return true;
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
          satsangStatus: formData.satsangStatus,
        },
      );
      console.log('✅ User account created:', userId);

      // 2. Add balak profile (required for parent signup)
      try {
        console.log('📝 Adding balak profile...');
        const parsedDuration = parseSabhaDuration(formData.sabhaDuration);
        if (!parsedDuration) {
          throw new Error('Invalid sabha duration');
        }
        const balakData = await storageService.addBalakProfile(userId, {
          fullName: formData.balakFullName,
          standard: formData.standard,
          birthDate: formData.birthDate,
          age: parseInt(formData.age, 10),
          gender: formData.balakGender,
          sabhaDurationValue: parsedDuration.value,
          sabhaDurationUnit: parsedDuration.unit,
          sabhaPresence: formData.sabhaPresence,
          region: formData.balakRegion,
          kshetra: formData.balakKshetra,
          area: formData.balakArea,
          city: formData.balakCity,
          state: formData.balakState,
        });
        console.log('✅ Balak profile added:', balakData.id);
      } catch (balakError: any) {
        console.error('❌ Balak profile save failed:', balakError);
        setIsLoading(false);
        Alert.alert(
          'Balak could not be saved',
          'Your account was created but saving your child\'s information failed. Please log in and add your balak from the Profile section. Error: ' + (balakError?.message || 'Unknown error'),
          [{ text: 'OK', onPress: () => {} }],
        );
        await firebaseAuth.signOut();
        navigation.navigate('Login');
        return;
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

  const handleVolunteerSignup = async () => {
    if (!validateVolunteerStep()) {
      return;
    }

    setIsLoading(true);

    try {
      console.log('📝 Creating volunteer account...');
      const { userId } = await authService.signupVolunteer(
        formData.email,
        formData.password,
        {
          parentName: formData.volunteerName,
          occupation: formData.occupation,
          contactNumber: formData.contactNumber,
          gender: formData.gender,
          region: formData.region,
          kshetra: formData.kshetra,
          area: formData.area,
          city: formData.city,
          state: formData.state,
        },
      );
      console.log('✅ Volunteer account created:', userId);

      console.log('🚪 Signing out volunteer after account creation...');
      await firebaseAuth.signOut();
      console.log('✅ Volunteer user signed out successfully');

      setIsLoading(false);

      Alert.alert(
        'Success',
        'Volunteer account created successfully! Admin will review and approve your account. After approval, please login with your email and password.',
        [
          {
            text: 'OK',
            onPress: () => {
              navigation.navigate('Login');
            },
          },
        ],
      );
    } catch (error: any) {
      console.error('❌ Volunteer signup error:', error);
      setIsLoading(false);

      let errorMessage = error.message || 'An error occurred during volunteer signup';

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
          case 'network-error':
          case 'NETWORK_ERROR':
            errorMessage = 'Network error. Please check your internet connection and try again.';
            break;
        }
      }

      if (error.message && error.message.toLowerCase().includes('network')) {
        errorMessage = 'Network error. Please check your internet connection and try again.';
      }

      Alert.alert('Signup Error', errorMessage);
    }
  };

  const handleBack = (): boolean => {
    if (signupRole === 'parent' && currentStep === 'balak') {
      setCurrentStep('parent');
      return true;
    }
    if (signupRole) {
      setSignupRole(null);
      return true;
    }
    navigation.goBack();
    return true;
  };

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', handleBack);
    return () => subscription.remove();
  }, [signupRole, currentStep]);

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
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack}>
          <MaterialIcons name="arrow-back" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <Text style={styles.title}>
          {!signupRole
            ? 'Sign Up'
            : signupRole === 'parent'
            ? currentStep === 'parent'
              ? 'Parent Information'
              : 'Balak Information'
            : 'Volunteer Information'}
        </Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        style={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.content}>
        {!signupRole ? (
          <>
            <View style={styles.roleIntroContainer}>
              <Text style={styles.roleTitle}>Sign up as</Text>
              <Text style={styles.roleSubtitle}>
                Choose the option that best describes you.
              </Text>
            </View>

            <View style={styles.roleCardsContainer}>
              <TouchableOpacity
                style={[
                  styles.roleCard,
                  styles.roleCardPrimary,
                ]}
                activeOpacity={0.9}
                onPress={() => {
                  setSignupRole('parent');
                  setCurrentStep('parent');
                }}
                disabled={isLoading}
              >
                <View style={styles.roleIconContainer}>
                  <MaterialIcons name="family-restroom" size={32} color={COLORS.white} />
                </View>
                <View style={styles.roleTextContainer}>
                  <Text style={styles.roleCardTitle}>Parent</Text>
                  <Text style={[styles.roleCardDescription,{color: "#333333"}]}>
                    Create an account to register your balak and manage their Sanskar journey.
                  </Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.roleCard}
                activeOpacity={0.9}
                onPress={() => {
                  setSignupRole('volunteer');
                  setCurrentStep('volunteer');
                }}
                disabled={isLoading}
              >
                <View style={[styles.roleIconContainer, styles.roleIconContainerSecondary]}>
                  <MaterialIcons name="volunteer-activism" size={32} color={COLORS.primary} />
                </View>
                <View style={styles.roleTextContainer}>
                  <Text style={styles.roleCardTitle}>Volunteer</Text>
                  <Text style={styles.roleCardDescription}>
                    Join as a volunteer to support activities and help guide balaks.
                  </Text>
                </View>
              </TouchableOpacity>
            </View>

            <View style={styles.footer}>
              <Text style={styles.footerText}>Already have an account? </Text>
              <TouchableOpacity onPress={() => navigation.goBack()}>
                <Text style={styles.footerLink}>Login</Text>
              </TouchableOpacity>
            </View>
          </>
        ) : signupRole === 'parent' && currentStep === 'parent' ? (
          <>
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
        ) : signupRole === 'parent' && currentStep === 'balak' ? (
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
              <TouchableOpacity
                activeOpacity={0.9}
                onPress={() => {
                  if (isLoading) return;
                  openBirthDatePicker();
                }}
                disabled={isLoading}
              >
                <TextInput
                  style={styles.input}
                  placeholder="DD/MM/YYYY"
                  placeholderTextColor={COLORS.placeholder}
                  value={formData.birthDate}
                  editable={false}
                  pointerEvents="none"
                />
              </TouchableOpacity>

              {isBirthDatePickerOpen ? (
                <DateTimePicker
                  value={birthDateValue ?? new Date()}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  maximumDate={new Date()}
                  onChange={handleBirthDateChange}
                />
              ) : null}
            </View>

            {/* Age */}
            <View style={styles.formGroup}>
              <Text style={styles.label}>Age *</Text>
              <TextInput
                style={styles.input}
                placeholder="Auto-calculated from birth date"
                placeholderTextColor={COLORS.placeholder}
                value={formData.age}
                editable={false}
              />
            </View>

            {/* Gender */}
            <View style={styles.formGroup}>
              <Text style={styles.label}>Gender *</Text>
              <View style={styles.radioGroup}>
                <TouchableOpacity
                  style={styles.radioOption}
                  onPress={() =>
                    setFormData({ ...formData, balakGender: 'Male' })
                  }
                >
                  <View
                    style={[
                      styles.radioCircle,
                      formData.balakGender === 'Male' &&
                        styles.radioCircleSelected,
                    ]}
                  />
                  <Text style={styles.radioLabel}>Male</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.radioOption}
                  onPress={() =>
                    setFormData({ ...formData, balakGender: 'Female' })
                  }
                >
                  <View
                    style={[
                      styles.radioCircle,
                      formData.balakGender === 'Female' &&
                        styles.radioCircleSelected,
                    ]}
                  />
                  <Text style={styles.radioLabel}>Female</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Balak Sabha Duration */}
            <View style={styles.formGroup}>
              <Text style={styles.label}>Balak Sabha Duration *</Text>
              <TextInput
                style={styles.input}
                placeholder='e.g., "6 months" or "1 year"'
                placeholderTextColor={COLORS.placeholder}
                value={formData.sabhaDuration}
                onChangeText={text =>
                  setFormData({ ...formData, sabhaDuration: text })
                }
                editable={!isLoading}
              />
            </View>

            {/* Sabha Presence */}
            <View style={styles.formGroup}>
              <Text style={styles.label}>Sabha Presence *</Text>
              <View style={styles.radioGroup}>
                <TouchableOpacity
                  style={styles.radioOption}
                  onPress={() => setFormData({ ...formData, sabhaPresence: 'Regular' })}
                >
                  <View
                    style={[
                      styles.radioCircle,
                      formData.sabhaPresence === 'Regular' &&
                        styles.radioCircleSelected,
                    ]}
                  />
                  <Text style={styles.radioLabel}>Regular</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.radioOption}
                  onPress={() => setFormData({ ...formData, sabhaPresence: 'Irregular' })}
                >
                  <View
                    style={[
                      styles.radioCircle,
                      formData.sabhaPresence === 'Irregular' &&
                        styles.radioCircleSelected,
                    ]}
                  />
                  <Text style={styles.radioLabel}>Irregular</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Region */}
            <View style={styles.formGroup}>
              <Text style={styles.label}>Region *</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter region"
                placeholderTextColor={COLORS.placeholder}
                value={formData.balakRegion}
                onChangeText={text =>
                  setFormData({ ...formData, balakRegion: text })
                }
                editable={!isLoading}
              />
            </View>

            {/* Kshetra */}
            <View style={styles.formGroup}>
              <Text style={styles.label}>Kshetra *</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter kshetra"
                placeholderTextColor={COLORS.placeholder}
                value={formData.balakKshetra}
                onChangeText={text =>
                  setFormData({ ...formData, balakKshetra: text })
                }
                editable={!isLoading}
              />
            </View>

            {/* Area */}
            <View style={styles.formGroup}>
              <Text style={styles.label}>Area *</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter area"
                placeholderTextColor={COLORS.placeholder}
                value={formData.balakArea}
                onChangeText={text =>
                  setFormData({ ...formData, balakArea: text })
                }
                editable={!isLoading}
              />
            </View>

            {/* City */}
            <View style={styles.formGroup}>
              <Text style={styles.label}>City / Village *</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter city / village"
                placeholderTextColor={COLORS.placeholder}
                value={formData.balakCity}
                onChangeText={text =>
                  setFormData({ ...formData, balakCity: text })
                }
                editable={!isLoading}
              />
            </View>

            {/* State */}
            <View style={styles.formGroup}>
              <Text style={styles.label}>State *</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter state"
                placeholderTextColor={COLORS.placeholder}
                value={formData.balakState}
                onChangeText={text =>
                  setFormData({ ...formData, balakState: text })
                }
                editable={!isLoading}
              />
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
        ) : (
          <>
            {/* Volunteer Name */}
            <View style={styles.formGroup}>
              <Text style={styles.label}>Name *</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter name"
                placeholderTextColor={COLORS.placeholder}
                value={formData.volunteerName}
                onChangeText={text =>
                  setFormData({ ...formData, volunteerName: text })
                }
                editable={!isLoading}
              />
            </View>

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

            {/* Gender */}
            <View style={styles.formGroup}>
              <Text style={styles.label}>Gender *</Text>
              <View style={styles.radioGroup}>
                <TouchableOpacity
                  style={styles.radioOption}
                  onPress={() =>
                    setFormData({ ...formData, gender: 'Male' })
                  }
                >
                  <View
                    style={[
                      styles.radioCircle,
                      formData.gender === 'Male' &&
                        styles.radioCircleSelected,
                    ]}
                  />
                  <Text style={styles.radioLabel}>Male</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.radioOption}
                  onPress={() =>
                    setFormData({ ...formData, gender: 'Female' })
                  }
                >
                  <View
                    style={[
                      styles.radioCircle,
                      formData.gender === 'Female' &&
                        styles.radioCircleSelected,
                    ]}
                  />
                  <Text style={styles.radioLabel}>Female</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Region */}
            <View style={styles.formGroup}>
              <Text style={styles.label}>Region *</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter region"
                placeholderTextColor={COLORS.placeholder}
                value={formData.region}
                onChangeText={text =>
                  setFormData({ ...formData, region: text })
                }
                editable={!isLoading}
              />
            </View>

            {/* Kshetra */}
            <View style={styles.formGroup}>
              <Text style={styles.label}>Kshetra *</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter kshetra"
                placeholderTextColor={COLORS.placeholder}
                value={formData.kshetra}
                onChangeText={text =>
                  setFormData({ ...formData, kshetra: text })
                }
                editable={!isLoading}
              />
            </View>

            {/* Area */}
            <View style={styles.formGroup}>
              <Text style={styles.label}>Area *</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter area"
                placeholderTextColor={COLORS.placeholder}
                value={formData.area}
                onChangeText={text =>
                  setFormData({ ...formData, area: text })
                }
                editable={!isLoading}
              />
            </View>

            {/* City */}
            <View style={styles.formGroup}>
              <Text style={styles.label}>City / Village *</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter city / village"
                placeholderTextColor={COLORS.placeholder}
                value={formData.city}
                onChangeText={text =>
                  setFormData({ ...formData, city: text })
                }
                editable={!isLoading}
              />
            </View>

            {/* State */}
            <View style={styles.formGroup}>
              <Text style={styles.label}>State *</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter state"
                placeholderTextColor={COLORS.placeholder}
                value={formData.state}
                onChangeText={text =>
                  setFormData({ ...formData, state: text })
                }
                editable={!isLoading}
              />
            </View>

            {/* Sign Up Button */}
            <TouchableOpacity
              style={[styles.button, styles.primaryButton]}
              onPress={handleVolunteerSignup}
              disabled={isLoading}
            >
              <Text style={styles.buttonText}>Sign Up as Volunteer</Text>
            </TouchableOpacity>

            {/* Login Link */}
            <View style={styles.footer}>
              <Text style={styles.footerText}>Already have an account? </Text>
              <TouchableOpacity onPress={() => navigation.goBack()}>
                <Text style={styles.footerLink}>Login</Text>
              </TouchableOpacity>
            </View>
          </>
        )}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  scrollContent: {
    flex: 1,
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
  roleIntroContainer: {
    marginBottom: 24,
  },
  roleTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
  },
  roleSubtitle: {
    fontSize: 13,
    color: COLORS.placeholder,
  },
  roleCardsContainer: {
    gap: 16,
  },
  roleCard: {
    borderRadius: 12,
    padding: 16,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: Platform.OS === 'ios' ? '#000' : undefined,
    shadowOffset: Platform.OS === 'ios' ? { width: 0, height: 2 } : undefined,
    shadowOpacity: Platform.OS === 'ios' ? 0.08 : 0,
    shadowRadius: Platform.OS === 'ios' ? 4 : 0,
    elevation: Platform.OS === 'android' ? 2 : 0,
  },
  roleCardPrimary: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  roleIconContainer: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  roleIconContainerSecondary: {
    backgroundColor: COLORS.inputBackground,
  },
  roleTextContainer: {
    flex: 1,
  },
  roleCardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
  },
  roleCardDescription: {
    fontSize: 13,
    color: COLORS.placeholder,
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
