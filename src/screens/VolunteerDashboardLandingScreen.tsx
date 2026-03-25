import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { firebaseDB } from '../config/firebase';
import { COLORS } from '../theme/colors';
import { AppHeader } from '../components/AppHeader';
import { useAuth } from '../context/AuthContext';

type LatestTs = number | null;

const formatDate = (ts: number) =>
  new Date(ts).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

const parseDateKeyToTs = (dateKey: unknown): number | null => {
  if (typeof dateKey !== 'string' || !dateKey) return null;
  const d = new Date(dateKey + 'T00:00:00');
  const ts = d.getTime();
  return Number.isFinite(ts) ? ts : null;
};

/**
 * Volunteer Dashboard (Home tab)
 * - Shows total number of parents assigned to this volunteer
 * - Shows last date when volunteer submitted parent reports
 */
export const VolunteerDashboardLandingScreen: React.FC = () => {
  const { currentUser } = useAuth();
  const volunteerId: string | undefined = currentUser?.uid;

  const [loading, setLoading] = useState(true);
  const [assignedParentCount, setAssignedParentCount] = useState(0);
  const [lastSubmittedAt, setLastSubmittedAt] = useState<LatestTs>(null);

  const lastSubmittedText = useMemo(() => {
    if (!lastSubmittedAt) return '—';
    return formatDate(lastSubmittedAt);
  }, [lastSubmittedAt]);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      if (!volunteerId) {
        setAssignedParentCount(0);
        setLastSubmittedAt(null);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);

        // Parents assigned to this volunteer
        const parentSnap = await firebaseDB
          .collection('users')
          .where('role', '==', 'parent')
          .where('assignedVolunteerId', '==', volunteerId)
          .get();

        const parents = parentSnap.docs.map((doc) => {
          const data = doc.data() as any;
          const pid = typeof data.uid === 'string' && data.uid ? data.uid : doc.id;
          return {
            parentId: pid,
            assignedToVolunteerAt:
              typeof data.assignedToVolunteerAt === 'number' ? data.assignedToVolunteerAt : null,
          };
        });

        if (cancelled) return;

        setAssignedParentCount(parents.length);

        const maxAssignedAt = parents.reduce<number>((acc, p) => {
          return p.assignedToVolunteerAt && p.assignedToVolunteerAt > acc ? p.assignedToVolunteerAt : acc;
        }, 0);

        if (!parents.length) {
          setLastSubmittedAt(null);
          return;
        }

        // For "last submission", check latest report (1 doc) from each category for each parent.
        const latestPerParent = await Promise.all(
          parents.map(async ({ parentId }) => {
            const baseRef = firebaseDB
              .collection('users')
              .doc(volunteerId)
              .collection('parents')
              .doc(parentId);

            const [sanskarSnap, shikhanSnap, swasthyaSnap] = await Promise.all([
              baseRef.collection('sanskarDailyReports').orderBy('dateKey', 'desc').limit(1).get(),
              baseRef.collection('shikshanDailyReports').orderBy('dateKey', 'desc').limit(1).get(),
              baseRef.collection('swasthyaDailyReports').orderBy('dateKey', 'desc').limit(1).get(),
            ]);

            const getTsFromSnap = (snap: any) => {
              if (!snap || snap.empty) return 0;
              const data = snap.docs[0].data() as any;
              const submitted =
                typeof data.submittedAt === 'number'
                  ? data.submittedAt
                  : typeof data.updatedAt === 'number'
                    ? data.updatedAt
                    : typeof data.createdAt === 'number'
                      ? data.createdAt
                      : parseDateKeyToTs(data.dateKey);
              return typeof submitted === 'number' && Number.isFinite(submitted) ? submitted : 0;
            };

            const sTs = getTsFromSnap(sanskarSnap);
            const hTs = getTsFromSnap(shikhanSnap);
            const wTs = getTsFromSnap(swasthyaSnap);

            return Math.max(sTs, hTs, wTs);
          }),
        );

        const maxSubmittedFromReports = latestPerParent.reduce<number>(
          (acc, v) => (v > acc ? v : acc),
          0,
        );

        const finalTs = Math.max(maxAssignedAt, maxSubmittedFromReports);
        setLastSubmittedAt(finalTs > 0 ? finalTs : null);
      } catch (e) {
        console.error('Volunteer dashboard stats load error:', e);
        if (!cancelled) {
          Alert.alert('Error', 'Failed to load dashboard stats.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [volunteerId]);

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader title="Volunteer" showLogout={true} />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Dashboard</Text>

          {loading ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator size="small" color={COLORS.primary} />
              <Text style={styles.loadingText}>Loading stats...</Text>
            </View>
          ) : (
            <>
              <View style={styles.statRow}>
                <Text style={styles.statLabel}>Assigned Parents</Text>
                <Text style={styles.statValue}>{assignedParentCount}</Text>
              </View>

              <View style={styles.divider} />

              <View style={styles.statRow}>
                <Text style={styles.statLabel}>Last Submission</Text>
                <Text style={styles.statValue}>{lastSubmittedText}</Text>
              </View>
            </>
          )}
        </View>

        <View style={{ height: 16 }} />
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
    paddingTop: 16,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.primary,
    marginBottom: 12,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    color: COLORS.textLight,
    fontSize: 14,
    fontWeight: '600',
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 10,
  },
  statLabel: {
    color: COLORS.textLight,
    fontSize: 14,
    fontWeight: '600',
  },
  statValue: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 6,
  },
});

