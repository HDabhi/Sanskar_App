import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  FlatList,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import firestore from '@react-native-firebase/firestore';

import { firebaseDB } from '../config/firebase';
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../theme/colors';
import { TYPOGRAPHY } from '../theme/typography';
import { ParentData } from '../services/authService';

export const ParentsAssignSelectParentsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { logout } = useAuth();

  const volunteerId: string | null = route?.params?.volunteerId || null;

  const [loading, setLoading] = useState(false);

  const [parents, setParents] = useState<ParentData[]>([]);
  const [volunteerName, setVolunteerName] = useState<string>('');

  const loadVolunteerLabel = async (id: string) => {
    const doc = await firebaseDB.collection('users').doc(id).get();
    if (!doc.exists) return;
    const data = doc.data() as ParentData;
    setVolunteerName(data.parentName || '');
  };

  const loadAssignedParents = useCallback(async () => {
    if (!volunteerId) return;

    let cancelled = false;
    try {
      setLoading(true);
      await loadVolunteerLabel(volunteerId);

      const parentIdSnap = await firebaseDB
        .collection('users')
        .doc(volunteerId)
        .collection('parents')
        .get();

      const parentIds = parentIdSnap.docs.map((d) => d.id);
      if (!parentIds.length) {
        if (!cancelled) setParents([]);
        return;
      }

      const parentDocs = await Promise.all(
        parentIds.map((id) => firebaseDB.collection('users').doc(id).get()),
      );

      const parentList: ParentData[] = parentDocs
        .filter((d) => d.exists)
        .map((d) => {
          const data = d.data() as ParentData;
          return { ...data, uid: data.uid || d.id };
        })
        .filter((p) => p.role === 'parent');

      if (!cancelled) {
        setParents(parentList);
      }
    } catch (e) {
      console.error('ParentsAssignSelectParents load error:', e);
      Alert.alert('Error', 'Failed to load parents for this volunteer.');
    } finally {
      if (!cancelled) setLoading(false);
    }
    return () => {
      cancelled = true;
    };
  }, [volunteerId]);

  useFocusEffect(
    useCallback(() => {
      loadAssignedParents();
      return () => {};
    }, [loadAssignedParents]),
  );

  const handleLogout = async () => {
    try {
      await logout();
    } catch (e) {
      Alert.alert('Error', 'Failed to logout. Please try again.');
    }
  };

  const handleAddMoreParents = () => {
    if (!volunteerId) {
      Alert.alert('Missing', 'Volunteer missing.');
      return;
    }
    navigation.navigate('ParentsAssignAddMoreParents', { volunteerId });
  };

  const handleUnassignParent = (parent: ParentData) => {
    if (!volunteerId) {
      Alert.alert('Missing', 'Volunteer missing.');
      return;
    }

    Alert.alert(
      'Unassign Parent',
      `Are you sure you want to unassign ${parent.parentName} from ${volunteerName || 'this volunteer'}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Unassign',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              await Promise.all([
                firebaseDB
                  .collection('users')
                  .doc(volunteerId)
                  .collection('parents')
                  .doc(parent.uid)
                  .delete(),
                firebaseDB
                  .collection('users')
                  .doc(parent.uid)
                  .update({
                    assignedVolunteerId: firestore.FieldValue.delete(),
                    assignedToVolunteerAt: firestore.FieldValue.delete(),
                  }),
              ]);

              setParents((prev) => prev.filter((p) => p.uid !== parent.uid));
              Alert.alert('Unassigned', `${parent.parentName} was unassigned successfully.`);
            } catch (e) {
              console.error('ParentsAssignSelectParents unassign error:', e);
              Alert.alert('Error', 'Failed to unassign parent. Please try again.');
            } finally {
              setLoading(false);
            }
          },
        },
      ],
      { cancelable: true },
    );
  };

  const renderParentRow = ({ item }: { item: ParentData }) => (
    <View style={styles.parentRow}>
      <View style={styles.parentRowTextWrap}>
        <Text style={styles.parentRowTitle}>{item.parentName}</Text>
        {/* <Text style={styles.parentRowSubText}>
          {item.region ? `Region: ${item.region}` : 'Region: —'}
        </Text> */}
      </View>
      <TouchableOpacity
        style={styles.deleteIconButton}
        activeOpacity={0.85}
        onPress={() => handleUnassignParent(item)}
        disabled={loading}
      >
        <MaterialIcons name="delete-outline" size={22} color={COLORS.error} />
      </TouchableOpacity>
    </View>
  );

  const emptyState = () => (
    <View style={styles.emptyContainer}>
      <MaterialIcons name="people-alt" size={64} color={COLORS.textLight} />
      <Text style={styles.emptyText}>No parents assigned yet</Text>
      <Text style={styles.emptySubText}>
        Tap “Add more Parents” to assign parents to this volunteer.
      </Text>
    </View>
  );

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
          <Text style={styles.headerTitle}>Parents Assign</Text>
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
        <View style={styles.titleRow}>
          <Text style={styles.selectTitle}>Select Parent</Text>
          <View style={styles.selectedPill}>
            <Text style={styles.selectedPillText}>
              {parents.length} selected
            </Text>
          </View>
        </View>

        <View style={styles.volunteerCard}>
          <Text style={styles.volunteerCardLabel}>Selected Volunteer</Text>
          <Text style={styles.volunteerCardValue}>{volunteerName || '—'}</Text>
          <Text style={styles.volunteerCardSub}>{parents.length} parents available</Text>
        </View>

        <FlatList
          data={parents}
          keyExtractor={(item) => item.uid}
          renderItem={renderParentRow}
          ListEmptyComponent={emptyState}
          contentContainerStyle={styles.listContent}
          style={styles.parentsList}
        />

        <TouchableOpacity
          style={[
            styles.assignButton,
            loading && { opacity: 0.7 },
          ]}
          activeOpacity={0.85}
          onPress={handleAddMoreParents}
          disabled={loading}
        >
          <MaterialIcons name="add" size={18} color={COLORS.white} />
          <Text style={styles.assignButtonText}>Add more Parents</Text>
        </TouchableOpacity>
        <View style={{ height: 14 }} />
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
    paddingTop: 14,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  selectTitle: {
    ...TYPOGRAPHY.heading3,
    color: COLORS.text,
  },
  selectedPill: {
    backgroundColor: '#FFF1E6',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  selectedPillText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.primary,
    fontWeight: '700',
  },
  volunteerCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 14,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  volunteerCardLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textLight,
    marginBottom: 6,
  },
  volunteerCardValue: {
    ...TYPOGRAPHY.heading4,
    color: COLORS.text,
    marginBottom: 4,
  },
  volunteerCardSub: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textLight,
  },
  parentsList: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 6,
    paddingTop: 2,
  },
  parentRow: {
    paddingVertical: 12,
    paddingHorizontal: 12,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  deleteIconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FDECEA',
  },
  parentRowTextWrap: {
    flex: 1,
  },
  parentRowTitle: {
    ...TYPOGRAPHY.heading4,
    color: COLORS.text,
  },
  parentRowSubText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textLight,
    marginTop: 4,
  },
  emptyContainer: {
    paddingVertical: 30,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    ...TYPOGRAPHY.heading4,
    color: COLORS.text,
    marginTop: 12,
    textAlign: 'center',
  },
  emptySubText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textLight,
    marginTop: 6,
    textAlign: 'center',
    lineHeight: 18,
  },
  assignButton: {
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
    marginTop: 12,
  },
  assignButtonText: {
    ...TYPOGRAPHY.buttonText,
  },
});

