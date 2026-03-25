import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  FlatList,
  Alert,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useNavigation, useRoute } from '@react-navigation/native';

import { AppHeader } from '../components/AppHeader';
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../theme/colors';
import { TYPOGRAPHY } from '../theme/typography';
import {
  getVolunteerDailySanskarReports,
  getVolunteerDailyShikhanReports,
  getVolunteerDailySwasthyaReports,
  DailySanskarReport,
  DailyShikhanReport,
  DailySwasthyaReport,
} from '../services/firestoreService';

type ReportCategoryKey = 'sanskar' | 'shikshan' | 'swasthya';
type AnyDailyReport = DailySanskarReport | DailyShikhanReport | DailySwasthyaReport;

interface ReportCardProps {
  report: AnyDailyReport;
  onPress: (report: AnyDailyReport) => void;
}

const ReportCard: React.FC<ReportCardProps> = ({ report, onPress }) => {
  const percentage = report.maxScore > 0 ? Math.round((report.totalScore / report.maxScore) * 100) : 0;
  const dateObj = new Date(report.dateKey + 'T00:00:00');
  const formattedDate = dateObj.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  return (
    <TouchableOpacity style={styles.reportCard} onPress={() => onPress(report)} activeOpacity={0.7}>
      <View style={styles.reportCardHeader}>
        <Text style={styles.reportCardDate}>{formattedDate}</Text>
        <View
          style={[
            styles.scorePercentageBadge,
            { backgroundColor: percentage >= 80 ? '#4CAF50' : percentage >= 60 ? '#FFC107' : '#F44336' },
          ]}
        >
          <Text style={styles.scorePercentageText}>{percentage}%</Text>
        </View>
      </View>

      <View style={styles.reportCardContent}>
        <View style={styles.reportScoreRow}>
          <Text style={styles.reportScoreLabel}>Score:</Text>
          <Text style={styles.reportScoreValue}>
            {report.totalScore} / {report.maxScore}
          </Text>
        </View>

        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${percentage}%` }]} />
        </View>
      </View>
    </TouchableOpacity>
  );
};

export const VolunteerParentReportsTabScreen: React.FC = () => {
  const route = useRoute<any>();
  const navigation = useNavigation();
  const { currentUser } = useAuth();

  const parentId: string | undefined = route?.params?.parentId;
  const parentName: string | undefined = route?.params?.parentName;
  const showBackButton: boolean = !!route?.params?.showBackButton;

  const [selectedCategory, setSelectedCategory] = useState<ReportCategoryKey>('sanskar');
  const [reportsByCategory, setReportsByCategory] = useState<Record<ReportCategoryKey, AnyDailyReport[]>>({
    sanskar: [],
    shikshan: [],
    swasthya: [],
  });
  const [loading, setLoading] = useState(true);
  const [selectedReport, setSelectedReport] = useState<AnyDailyReport | null>(null);

  useEffect(() => {
    fetchReports();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parentId, currentUser?.uid]);

  const fetchReports = async () => {
    if (!parentId) {
      Alert.alert('Error', 'Parent information missing.');
      return;
    }
    const volunteerId = currentUser?.uid;
    if (!volunteerId) {
      Alert.alert('Error', 'Volunteer not logged in.');
      return;
    }

    try {
      setLoading(true);
      const [sanskarReports, shikshanReports, swasthyaReports] = await Promise.all([
        getVolunteerDailySanskarReports(volunteerId, parentId),
        getVolunteerDailyShikhanReports(volunteerId, parentId),
        getVolunteerDailySwasthyaReports(volunteerId, parentId),
      ]);

      const next: Record<ReportCategoryKey, AnyDailyReport[]> = {
        sanskar: sanskarReports,
        shikshan: shikshanReports,
        swasthya: swasthyaReports,
      };
      setReportsByCategory(next);

      const currentList = next[selectedCategory];
      if (currentList.length > 0) {
        setSelectedReport(currentList[0]);
      } else {
        const fallbackOrder: ReportCategoryKey[] = ['sanskar', 'shikshan', 'swasthya'];
        const fallback = fallbackOrder.find((key) => next[key].length > 0);
        if (fallback) {
          setSelectedCategory(fallback);
          setSelectedReport(next[fallback][0]);
        } else {
          setSelectedReport(null);
        }
      }
    } catch (error) {
      console.error('Error fetching parent reports (volunteer):', error);
      Alert.alert('Error', 'Failed to load reports. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const reports = reportsByCategory[selectedCategory] || [];

  useEffect(() => {
    const list = reportsByCategory[selectedCategory] || [];
    setSelectedReport(list.length > 0 ? list[0] : null);
  }, [selectedCategory, reportsByCategory]);

  const chartData = useMemo(() => {
    const recentReports = [...reports].reverse().slice(0, 7);
    return {
      labels: recentReports.map((r) => {
        const date = new Date(r.dateKey + 'T00:00:00');
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      }),
      data: recentReports.map((r) => (r.maxScore > 0 ? Math.round((r.totalScore / r.maxScore) * 100) : 0)),
    };
  }, [reports]);

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <AppHeader
          title={`Reports - ${parentName || 'Parent'}`}
          showLogout={true}
          showBackButton={showBackButton}
          onPressBack={() => (navigation as any).goBack()}
        />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading reports...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader
        title={`Reports - ${parentName || 'Parent'}`}
        showLogout={true}
        showBackButton={showBackButton}
        onPressBack={() => (navigation as any).goBack()}
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.categoryToggle}>
          {(['sanskar', 'shikshan', 'swasthya'] as ReportCategoryKey[]).map((key) => (
            <TouchableOpacity
              key={key}
              style={[
                styles.categoryToggleButton,
                selectedCategory === key && styles.categoryToggleButtonActive,
              ]}
              onPress={() => setSelectedCategory(key)}
              activeOpacity={0.85}
            >
              <Text
                style={[
                  styles.categoryToggleText,
                  selectedCategory === key && styles.categoryToggleTextActive,
                ]}
              >
                {key === 'sanskar' ? 'Sanskar' : key === 'shikshan' ? 'Shikshan' : 'Swasthya'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {reports.length === 0 ? (
          <View style={styles.emptyContainer}>
            <MaterialIcons name="bar-chart" size={64} color={COLORS.textLight} />
            <Text style={styles.emptyText}>No reports yet</Text>
            <Text style={styles.emptySubText}>
              No volunteer reports found for this parent yet.
            </Text>
          </View>
        ) : (
          <>
            {chartData.labels.length > 0 && (
              <View style={styles.chartSection}>
                <Text style={styles.sectionTitle}>📊 Score Trend (Last 7 Days)</Text>
                <View style={styles.trendContainer}>
                  {chartData.labels.map((label, index) => {
                    const score = chartData.data[index];
                    const maxHeight = 150;
                    const barHeight = (score / 100) * maxHeight;

                    return (
                      <View key={`${label}_${index}`} style={styles.trendBar}>
                        <View style={[styles.trendBarFill, { height: barHeight }]} />
                        <Text style={styles.trendBarLabel}>{label}</Text>
                        <Text style={styles.trendBarScore}>{score}%</Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            )}

            {selectedReport && (
              <View style={styles.statisticsSection}>
                <Text style={styles.sectionTitle}>📈 Latest Report Details</Text>
                <View style={styles.statsCard}>
                  <View style={styles.statItem}>
                    <Text style={styles.statLabel}>Total Score</Text>
                    <Text style={styles.statValue}>{selectedReport.totalScore}</Text>
                  </View>
                  <View style={styles.divider} />
                  <View style={styles.statItem}>
                    <Text style={styles.statLabel}>Max Score</Text>
                    <Text style={styles.statValue}>{selectedReport.maxScore}</Text>
                  </View>
                  <View style={styles.divider} />
                  <View style={styles.statItem}>
                    <Text style={styles.statLabel}>Percentage</Text>
                    <Text style={styles.statValue}>
                      {selectedReport.maxScore > 0
                        ? Math.round((selectedReport.totalScore / selectedReport.maxScore) * 100)
                        : 0}
                      %
                    </Text>
                  </View>
                </View>
              </View>
            )}

            <View style={styles.reportsListSection}>
              <Text style={styles.sectionTitle}>📋 All Reports</Text>
              <FlatList
                data={reports}
                keyExtractor={(item) => `${item.dateKey}_${item.mainCategoryId}`}
                scrollEnabled={false}
                renderItem={({ item }) => <ReportCard report={item} onPress={setSelectedReport} />}
                ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
              />
            </View>
          </>
        )}

        <View style={styles.bottomSpacing} />
      </ScrollView>

      <TouchableOpacity style={styles.refreshButton} onPress={fetchReports} activeOpacity={0.8}>
        <MaterialIcons name="refresh" size={20} color={COLORS.white} />
      </TouchableOpacity>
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
  categoryToggle: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 6,
    marginBottom: 16,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  categoryToggleButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryToggleButtonActive: {
    backgroundColor: COLORS.primary,
  },
  categoryToggleText: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '700',
    color: COLORS.textLight,
  },
  categoryToggleTextActive: {
    color: COLORS.white,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textLight,
    marginTop: 12,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 40,
  },
  emptyText: {
    ...TYPOGRAPHY.heading2,
    color: COLORS.text,
    marginTop: 16,
  },
  emptySubText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textLight,
    marginTop: 8,
    textAlign: 'center',
  },
  chartSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    ...TYPOGRAPHY.heading3,
    color: COLORS.text,
    marginBottom: 12,
  },
  trendContainer: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    minHeight: 200,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  trendBar: {
    alignItems: 'center',
    flex: 1,
  },
  trendBarFill: {
    width: '80%',
    backgroundColor: COLORS.primary,
    borderRadius: 6,
    marginBottom: 8,
  },
  trendBarLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textLight,
    marginBottom: 4,
  },
  trendBarScore: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.primary,
    fontWeight: '600',
  },
  statisticsSection: {
    marginBottom: 24,
  },
  statsCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    flexDirection: 'row',
    padding: 16,
    marginBottom: 12,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textLight,
    marginBottom: 6,
  },
  statValue: {
    ...TYPOGRAPHY.heading3,
    color: COLORS.primary,
  },
  divider: {
    width: 1,
    backgroundColor: COLORS.border,
    marginHorizontal: 8,
  },
  reportsListSection: {
    marginBottom: 24,
  },
  reportCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  reportCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  reportCardDate: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.text,
    fontWeight: '600',
  },
  scorePercentageBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  scorePercentageText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.white,
    fontWeight: '700',
  },
  reportCardContent: {
    paddingHorizontal: 0,
  },
  reportScoreRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  reportScoreLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textLight,
  },
  reportScoreValue: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.text,
    fontWeight: '600',
  },
  progressBar: {
    width: '100%',
    height: 6,
    backgroundColor: COLORS.border,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 3,
  },
  bottomSpacing: {
    height: 20,
  },
  refreshButton: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    backgroundColor: COLORS.primary,
    borderRadius: 50,
    width: 56,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
});

