import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  TextInput,
  FlatList,
  Alert,
  ActivityIndicator,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useNavigation, useRoute } from '@react-navigation/native';

import { firebaseDB } from '../config/firebase';
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../theme/colors';
import { TYPOGRAPHY } from '../theme/typography';
import { ParentData } from '../services/authService';

type ParentRow = ParentData & { assignedVolunteerName?: string };

export const ParentsAssignAddMoreParentsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { logout } = useAuth();

  const volunteerId: string | null = route?.params?.volunteerId || null;

  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [parents, setParents] = useState<ParentRow[]>([]);
  const [selectedParentIds, setSelectedParentIds] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;

    const loadParents = async () => {
      if (!volunteerId) return;
      try {
        setLoading(true);
        const snap = await firebaseDB
          .collection('users')
          .where('role', '==', 'parent')
          .get();

        if (cancelled) return;

        const list: ParentData[] = snap.docs.map((doc) => {
          const data = doc.data() as ParentData;
          return { ...data, uid: data.uid || doc.id };
        });
        const assignedVolunteerIds = Array.from(
          new Set(
            list
              .map((p) => p.assignedVolunteerId)
              .filter((id): id is string => Boolean(id)),
          ),
        );

        const volunteerNameMap: Record<string, string> = {};
        await Promise.all(
          assignedVolunteerIds.map(async (vid) => {
            const volunteerSnap = await firebaseDB.collection('users').doc(vid).get();
            if (!volunteerSnap.exists) {
              volunteerNameMap[vid] = vid;
              return;
            }
            const volunteer = volunteerSnap.data() as ParentData;
            volunteerNameMap[vid] = volunteer.parentName || volunteer.email || vid;
          }),
        );

        const withVolunteerNamesAndRegion: ParentRow[] = await Promise.all(
          list.map(async (p) => {
            let regionFromBalak = '';
            try {
              const balakSnap = await firebaseDB
                .collection('users')
                .doc(p.uid)
                .collection('balaks')
                .limit(1)
                .get();
              if (!balakSnap.empty) {
                const balak = balakSnap.docs[0].data() as { region?: string };
                regionFromBalak = balak.region || '';
              }
            } catch (err) {
              // Keep row loading resilient; fallback to parent profile region below.
              console.warn('Unable to read balak region for parent:', p.uid, err);
            }

            return {
              ...p,
              region: regionFromBalak || p.region || '',
              assignedVolunteerName: p.assignedVolunteerId
                ? volunteerNameMap[p.assignedVolunteerId] || p.assignedVolunteerId
                : '',
            };
          }),
        );

        setParents(withVolunteerNamesAndRegion);
      } catch (e) {
        console.error('AddMoreParents load error:', e);
        Alert.alert('Error', 'Failed to load parents list.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadParents();
    return () => {
      cancelled = true;
    };
  }, [volunteerId]);

  const filteredParents = useMemo(() => {
    const term = search.trim().toLowerCase();
    const matched = !term
      ? parents
      : parents.filter((p) => {
          const name = p.parentName?.toLowerCase?.() || '';
          const region = p.region?.toLowerCase?.() || '';
          return name.includes(term) || region.includes(term);
        });

    const assignmentSortRank = (p: ParentRow) => {
      const vid = p.assignedVolunteerId;
      if (vid == null || vid === '') return 0; // unassigned — top
      if (vid === volunteerId) return 1; // this volunteer — middle
      return 2; // other volunteer — bottom
    };

    return [...matched].sort((a, b) => {
      const ra = assignmentSortRank(a);
      const rb = assignmentSortRank(b);
      if (ra !== rb) return ra - rb;
      return (a.parentName || '').localeCompare(b.parentName || '', undefined, {
        sensitivity: 'base',
      });
    });
  }, [parents, search, volunteerId]);

  const canSelectParent = (parent: ParentRow) => !parent.assignedVolunteerId;

  const toggleParent = (parent: ParentRow) => {
    if (!canSelectParent(parent)) return;
    const parentUid = parent.uid;
    setSelectedParentIds((prev) =>
      prev.includes(parentUid)
        ? prev.filter((id) => id !== parentUid)
        : [...prev, parentUid],
    );
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (e) {
      Alert.alert('Error', 'Failed to logout. Please try again.');
    }
  };

  const handleSave = async () => {
    if (!volunteerId) {
      Alert.alert('Missing', 'Volunteer missing.');
      return;
    }
    if (!selectedParentIds.length) {
      Alert.alert('Missing', 'Select at least one parent.');
      return;
    }

    try {
      setLoading(true);

      // Re-check each parent so another admin cannot assign between load and save
      const checks = await Promise.all(
        selectedParentIds.map(async (pid) => {
          const snap = await firebaseDB.collection('users').doc(pid).get();
          if (!snap.exists) {
            return { pid, ok: false as const, reason: 'not_found' };
          }
          const data = snap.data() as ParentData;
          const existing = data?.assignedVolunteerId;
          if (existing && existing !== volunteerId) {
            return {
              pid,
              ok: false as const,
              reason: 'other_volunteer',
              name: data.parentName || pid,
            };
          }
          return { pid, ok: true as const };
        }),
      );

      const blocked = checks.filter((c) => !c.ok);
      if (blocked.length) {
        const first = blocked[0];
        if (!first.ok && first.reason === 'other_volunteer') {
          Alert.alert(
            'Already assigned',
            `${first.name} is already linked to another volunteer and cannot be added again.`,
          );
        } else {
          Alert.alert('Error', 'One or more selected parents could not be found.');
        }
        return;
      }

      const now = Date.now();
      await Promise.all(
        selectedParentIds.flatMap((pid) => [
          firebaseDB
            .collection('users')
            .doc(volunteerId)
            .collection('parents')
            .doc(pid)
            .set(
              {
                uid: pid,
                parentId: pid,
                assignedAt: now,
              },
              { merge: true },
            ),
          firebaseDB
            .collection('users')
            .doc(pid)
            .set(
              {
                assignedVolunteerId: volunteerId,
                assignedToVolunteerAt: now,
              },
              { merge: true },
            ),
        ]),
      );

      Alert.alert('Saved', 'Parents added to this volunteer.');
      navigation.goBack();
    } catch (e) {
      console.error('ParentsAssignAddMoreParents save error:', e);
      Alert.alert('Error', 'Failed to save selected parents.');
    } finally {
      setLoading(false);
    }
  };

  const renderRow = ({ item }: { item: ParentRow }) => {
    const checked = selectedParentIds.includes(item.uid);
    const isAssigned = Boolean(item.assignedVolunteerId);
    const assignedToOtherVolunteer =
      Boolean(item.assignedVolunteerId) && item.assignedVolunteerId !== volunteerId;
    const assignedToThisVolunteer =
      Boolean(item.assignedVolunteerId) && item.assignedVolunteerId === volunteerId;
    return (
      <TouchableOpacity
        style={[styles.row, isAssigned && styles.rowDisabled]}
        activeOpacity={0.85}
        onPress={() => toggleParent(item)}
        disabled={isAssigned}
      >
        {!isAssigned ? (
          <MaterialIcons
            name={checked ? 'check-box' : 'check-box-outline-blank'}
            size={20}
            color={checked ? COLORS.primary : COLORS.textLight}
          />
        ) : (
          <View style={styles.checkboxSpacer} />
        )}
        <View style={styles.rowTextWrap}>
          <Text style={styles.rowTitle}>{item.parentName}</Text>
          <Text style={styles.rowSubText}>
            {item.region ? `Region: ${item.region}` : 'Region: —'}
          </Text>
          {assignedToThisVolunteer ? (
            <Text style={styles.rowAssignedToCurrent}>
              Volunteer :  {item.assignedVolunteerName || '—'}
            </Text>
          ) : null}
          {assignedToOtherVolunteer ? (
            <Text style={styles.rowAssignedToOther}>
              Assigned to: {item.assignedVolunteerName || 'Another volunteer'}
            </Text>
          ) : null}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerBar}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
          activeOpacity={0.8}
        >
          <MaterialIcons name="arrow-back" size={22} color={COLORS.primary} />
        </TouchableOpacity>

        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitle}>Add Parents</Text>
        </View>

        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
          disabled={loading}
          activeOpacity={0.85}
        >
          {loading ? (
            <ActivityIndicator size="small" color={COLORS.error} />
          ) : (
            <MaterialIcons name="logout" size={22} color={COLORS.error} />
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <View style={styles.searchContainer}>
          <MaterialIcons name="search" size={20} color={COLORS.textLight} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by name or region"
            placeholderTextColor={COLORS.textLight}
            value={search}
            onChangeText={setSearch}
          />
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>Loading...</Text>
          </View>
        ) : (
          <FlatList
            data={filteredParents}
            keyExtractor={(item) => item.uid}
            renderItem={renderRow}
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Text style={styles.emptyText}>No parents found</Text>
              </View>
            }
          />
        )}
      </View>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.saveButton, loading && { opacity: 0.7 }]}
          activeOpacity={0.85}
          onPress={handleSave}
          disabled={loading}
        >
          <MaterialIcons name="save" size={18} color={COLORS.white} />
          <Text style={styles.saveButtonText}>
            Add {selectedParentIds.length ? `(${selectedParentIds.length})` : ''} Parents
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  backButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  headerTitleWrap: { flex: 1, alignItems: 'center' },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.primary,
  },
  logoutButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.text,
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
  listContent: {
    paddingBottom: 90,
  },
  row: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 12,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rowDisabled: {
    opacity: 0.72,
  },
  checkboxSpacer: {
    width: 20,
    height: 20,
  },
  rowTextWrap: {
    flex: 1,
  },
  rowTitle: {
    ...TYPOGRAPHY.heading4,
    color: COLORS.text,
  },
  rowSubText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textLight,
    marginTop: 4,
  },
  rowAssignedToCurrent: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primary,
    marginTop: 4,
    fontWeight: '600',
  },
  rowAssignedToOther: {
    ...TYPOGRAPHY.caption,
    color: COLORS.error,
    marginTop: 4,
    fontWeight: '600',
  },
  emptyState: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textLight,
  },
  footer: {
    paddingHorizontal: 16,
    paddingBottom: 18,
  },
  saveButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 2,
  },
  saveButtonText: {
    ...TYPOGRAPHY.buttonText,
  },
});

