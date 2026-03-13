import AsyncStorage from '@react-native-async-storage/async-storage';

interface MonthlyReport {
  date: string;
  month: string;
  totalScore: number;
  maxScore: number;
  categoryData: Record<string, any>;
}

interface UserProfile {
  name: string;
  age: string;
  [key: string]: any;
}

const STORAGE_KEYS = {
  MONTHLY_REPORTS: 'sanskar_monthly_reports',
  USER_PROFILE: 'sanskar_user_profile',
  KPI_DATA: 'sanskar_kpi_data_',
};

/**
 * Save monthly KPI assessment report
 * @param {string} monthKey - Format: 'YYYY-MM'
 * @param {object} reportData - Full assessment data for the month
 */
export const saveMonthlyReport = async (
  monthKey: string,
  reportData: MonthlyReport
): Promise<boolean> => {
  try {
    const reports = await AsyncStorage.getItem(STORAGE_KEYS.MONTHLY_REPORTS);
    const parsed: Record<string, MonthlyReport> = reports ? JSON.parse(reports) : {};
    parsed[monthKey] = reportData;
    await AsyncStorage.setItem(
      STORAGE_KEYS.MONTHLY_REPORTS,
      JSON.stringify(parsed)
    );
    return true;
  } catch (error) {
    console.error('Error saving monthly report:', error);
    return false;
  }
};

/**
 * Get monthly KPI assessment report
 * @param {string} monthKey - Format: 'YYYY-MM'
 */
export const getMonthlyReport = async (
  monthKey: string
): Promise<MonthlyReport | null> => {
  try {
    const reports = await AsyncStorage.getItem(STORAGE_KEYS.MONTHLY_REPORTS);
    if (reports) {
      const parsed: Record<string, MonthlyReport> = JSON.parse(reports);
      return parsed[monthKey] || null;
    }
    return null;
  } catch (error) {
    console.error('Error retrieving monthly report:', error);
    return null;
  }
};

/**
 * Get all monthly reports
 */
export const getAllReports = async (): Promise<Record<string, MonthlyReport>> => {
  try {
    const reports = await AsyncStorage.getItem(STORAGE_KEYS.MONTHLY_REPORTS);
    return reports ? JSON.parse(reports) : {};
  } catch (error) {
    console.error('Error retrieving all reports:', error);
    return {};
  }
};

/**
 * Save user profile data
 */
export const saveUserProfile = async (profileData: UserProfile): Promise<boolean> => {
  try {
    await AsyncStorage.setItem(
      STORAGE_KEYS.USER_PROFILE,
      JSON.stringify(profileData)
    );
    return true;
  } catch (error) {
    console.error('Error saving user profile:', error);
    return false;
  }
};

/**
 * Get user profile data
 */
export const getUserProfile = async (): Promise<UserProfile | null> => {
  try {
    const profile = await AsyncStorage.getItem(STORAGE_KEYS.USER_PROFILE);
    return profile ? JSON.parse(profile) : null;
  } catch (error) {
    console.error('Error retrieving user profile:', error);
    return null;
  }
};

/**
 * Clear all stored data
 */
export const clearAllData = async (): Promise<boolean> => {
  try {
    await AsyncStorage.multiRemove([
      STORAGE_KEYS.MONTHLY_REPORTS,
      STORAGE_KEYS.USER_PROFILE,
    ]);
    return true;
  } catch (error) {
    console.error('Error clearing data:', error);
    return false;
  }
};

/**
 * Get current month in YYYY-MM format
 */
export const getCurrentMonthKey = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
};
