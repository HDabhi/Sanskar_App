import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { RouteProp, useRoute, useNavigation } from '@react-navigation/native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {
  getDailySanskarReports,
  getDailyShikhanReports,
  DailySanskarReport,
  DailyShikhanReport,
} from '../services/firestoreService';
import { COLORS } from '../theme/colors';
import { TYPOGRAPHY } from '../theme/typography';
import { AppHeader } from '../components/AppHeader';

type TimeRangeKey = 'weekly' | 'monthly' | 'yearly';

type AnyDailyReport = DailySanskarReport | DailyShikhanReport;

interface AdminParentReportsRouteParams {
  parentId: string;
  parentName: string;
  parentEmail?: string;
}

export const AdminParentReportsScreen: React.FC = () => {
  const route = useRoute<RouteProp<Record<string, AdminParentReportsRouteParams>, string>>();
  const navigation = useNavigation<any>();
  const { parentId, parentName, parentEmail } = route.params || {};

  const [loading, setLoading] = useState(true);
  const [sanskarReports, setSanskarReports] = useState<DailySanskarReport[]>([]);
  const [shikshanReports, setShikshanReports] = useState<DailyShikhanReport[]>([]);
  const [timeRange, setTimeRange] = useState<TimeRangeKey>('monthly');

  useEffect(() => {
    const fetchReports = async () => {
      if (!parentId) {
        Alert.alert('Error', 'Parent information missing.');
        return;
      }

      try {
        setLoading(true);
        const [sanskar, shikshan] = await Promise.all([
          getDailySanskarReports(parentId),
          getDailyShikhanReports(parentId),
        ]);
        setSanskarReports(sanskar);
        setShikshanReports(shikshan);
      } catch (error) {
        console.error('Error loading parent reports for admin:', error);
        Alert.alert('Error', 'Failed to load reports for this parent.');
      } finally {
        setLoading(false);
      }
    };

    fetchReports();
  }, [parentId]);

  const filterByRange = (reports: AnyDailyReport[], range: TimeRangeKey) => {
    if (!reports.length) return [];
    const now = new Date();

    const inRange = (dateKey: string) => {
      const [year, month, day] = dateKey.split('-').map((v) => parseInt(v, 10));
      const d = new Date(year, (month || 1) - 1, day || 1);
      const diffDays = Math.floor(
        (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24),
      );
      if (range === 'weekly') return diffDays <= 7;
      if (range === 'monthly') return diffDays <= 30;
      return diffDays <= 365;
    };

    return reports.filter((r) => inRange(r.dateKey));
  };

  const computeAveragePercentage = (reports: AnyDailyReport[]) => {
    if (!reports.length) return 0;
    let totalPercent = 0;
    let count = 0;
    reports.forEach((r) => {
      if (r.maxScore > 0) {
        totalPercent += Math.round((r.totalScore / r.maxScore) * 100);
        count += 1;
      }
    });
    if (!count) return 0;
    return Math.round(totalPercent / count);
  };

  const rangeFilteredSanskar = useMemo(
    () => filterByRange(sanskarReports, timeRange),
    [sanskarReports, timeRange],
  );
  const rangeFilteredShikshan = useMemo(
    () => filterByRange(shikshanReports, timeRange),
    [shikshanReports, timeRange],
  );

  const sanskarAvg = useMemo(
    () => computeAveragePercentage(rangeFilteredSanskar),
    [rangeFilteredSanskar],
  );
  const shikshanAvg = useMemo(
    () => computeAveragePercentage(rangeFilteredShikshan),
    [rangeFilteredShikshan],
  );

  const latestReport: AnyDailyReport | null = useMemo(() => {
    const all = [...sanskarReports, ...shikshanReports].sort((a, b) =>
      a.dateKey < b.dateKey ? 1 : -1,
    );
    return all[0] || null;
  }, [sanskarReports, shikshanReports]);

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <AppHeader showBackButton={true} onPressBack={() => navigation.goBack()} title="Parent Reports" showLogout={true} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading reports...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const noData =
    !sanskarReports.length && !shikshanReports.length;

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader
      showBackButton={true} onPressBack={() => navigation.goBack()}
        title="Parent Reports"
        showLogout={true}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Parent Info */}
        <View style={styles.parentInfoCard}>
          <Text style={styles.parentName}>{parentName}</Text>
          {parentEmail ? (
            <Text style={styles.parentEmail}>{parentEmail}</Text>
          ) : null}
          <View style={styles.parentMetaRow}>
            <View style={styles.parentMetaItem}>
              <MaterialIcons
                name="emoji-people"
                size={16}
                color={COLORS.textLight}
              />
              <Text style={styles.parentMetaText}>Role: Parent</Text>
            </View>
          </View>
        </View>

        {noData ? (
          <View style={styles.emptyContainer}>
            <MaterialIcons
              name="bar-chart"
              size={64}
              color={COLORS.textLight}
            />
            <Text style={styles.emptyText}>No reports found</Text>
            <Text style={styles.emptySubText}>
              This parent has not submitted any Sanskar or Shikshan reports yet.
            </Text>
          </View>
        ) : (
          <>
            {/* Time Range Toggle */}
            <View style={styles.rangeToggle}>
              {(['weekly', 'monthly', 'yearly'] as TimeRangeKey[]).map(
                (range) => (
                  <TouchableOpacity
                    key={range}
                    style={[
                      styles.rangeButton,
                      timeRange === range && styles.rangeButtonActive,
                    ]}
                    onPress={() => setTimeRange(range)}
                    activeOpacity={0.85}
                  >
                    <Text
                      style={[
                        styles.rangeButtonText,
                        timeRange === range && styles.rangeButtonTextActive,
                      ]}
                    >
                      {range === 'weekly'
                        ? 'Weekly'
                        : range === 'monthly'
                        ? 'Monthly'
                        : 'Yearly'}
                    </Text>
                  </TouchableOpacity>
                ),
              )}
            </View>

            {/* Chart by Main Category */}
            <View style={styles.chartSection}>
              <Text style={styles.sectionTitle}>
                📊 Average Score by Main Category
              </Text>
              <Text style={styles.sectionSubtitle}>
                Based on {timeRange === 'weekly'
                  ? 'last 7 days'
                  : timeRange === 'monthly'
                  ? 'last 30 days'
                  : 'last 365 days'}
              </Text>

              <View style={styles.barChartContainer}>
                {[
                  { label: 'Sanskar', value: sanskarAvg, color: COLORS.primary },
                  {
                    label: 'Shikshan',
                    value: shikshanAvg,
                    color: COLORS.accent || COLORS.secondary,
                  },
                ].map((item) => {
                  const maxHeight = 160;
                  const barHeight = (item.value / 100) * maxHeight;
                  return (
                    <View key={item.label} style={styles.barWrapper}>
                      <View style={styles.barValueBadge}>
                        <Text style={styles.barValueText}>
                          {item.value}%
                        </Text>
                      </View>
                      <View style={styles.barTrack}>
                        <View
                          style={[
                            styles.barFill,
                            {
                              height: barHeight,
                              backgroundColor: item.color,
                            },
                          ]}
                        />
                      </View>
                      <Text style={styles.barLabel}>{item.label}</Text>
                    </View>
                  );
                })}
              </View>
            </View>

            {/* Latest Report Snapshot */}
            {latestReport && (
              <View style={styles.statisticsSection}>
                <Text style={styles.sectionTitle}>
                  📈 Latest Daily Report Snapshot
                </Text>
                <View style={styles.statsCard}>
                  <View style={styles.statItem}>
                    <Text style={styles.statLabel}>Date</Text>
                    <Text style={styles.statValue}>
                      {latestReport.dateKey}
                    </Text>
                  </View>
                  <View style={styles.divider} />
                  <View style={styles.statItem}>
                    <Text style={styles.statLabel}>Total Score</Text>
                    <Text style={styles.statValue}>
                      {latestReport.totalScore}
                    </Text>
                  </View>
                  <View style={styles.divider} />
                  <View style={styles.statItem}>
                    <Text style={styles.statLabel}>Percentage</Text>
                    <Text style={styles.statValue}>
                      {latestReport.maxScore > 0
                        ? Math.round(
                            (latestReport.totalScore /
                              latestReport.maxScore) *
                              100,
                          )
                        : 0}
                      %
                    </Text>
                  </View>
                </View>
              </View>
            )}
          </>
        )}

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
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textLight,
    marginTop: 8,
  },
  parentInfoCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  parentName: {
    ...TYPOGRAPHY.heading2,
    color: COLORS.text,
    marginBottom: 4,
  },
  parentEmail: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textLight,
    marginBottom: 8,
  },
  parentMetaRow: {
    flexDirection: 'row',
    marginTop: 4,
  },
  parentMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  parentMetaText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textLight,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 24,
  },
  emptyText: {
    ...TYPOGRAPHY.heading2,
    color: COLORS.text,
    marginTop: 12,
  },
  emptySubText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textLight,
    textAlign: 'center',
    marginTop: 6,
  },
  rangeToggle: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 6,
    marginBottom: 18,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  rangeButton: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rangeButtonActive: {
    backgroundColor: COLORS.primary,
  },
  rangeButtonText: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '600',
    color: COLORS.textLight,
  },
  rangeButtonTextActive: {
    color: COLORS.white,
  },
  chartSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    ...TYPOGRAPHY.heading3,
    color: COLORS.text,
    marginBottom: 6,
  },
  sectionSubtitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textLight,
    marginBottom: 10,
  },
  barChartContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    backgroundColor: COLORS.white,
    borderRadius: 12,
    paddingVertical: 18,
    paddingHorizontal: 12,
    minHeight: 220,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  barWrapper: {
    alignItems: 'center',
    flex: 1,
  },
  barTrack: {
    width: '50%',
    height: 160,
    backgroundColor: COLORS.border,
    borderRadius: 10,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    borderRadius: 10,
  },
  barLabel: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.text,
    marginTop: 8,
    fontWeight: '600',
  },
  barValueBadge: {
    marginBottom: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    backgroundColor: COLORS.tabBackground,
  },
  barValueText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.text,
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
    marginTop: 8,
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
  bottomSpacing: {
    height: 20,
  },
});

