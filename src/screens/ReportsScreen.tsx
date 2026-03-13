import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Alert,
  ActivityIndicator,
  TouchableOpacity,
  FlatList,
  Dimensions,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useRoute } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import {
  getDailySanskarReports,
  getDailyShikhanReports,
  getDailySwasthyaReports,
  DailySanskarReport,
  DailyShikhanReport,
  DailySwasthyaReport,
} from '../services/firestoreService';
import { COLORS } from '../theme/colors';
import { TYPOGRAPHY } from '../theme/typography';
import { AppHeader } from '../components/AppHeader';

type ReportCategoryKey = 'sanskar' | 'shikshan' | 'swasthya';
type AnyDailyReport = DailySanskarReport | DailyShikhanReport | DailySwasthyaReport;

interface ReportCardProps {
  report: AnyDailyReport;
  onPress: (report: AnyDailyReport) => void;
}

const ReportCard: React.FC<ReportCardProps> = ({ report, onPress }) => {
  const percentage = report.maxScore > 0 
    ? Math.round((report.totalScore / report.maxScore) * 100) 
    : 0;
  
  // Format date for display
  const dateObj = new Date(report.dateKey + 'T00:00:00');
  const formattedDate = dateObj.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  return (
    <TouchableOpacity 
      style={styles.reportCard}
      onPress={() => onPress(report)}
      activeOpacity={0.7}
    >
      <View style={styles.reportCardHeader}>
        <Text style={styles.reportCardDate}>{formattedDate}</Text>
        <View style={[
          styles.scorePercentageBadge,
          { backgroundColor: percentage >= 80 ? '#4CAF50' : percentage >= 60 ? '#FFC107' : '#F44336' }
        ]}>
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
          <View
            style={[
              styles.progressFill,
              { width: `${percentage}%` },
            ]}
          />
        </View>
      </View>
    </TouchableOpacity>
  );
};

export const ReportsScreen: React.FC = () => {
  const route = useRoute<any>();
  const initialCategoryParam = (route.params as any)?.initialCategory;
  const initialCategory: ReportCategoryKey =
    initialCategoryParam === 'shikshan' || initialCategoryParam === 'swasthya'
      ? initialCategoryParam
      : 'sanskar';
  const { currentUser } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState<ReportCategoryKey>(initialCategory);
  const [reportsByCategory, setReportsByCategory] =
    useState<Record<ReportCategoryKey, AnyDailyReport[]>>({
      sanskar: [],
      shikshan: [],
      swasthya: [],
    });
  const [loading, setLoading] = useState(true);
  const [selectedReport, setSelectedReport] = useState<AnyDailyReport | null>(null);

  useEffect(() => {
    fetchReports();
  }, [currentUser?.uid]);

  const fetchReports = async () => {
    const parentId = currentUser?.uid;
    if (!parentId) {
      Alert.alert('Error', 'Unable to load reports. Parent not logged in.');
      return;
    }

    try {
      setLoading(true);
      const [sanskarReports, shikshanReports, swasthyaReports] = await Promise.all([
        getDailySanskarReports(parentId),
        getDailyShikhanReports(parentId),
        getDailySwasthyaReports(parentId),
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
        // fallback to any other category that has data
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
      console.error('Error fetching reports:', error);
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

  // React when another screen navigates to Reports with a different initialCategory
  useEffect(() => {
    const cat = (route.params as any)?.initialCategory;
    if (cat === 'sanskar' || cat === 'shikshan' || cat === 'swasthya') {
      setSelectedCategory(cat);
    }
  }, [route.params]);

  // Prepare data for chart (last 7 reports)
  const chartData = React.useMemo(() => {
    const recentReports = [...reports].reverse().slice(0, 7);
    
    return {
      labels: recentReports.map((r) => {
        const date = new Date(r.dateKey + 'T00:00:00');
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      }),
      datasets: [
        {
          data: recentReports.map((r) =>
            r.maxScore > 0 ? Math.round((r.totalScore / r.maxScore) * 100) : 0
          ),
          color: () => COLORS.primary,
          strokeWidth: 2,
        },
      ],
    };
  }, [reports]);

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <AppHeader title="Reports" showLogout={true} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading your reports...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader title="Reports" showLogout={true} />
      
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Category Toggle */}
        <View style={styles.categoryToggle}>
          <TouchableOpacity
            style={[
              styles.categoryToggleButton,
              selectedCategory === 'sanskar' && styles.categoryToggleButtonActive,
            ]}
            onPress={() => setSelectedCategory('sanskar')}
            activeOpacity={0.85}
          >
            <Text
              style={[
                styles.categoryToggleText,
                selectedCategory === 'sanskar' && styles.categoryToggleTextActive,
              ]}
            >
              Sanskar
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.categoryToggleButton,
              selectedCategory === 'shikshan' && styles.categoryToggleButtonActive,
            ]}
            onPress={() => setSelectedCategory('shikshan')}
            activeOpacity={0.85}
          >
            <Text
              style={[
                styles.categoryToggleText,
                selectedCategory === 'shikshan' && styles.categoryToggleTextActive,
              ]}
            >
              Shikshan
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.categoryToggleButton,
              selectedCategory === 'swasthya' && styles.categoryToggleButtonActive,
            ]}
            onPress={() => setSelectedCategory('swasthya')}
            activeOpacity={0.85}
          >
            <Text
              style={[
                styles.categoryToggleText,
                selectedCategory === 'swasthya' && styles.categoryToggleTextActive,
              ]}
            >
              Swasthya
            </Text>
          </TouchableOpacity>
        </View>

        {reports.length === 0 ? (
          <View style={styles.emptyContainer}>
            <MaterialIcons name="bar-chart" size={64} color={COLORS.textLight} />
            <Text style={styles.emptyText}>No reports yet</Text>
            <Text style={styles.emptySubText}>
              Start submitting daily{' '}
              {selectedCategory === 'sanskar'
                ? 'Sanskar'
                : selectedCategory === 'shikshan'
                ? 'Shikshan'
                : 'Swasthya'}{' '}
              assessments to see your reports here
            </Text>
          </View>
        ) : (
          <>
            {/* Chart Section */}
            {chartData.labels.length > 0 && (
              <View style={styles.chartSection}>
                <Text style={styles.sectionTitle}>
                  📊{' '}
                  {selectedCategory === 'sanskar'
                    ? 'Sanskar'
                    : selectedCategory === 'shikshan'
                    ? 'Shikshan'
                    : 'Swasthya'}{' '}
                  Score Trend (Last 7 Days)
                </Text>
                <View style={styles.trendContainer}>
                  {chartData.labels.map((label, index) => {
                    const score = chartData.datasets[0].data[index];
                    const maxHeight = 150;
                    const barHeight = (score / 100) * maxHeight;
                    
                    return (
                      <View key={index} style={styles.trendBar}>
                        <View
                          style={[
                            styles.trendBarFill,
                            { height: barHeight },
                          ]}
                        />
                        <Text style={styles.trendBarLabel}>{label}</Text>
                        <Text style={styles.trendBarScore}>{score}%</Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Statistics Section */}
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

                {/* Category Breakdown */}
                <View style={styles.categoryBreakdown}>
                  <Text style={styles.breakdownTitle}>Category Breakdown:</Text>
                  {Object.entries(selectedReport.categoryData || {}).map(([categoryName, answers], index) => {
                    const categoryAnswers = answers as Record<number, any>;
                    let categoryScore = 0;
                    let categoryMax = 0;
                    
                    Object.values(categoryAnswers).forEach((answer: any) => {
                      if (answer && typeof answer === 'object') {
                        categoryScore += answer.score || 0;
                        categoryMax += 10; // Assuming max score per question is 10
                      }
                    });

                    const categoryPercentage = categoryMax > 0
                      ? Math.round((categoryScore / categoryMax) * 100)
                      : 0;

                    return (
                      <View key={index} style={styles.categoryItem}>
                        <Text style={styles.categoryName}>{categoryName}</Text>
                        <View style={styles.categoryProgressBar}>
                          <View
                            style={[
                              styles.categoryProgressFill,
                              { width: `${categoryPercentage}%` },
                            ]}
                          />
                        </View>
                        <Text style={styles.categoryScore}>
                          {categoryScore} / {categoryMax} ({categoryPercentage}%)
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Reports List */}
            <View style={styles.reportsListSection}>
              <Text style={styles.sectionTitle}>📋 All Reports</Text>
              <FlatList
                data={reports}
                keyExtractor={(item) => `${item.dateKey}_${item.mainCategoryId}`}
                scrollEnabled={false}
                renderItem={({ item }) => (
                  <ReportCard
                    report={item}
                    onPress={(report) => setSelectedReport(report)}
                  />
                )}
                ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
              />
            </View>
          </>
        )}

        <View style={styles.bottomSpacing} />
      </ScrollView>

      {/* Refresh Button */}
      <TouchableOpacity
        style={styles.refreshButton}
        onPress={fetchReports}
        activeOpacity={0.8}
      >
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
  categoryBreakdown: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 16,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  breakdownTitle: {
    ...TYPOGRAPHY.heading4,
    color: COLORS.text,
    marginBottom: 12,
    fontWeight: '600',
  },
  categoryItem: {
    marginBottom: 12,
  },
  categoryName: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.text,
    fontWeight: '500',
    marginBottom: 6,
  },
  categoryProgressBar: {
    width: '100%',
    height: 8,
    backgroundColor: COLORS.border,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 4,
  },
  categoryProgressFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 4,
  },
  categoryScore: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textLight,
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
