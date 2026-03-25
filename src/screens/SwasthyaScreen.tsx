import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Alert,
  Animated,
  TouchableOpacity,
} from 'react-native';
import { COLORS } from '../theme/colors';
import { TYPOGRAPHY } from '../theme/typography';
import { AppHeader } from '../components/AppHeader';
import { KPICategoryCard } from '../components/KPICategoryCard';
import { saveMonthlyReport, getCurrentMonthKey } from '../utils/storage';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {
  loadSwasthyaKPICategories,
  loadAssignedSwasthyaKPICategories,
  SwasthyaKPICategory,
  saveDailySwasthyaReport,
  saveVolunteerDailySwasthyaReport,
  getDailySwasthyaReports,
  DailySwasthyaReport,
} from '../services/firestoreService';
import { useAuth } from '../context/AuthContext';
import { useNavigation, useRoute } from '@react-navigation/native';

interface Answer {
  score: number | null;
  comment: string;
  observation: string;
}

interface KPICategory {
  id: string;
  title: string;
  emoji: string;
  questions: any[];
  mainCategoryId?: string;
  mainCategoryTitle?: string;
}

export const SwasthyaScreen: React.FC = () => {
  const { currentUser, parentData } = useAuth();
  const navigation = useNavigation();
  const route = useRoute<any>();
  const targetParentId: string | undefined = route?.params?.parentId;
  const targetParentName: string | undefined = route?.params?.parentName;
  const showBackButton: boolean = !!route?.params?.showBackButton;
  const isVolunteerView = !!targetParentId && targetParentId !== currentUser?.uid;
  const effectiveParentId = targetParentId || currentUser?.uid || parentData?.uid;
  const [kpiCategories, setKpiCategories] = useState<KPICategory[]>([]);
  const [categoryData, setCategoryData] = useState<Record<string, Record<number, Answer>>>({});
  const [loading, setLoading] = useState(false);
  const [loadingQuestions, setLoadingQuestions] = useState(true);
  const [recentReports, setRecentReports] = useState<DailySwasthyaReport[]>([]);
  const saveButtonOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoadingQuestions(true);
        console.log('Fetching Swasthya categories...');
        const shouldFilterToAssignments =
          parentData?.role === 'parent' || parentData?.role === 'volunteer';

        const data: SwasthyaKPICategory[] =
          shouldFilterToAssignments && effectiveParentId
            ? await loadAssignedSwasthyaKPICategories(effectiveParentId)
            : await loadSwasthyaKPICategories();
        console.log('Swasthya categories loaded:', data);

        if (data.length === 0) {
          Alert.alert(
            'No Data',
            'No Swasthya categories found. Please check if "Swasthya" main category exists in Firestore.',
          );
        }

        const mapped: KPICategory[] = data.map((item) => ({
          id: item.id,
          title: item.title,
          emoji: item.emoji,
          questions: item.questions,
          mainCategoryId: item.mainCategoryId,
          mainCategoryTitle: item.mainCategoryTitle,
        }));
        setKpiCategories(mapped);

        const parentId = targetParentId || currentUser?.uid || parentData?.uid;
        if (parentId) {
          try {
            const reports = await getDailySwasthyaReports(parentId);
            console.log('Recent Swasthya reports loaded:', reports);
            setRecentReports(reports.slice(0, 3));
          } catch (error) {
            console.error('Error fetching recent Swasthya reports:', error);
          }
        }
      } catch (error) {
        console.error('Error loading Swasthya categories:', error);
        Alert.alert('Error', 'Failed to load Swasthya categories from database.');
      } finally {
        setLoadingQuestions(false);
      }
    };

    fetchData();
  }, [currentUser?.uid, parentData?.uid, targetParentId]);

  const handleCategoryDataChange = (categoryTitle: string, answers: Record<number, Answer>) => {
    setCategoryData((prev) => ({
      ...prev,
      [categoryTitle]: answers,
    }));
  };

  const calculateTotalScore = () => {
    let total = 0;
    Object.values(categoryData).forEach((answers) => {
      Object.values(answers).forEach((answer) => {
        total += answer.score || 0;
      });
    });
    return total;
  };

  const calculateMaxScore = () => {
    let total = 0;
    kpiCategories.forEach((category) => {
      total += category.questions.length * 10;
    });
    return total;
  };

  const getCurrentDateKey = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const handleSaveReport = async () => {
    if (!effectiveParentId) {
      Alert.alert('Error', 'Unable to save report. Parent not available.');
      return;
    }

    if (!kpiCategories.length) {
      Alert.alert(
        'No Assigned Questions',
        'Your KPI assignment does not include any Swasthya questions to submit.',
      );
      return;
    }

    let totalAnswered = 0;
    let totalQuestions = 0;

    kpiCategories.forEach((category) => {
      totalQuestions += category.questions.length;
      if (categoryData[category.title]) {
        totalAnswered += Object.keys(categoryData[category.title]).length;
      }
    });

    if (totalAnswered < totalQuestions) {
      Alert.alert(
        'Incomplete Assessment',
        `Please answer all questions (${totalAnswered}/${totalQuestions} answered)`,
        [{ text: 'OK' }],
      );
      return;
    }

    setLoading(true);
    Animated.sequence([
      Animated.timing(saveButtonOpacity, {
        toValue: 0.6,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(saveButtonOpacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();

    const monthKey = getCurrentMonthKey();
    const dateKey = getCurrentDateKey();
    const mainCategoryId = kpiCategories[0]?.mainCategoryId || 'swasthya';
    const mainCategoryTitle = kpiCategories[0]?.mainCategoryTitle || 'Swasthya';
    const reportData = {
      date: new Date().toISOString(),
      month: monthKey,
      totalScore: calculateTotalScore(),
      maxScore: calculateMaxScore(),
      categoryData: categoryData,
    };

    console.log('Attempting to save Swasthya report:', {
      parentId: effectiveParentId,
      dateKey,
      mainCategoryId,
      mainCategoryTitle,
      totalScore: reportData.totalScore,
    });

    // Save monthly summary locally only for logged-in parent
    const success = isVolunteerView ? true : await saveMonthlyReport(monthKey, reportData);
    console.log('Local monthly Swasthya report saved:', success);

    try {
      console.log('Saving to Firestore collection: swasthyaDailyReports');
      const payload = {
        mainCategoryId,
        mainCategoryTitle,
        totalScore: reportData.totalScore,
        maxScore: reportData.maxScore,
        categoryData: reportData.categoryData,
        submittedBy: {
          uid: currentUser?.uid || '',
          role: (isVolunteerView ? 'volunteer' : 'parent') as 'volunteer' | 'parent',
        },
        submittedAt: Date.now(),
      };

      if (isVolunteerView) {
        const volunteerId = currentUser?.uid;
        if (!volunteerId) {
          Alert.alert('Error', 'Unable to save. Volunteer not logged in.');
          return;
        }
        await saveVolunteerDailySwasthyaReport(
          volunteerId,
          effectiveParentId,
          dateKey,
          payload,
        );
      } else {
        await saveDailySwasthyaReport(effectiveParentId, dateKey, payload);
      }
      console.log('Swasthya report saved successfully to Firestore');
    } catch (error) {
      console.error('Error saving daily Swasthya report:', error);
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('permission-denied')) {
        Alert.alert(
          'Firestore Permission Denied',
          isVolunteerView
            ? 'Firestore rules are blocking this write. Allow: users/{uid}/parents/{parentId}/swasthyaDailyReports/* for volunteer, or users/{uid}/swasthyaDailyReports/* for parent.'
            : 'Firestore rules are blocking this write. Update Firestore Rules to allow: users/{uid}/swasthyaDailyReports/* for the logged-in user.',
        );
      } else {
        Alert.alert('Firestore Error', `Failed to save to Firestore: ${msg}`);
      }
    }
    setLoading(false);
    if (success) {
      Alert.alert(
        'Report Saved',
        `Assessment report saved for ${monthKey}.\nTotal Score: ${reportData.totalScore}/${reportData.maxScore}`,
        [{ text: 'OK' }],
      );
    } else {
      Alert.alert('Error', 'Failed to save report', [{ text: 'OK' }]);
    }
  };

  const totalScore = calculateTotalScore();
  const maxScore = calculateMaxScore();
  const percentage = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0;

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader
        title={isVolunteerView ? `Swasthya - ${targetParentName || 'Parent'}` : 'Swasthya'}
        showLogout={true}
        showBackButton={showBackButton}
        onPressBack={() => (navigation as any).goBack()}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {!isVolunteerView && recentReports.length > 0 && (
          <TouchableOpacity
            style={styles.recentReportsSection}
            onPress={() =>
              (navigation as any).navigate('Reports', {
                initialCategory: 'swasthya',
              })
            }
            activeOpacity={0.8}
          >
            <View style={styles.recentReportsHeader}>
              <Text style={styles.recentReportsTitle}>📊 Your Recent Swasthya Reports</Text>
              <MaterialIcons name="chevron-right" size={20} color={COLORS.primary} />
            </View>
            <Text style={styles.recentReportsSubtext}>
              Latest: {recentReports[0].totalScore}/{recentReports[0].maxScore} (
              {Math.round(
                (recentReports[0].totalScore / recentReports[0].maxScore) * 100,
              )}
              %)
            </Text>
          </TouchableOpacity>
        )}

        {/* <View style={styles.progressSection}>
          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                { width: `${percentage}%` },
              ]}
            />
          </View>
          <Text style={styles.progressText}>
            Overall Score: {totalScore} / {maxScore} ({percentage}%)
          </Text>
        </View> */}

        <View style={styles.categoriesSection}>
          {loadingQuestions && kpiCategories.length === 0 ? (
            <Text style={styles.loadingText}>Loading Swasthya categories...</Text>
          ) : null}
          {kpiCategories.map((category) => (
            <KPICategoryCard
              key={category.id}
              title={category.title}
              emoji={category.emoji}
              questions={category.questions}
              onDataChange={handleCategoryDataChange}
              initialData={categoryData[category.title] || {}}
            />
          ))}
        </View>

        <Animated.View
          style={[styles.saveButtonContainer, { opacity: saveButtonOpacity }]}
        >
          <TouchableOpacity
            style={[styles.saveButton, loading && styles.saveButtonDisabled]}
            onPress={handleSaveReport}
            disabled={loading}
            activeOpacity={0.8}
          >
            <Text style={styles.saveButtonText}>
              {loading ? 'Saving...' : 'Save'}
            </Text>
          </TouchableOpacity>
        </Animated.View>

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
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  infoBanner: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  infoBannerText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textLight,
    textAlign: 'center',
    fontWeight: '500',
  },
  progressSection: {
    marginBottom: 24,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 16,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  progressBar: {
    width: '100%',
    height: 12,
    backgroundColor: COLORS.border,
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: 12,
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 6,
  },
  progressText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.text,
    textAlign: 'center',
    fontWeight: '600',
  },
  categoriesSection: {
    marginBottom: 24,
  },
  loadingText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textLight,
    marginBottom: 12,
    textAlign: 'center',
  },
  saveButtonContainer: {
    marginBottom: 16,
  },
  saveButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  saveButtonDisabled: {
    opacity: 0.7,
  },
  saveButtonIcon: {
    marginRight: 8,
  },
  saveButtonText: {
    ...TYPOGRAPHY.buttonText,
  },
  bottomSpacing: {
    height: 20,
  },
  recentReportsSection: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  recentReportsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  recentReportsTitle: {
    ...TYPOGRAPHY.heading4,
    color: COLORS.primary,
    fontWeight: '600',
  },
  recentReportsSubtext: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textLight,
  },
});

