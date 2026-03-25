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
  StyleSheet,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { COLORS } from '../theme/colors';
import { authService } from '../services/authService';

interface FormData {
  volunteerName: string;
  email: string;
  password: string;
  confirmPassword: string;
  occupation: string;
  contactNumber: string;
  gender: string;
  region: string;
  kshetra: string;
  area: string;
  city: string;
  state: string;
}

export const AddNewVolunteerScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const [formData, setFormData] = useState<FormData>({
    volunteerName: '',
    email: '',
    password: '',
    confirmPassword: '',
    occupation: '',
    contactNumber: '',
    gender: '',
    region: '',
    kshetra: '',
    area: '',
    city: '',
    state: '',
  });
  const [isLoading, setIsLoading] = useState(false);

  const validate = (): boolean => {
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

  const handleCreate = async () => {
    if (!validate()) return;
    setIsLoading(true);
    try {
      await authService.signupVolunteerWithoutSwitchingSession(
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

      setIsLoading(false);
      Alert.alert(
        'Success',
        'Volunteer account created successfully!',
        [{ text: 'OK', onPress: () => navigation.goBack() }],
      );
    } catch (error: any) {
      setIsLoading(false);
      Alert.alert('Error', error?.message || 'Failed to create volunteer');
    }
  };

  if (isLoading) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Creating volunteer account...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <MaterialIcons name="arrow-back" size={24} color={COLORS.primary} />
        </TouchableOpacity>
        <Text style={styles.title}>Add New Volunteer</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        style={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.content}>
          {/* Volunteer Name */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter name"
              placeholderTextColor={COLORS.placeholder}
              value={formData.volunteerName}
              onChangeText={(text) => setFormData({ ...formData, volunteerName: text })}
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
              onChangeText={(text) => setFormData({ ...formData, email: text })}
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
              onChangeText={(text) => setFormData({ ...formData, password: text })}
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
              onChangeText={(text) => setFormData({ ...formData, confirmPassword: text })}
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
              onChangeText={(text) => setFormData({ ...formData, occupation: text })}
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
              onChangeText={(text) => setFormData({ ...formData, contactNumber: text })}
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
                onPress={() => setFormData({ ...formData, gender: 'Male' })}
              >
                <View
                  style={[
                    styles.radioCircle,
                    formData.gender === 'Male' && styles.radioCircleSelected,
                  ]}
                />
                <Text style={styles.radioLabel}>Male</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.radioOption}
                onPress={() => setFormData({ ...formData, gender: 'Female' })}
              >
                <View
                  style={[
                    styles.radioCircle,
                    formData.gender === 'Female' && styles.radioCircleSelected,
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
              onChangeText={(text) => setFormData({ ...formData, region: text })}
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
              onChangeText={(text) => setFormData({ ...formData, kshetra: text })}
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
              onChangeText={(text) => setFormData({ ...formData, area: text })}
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
              onChangeText={(text) => setFormData({ ...formData, city: text })}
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
              onChangeText={(text) => setFormData({ ...formData, state: text })}
              editable={!isLoading}
            />
          </View>

          <TouchableOpacity
            style={[styles.button, styles.primaryButton]}
            onPress={handleCreate}
            disabled={isLoading}
          >
            <Text style={styles.buttonText}>Create Volunteer</Text>
          </TouchableOpacity>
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
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.white,
  },
});

