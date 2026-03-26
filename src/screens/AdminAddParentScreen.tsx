import React, { useMemo, useState } from 'react';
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
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import DateTimePicker, {
  DateTimePickerEvent,
} from '@react-native-community/datetimepicker';

import { COLORS } from '../theme/colors';
import { TYPOGRAPHY } from '../theme/typography';
import { authService } from '../services/authService';
import { storageService } from '../services/storageService';

type Step = 'parent' | 'balak';

interface FormData {
  // Parent
  parentName: string;
  email: string;
  password: string;
  confirmPassword: string;
  occupation: string;
  contactNumber: string;
  satsangStatus: 'satsangi' | 'gunbhavi';

  // Balak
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

export const AdminAddParentScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const [step, setStep] = useState<Step>('parent');
  const [loading, setLoading] = useState(false);
  const [isBirthDatePickerOpen, setIsBirthDatePickerOpen] = useState(false);
  const [birthDateValue, setBirthDateValue] = useState<Date | undefined>(undefined);
  const [form, setForm] = useState<FormData>({
    parentName: '',
    email: '',
    password: '',
    confirmPassword: '',
    occupation: '',
    contactNumber: '',
    satsangStatus: 'satsangi',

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
  });

  const title = useMemo(() => (step === 'parent' ? 'Add New Parent' : 'Balak Information'), [step]);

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
    const unit: 'month' | 'year' = unitRaw.startsWith('y') ? 'year' : 'month';

    return { value, unit };
  };

  const openBirthDatePicker = () => {
    const parsed = form.birthDate ? parseDDMMYYYY(form.birthDate) : null;
    setBirthDateValue(parsed ?? new Date());
    setIsBirthDatePickerOpen(true);
  };

  const handleBirthDateChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    if (event.type === 'dismissed') {
      setIsBirthDatePickerOpen(false);
      return;
    }
    if (!selectedDate) return;
    const calculatedAge = calculateAgeFromBirthDate(selectedDate);
    setBirthDateValue(selectedDate);
    setForm((prev) => ({
      ...prev,
      birthDate: formatDDMMYYYY(selectedDate),
      age: String(calculatedAge),
    }));
    setIsBirthDatePickerOpen(false);
  };

  const validateParent = () => {
    if (!form.parentName.trim()) return 'Please enter parent name';
    if (!form.email.trim()) return 'Please enter email address';
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(form.email.trim())) return 'Please enter a valid email address';
    if (!form.password.trim()) return 'Please enter password';
    if (form.password.length < 6) return 'Password should be at least 6 characters';
    if (form.password !== form.confirmPassword) return 'Passwords do not match';
    if (!form.occupation.trim()) return 'Please enter occupation';
    if (!form.contactNumber.trim()) return 'Please enter contact number';
    const phone = form.contactNumber.replace(/\D/g, '');
    if (phone.length !== 10) return 'Please enter a valid 10-digit phone number';
    return '';
  };

  const validateBalak = () => {
    if (!form.balakFullName.trim()) return 'Please enter balak full name';
    if (!form.standard.trim()) return 'Please enter standard';
    if (!form.birthDate.trim()) return 'Please enter birth date';
    if (!form.age.trim() || Number.isNaN(Number(form.age))) return 'Please enter valid age';
    if (!form.balakGender.trim()) return 'Please select gender';
    const parsedDuration = parseSabhaDuration(form.sabhaDuration);
    if (!parsedDuration) {
      return 'Please enter balak sabha duration in months or years (e.g., "6 months" or "1 year")';
    }
    if (!form.sabhaPresence) return 'Please select sabha presence (Regular/Irregular)';
    if (!form.balakRegion.trim()) return 'Please enter region';
    if (!form.balakKshetra.trim()) return 'Please enter kshetra';
    if (!form.balakArea.trim()) return 'Please enter area';
    if (!form.balakCity.trim()) return 'Please enter city';
    if (!form.balakState.trim()) return 'Please enter state';
    return '';
  };

  const handleNext = () => {
    const msg = validateParent();
    if (msg) {
      Alert.alert('Error', msg);
      return;
    }
    setStep('balak');
  };

  const handleCreate = async () => {
    const msg1 = validateParent();
    if (msg1) {
      Alert.alert('Error', msg1);
      setStep('parent');
      return;
    }
    const msg2 = validateBalak();
    if (msg2) {
      Alert.alert('Error', msg2);
      return;
    }

    try {
      setLoading(true);
      const { userId } = await authService.signupParentWithoutSwitchingSession(
        form.email.trim(),
        form.password,
        {
          parentName: form.parentName.trim(),
          occupation: form.occupation.trim(),
          contactNumber: form.contactNumber.replace(/\D/g, ''),
          satsangStatus: form.satsangStatus,
        },
      );

      const parsedDuration = parseSabhaDuration(form.sabhaDuration);
      await storageService.addBalakProfile(userId, {
        fullName: form.balakFullName.trim(),
        standard: form.standard.trim(),
        birthDate: form.birthDate.trim(),
        age: parseInt(form.age, 10),
        sabhaDurationValue: parsedDuration?.value,
        sabhaDurationUnit: parsedDuration?.unit,
        sabhaPresence: form.sabhaPresence,
        gender: form.balakGender.trim(),
        region: form.balakRegion.trim(),
        kshetra: form.balakKshetra.trim(),
        area: form.balakArea.trim(),
        city: form.balakCity.trim(),
        state: form.balakState.trim(),
      });

      Alert.alert('Success', 'Parent + Balak created successfully!', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to create parent');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => (step === 'balak' ? setStep('parent') : navigation.goBack())}
          disabled={loading}
        >
          <MaterialIcons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.title}>{title}</Text>
        <View style={{ width: 24 }} />
      </View>

      {loading ? (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Saving...</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.content}>
            {step === 'parent' ? (
              <>
                <View style={styles.formGroup}>
                  <Text style={styles.label}>Name of Responsible Parent *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter parent name"
                    placeholderTextColor={COLORS.placeholder}
                    value={form.parentName}
                    onChangeText={(t) => setForm((p) => ({ ...p, parentName: t }))}
                    editable={!loading}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.label}>Occupation *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter occupation"
                    placeholderTextColor={COLORS.placeholder}
                    value={form.occupation}
                    onChangeText={(t) => setForm((p) => ({ ...p, occupation: t }))}
                    editable={!loading}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.label}>Contact Number *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter 10-digit phone number"
                    placeholderTextColor={COLORS.placeholder}
                    value={form.contactNumber}
                    onChangeText={(t) => setForm((p) => ({ ...p, contactNumber: t }))}
                    keyboardType="phone-pad"
                    maxLength={10}
                    editable={!loading}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.label}>Email Address *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter email address"
                    placeholderTextColor={COLORS.placeholder}
                    value={form.email}
                    onChangeText={(t) => setForm((p) => ({ ...p, email: t }))}
                    keyboardType="email-address"
                    editable={!loading}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.label}>Password *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter password (min 6 characters)"
                    placeholderTextColor={COLORS.placeholder}
                    value={form.password}
                    onChangeText={(t) => setForm((p) => ({ ...p, password: t }))}
                    secureTextEntry
                    editable={!loading}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.label}>Confirm Password *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Re-enter password"
                    placeholderTextColor={COLORS.placeholder}
                    value={form.confirmPassword}
                    onChangeText={(t) => setForm((p) => ({ ...p, confirmPassword: t }))}
                    secureTextEntry
                    editable={!loading}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.label}>Satsang Status *</Text>
                  <View style={styles.radioGroup}>
                    <TouchableOpacity
                      style={styles.radioOption}
                      onPress={() => setForm((p) => ({ ...p, satsangStatus: 'satsangi' }))}
                      disabled={loading}
                    >
                      <View
                        style={[
                          styles.radioCircle,
                          form.satsangStatus === 'satsangi' &&
                            styles.radioCircleSelected,
                        ]}
                      />
                      <Text style={styles.radioLabel}>Satsangi</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.radioOption}
                      onPress={() => setForm((p) => ({ ...p, satsangStatus: 'gunbhavi' }))}
                      disabled={loading}
                    >
                      <View
                        style={[
                          styles.radioCircle,
                          form.satsangStatus === 'gunbhavi' &&
                            styles.radioCircleSelected,
                        ]}
                      />
                      <Text style={styles.radioLabel}>Gunbhavi</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <TouchableOpacity
                  style={[styles.button, styles.primaryButton]}
                  onPress={handleNext}
                  disabled={loading}
                >
                  <Text style={styles.buttonText}>Next: Balak Information</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <View style={styles.formGroup}>
                  <Text style={styles.label}>Full Name of Balak *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter balak full name"
                    placeholderTextColor={COLORS.placeholder}
                    value={form.balakFullName}
                    onChangeText={(t) => setForm((p) => ({ ...p, balakFullName: t }))}
                    editable={!loading}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.label}>Standard/Grade *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g., 1st, 5th, 10th"
                    placeholderTextColor={COLORS.placeholder}
                    value={form.standard}
                    onChangeText={(t) => setForm((p) => ({ ...p, standard: t }))}
                    editable={!loading}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.label}>Birth Date *</Text>
                  <TouchableOpacity
                    activeOpacity={0.9}
                    onPress={() => {
                      if (loading) return;
                      openBirthDatePicker();
                    }}
                    disabled={loading}
                  >
                    <TextInput
                      style={styles.input}
                      placeholder="DD/MM/YYYY"
                      placeholderTextColor={COLORS.placeholder}
                      value={form.birthDate}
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

                <View style={styles.formGroup}>
                  <Text style={styles.label}>Age *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Auto-calculated from birth date"
                    placeholderTextColor={COLORS.placeholder}
                    value={form.age}
                    editable={false}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.label}>Gender *</Text>
                  <View style={styles.radioGroup}>
                    <TouchableOpacity
                      style={styles.radioOption}
                      onPress={() => setForm((p) => ({ ...p, balakGender: 'Male' }))}
                      disabled={loading}
                    >
                      <View
                        style={[
                          styles.radioCircle,
                          form.balakGender === 'Male' && styles.radioCircleSelected,
                        ]}
                      />
                      <Text style={styles.radioLabel}>Male</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.radioOption}
                      onPress={() => setForm((p) => ({ ...p, balakGender: 'Female' }))}
                      disabled={loading}
                    >
                      <View
                        style={[
                          styles.radioCircle,
                          form.balakGender === 'Female' && styles.radioCircleSelected,
                        ]}
                      />
                      <Text style={styles.radioLabel}>Female</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.label}>Balak Sabha Duration *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder='e.g., "6 months" or "1 year"'
                    placeholderTextColor={COLORS.placeholder}
                    value={form.sabhaDuration}
                    onChangeText={(t) => setForm((p) => ({ ...p, sabhaDuration: t }))}
                    editable={!loading}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.label}>Sabha Presence *</Text>
                  <View style={styles.radioGroup}>
                    <TouchableOpacity
                      style={styles.radioOption}
                      onPress={() => setForm((p) => ({ ...p, sabhaPresence: 'Regular' }))}
                      disabled={loading}
                    >
                      <View
                        style={[
                          styles.radioCircle,
                          form.sabhaPresence === 'Regular' &&
                            styles.radioCircleSelected,
                        ]}
                      />
                      <Text style={styles.radioLabel}>Regular</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.radioOption}
                      onPress={() => setForm((p) => ({ ...p, sabhaPresence: 'Irregular' }))}
                      disabled={loading}
                    >
                      <View
                        style={[
                          styles.radioCircle,
                          form.sabhaPresence === 'Irregular' &&
                            styles.radioCircleSelected,
                        ]}
                      />
                      <Text style={styles.radioLabel}>Irregular</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.label}>Region *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter region"
                    placeholderTextColor={COLORS.placeholder}
                    value={form.balakRegion}
                    onChangeText={(t) => setForm((p) => ({ ...p, balakRegion: t }))}
                    editable={!loading}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.label}>Kshetra *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter kshetra"
                    placeholderTextColor={COLORS.placeholder}
                    value={form.balakKshetra}
                    onChangeText={(t) => setForm((p) => ({ ...p, balakKshetra: t }))}
                    editable={!loading}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.label}>Area *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter area"
                    placeholderTextColor={COLORS.placeholder}
                    value={form.balakArea}
                    onChangeText={(t) => setForm((p) => ({ ...p, balakArea: t }))}
                    editable={!loading}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.label}>City / Village *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter city / village"
                    placeholderTextColor={COLORS.placeholder}
                    value={form.balakCity}
                    onChangeText={(t) => setForm((p) => ({ ...p, balakCity: t }))}
                    editable={!loading}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.label}>State *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter state"
                    placeholderTextColor={COLORS.placeholder}
                    value={form.balakState}
                    onChangeText={(t) => setForm((p) => ({ ...p, balakState: t }))}
                    editable={!loading}
                  />
                </View>

                <TouchableOpacity
                  style={[styles.button, styles.primaryButton]}
                  onPress={handleCreate}
                  disabled={loading}
                >
                  <Text style={styles.buttonText}>Create Account</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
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
  scrollContent: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  formGroup: {
    marginBottom: 18,
  },
  label: {
    fontSize: 13,
    color: COLORS.text,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    width: '100%',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    fontSize: 14,
    color: COLORS.text,
  },
  radioGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 24,
  },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
  },
  radioCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  radioCircleSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary,
  },
  radioLabel: {
    fontSize: 14,
    color: COLORS.text,
    fontWeight: '500',
  },
  button: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.white,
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
});

