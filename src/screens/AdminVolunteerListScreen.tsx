import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  TextInput,
  Linking,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';

import { firebaseDB } from '../config/firebase';
import { COLORS } from '../theme/colors';
import { TYPOGRAPHY } from '../theme/typography';
import { AppHeader } from '../components/AppHeader';
import { AdminDrawer } from '../components/AdminDrawer';
import { ParentData } from '../services/authService';

export const AdminVolunteerListScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();

  const [volunteers, setVolunteers] = useState<ParentData[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [expandedVolunteerIds, setExpandedVolunteerIds] = useState<Record<string, boolean>>({});
  const [parentsByVolunteer, setParentsByVolunteer] = useState<
    Record<string, { count: number; names: string[] }>
  >({});

  const showDrawer = route?.params?.showDrawer !== false;
  const [drawerVisible, setDrawerVisible] = useState(false);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return volunteers;
    return volunteers.filter((v) => {
      const name = v.parentName?.toLowerCase?.() || '';
      const email = v.email?.toLowerCase?.() || '';
      const phone = v.contactNumber?.toLowerCase?.() || '';
      return name.includes(term) || email.includes(term) || phone.includes(term);
    });
  }, [search, volunteers]);

  const loadVolunteers = useCallback(async () => {
    try {
      setLoading(true);
      const snap = await firebaseDB
        .collection('users')
        .where('role', '==', 'volunteer')
        .get();

      const list: ParentData[] = snap.docs.map((doc) => {
        const data = doc.data() as ParentData;
        return { ...data, uid: data.uid || doc.id };
      });

      setVolunteers(list);

      // Load assigned parent names + counts per volunteer
      const parentMaps = await Promise.all(
        list.map(async (v) => {
          const vId = v.uid;
          const parentIdSnap = await firebaseDB
            .collection('users')
            .doc(vId)
            .collection('parents')
            .get();
          const parentIds = parentIdSnap.docs.map((d) => d.id);
          if (!parentIds.length) {
            return [vId, { count: 0, names: [] as string[] }] as const;
          }
          const parentDocs = await Promise.all(
            parentIds.map((id) => firebaseDB.collection('users').doc(id).get()),
          );
          const names = parentDocs
            .filter((d) => d.exists)
            .map((d) => (d.data() as any)?.parentName || (d.data() as any)?.email || d.id)
            .filter(Boolean);
          return [vId, { count: parentIds.length, names }] as const;
        }),
      );

      const nextParentsByVolunteer: Record<string, { count: number; names: string[] }> = {};
      for (const [vid, info] of parentMaps) nextParentsByVolunteer[vid] = info;
      setParentsByVolunteer(nextParentsByVolunteer);
    } catch (e) {
      console.error('AdminVolunteerList load error:', e);
      Alert.alert('Error', 'Failed to load volunteer list.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      // Refresh whenever we come back from "Add New Volunteer"
      loadVolunteers();
      return () => {};
    }, [loadVolunteers]),
  );

  const toggleExpand = (volunteerId: string) => {
    setExpandedVolunteerIds((prev) => ({ ...prev, [volunteerId]: !prev[volunteerId] }));
  };

  const renderItem = ({ item }: { item: ParentData }) => {
    const info = parentsByVolunteer[item.uid] || { count: 0, names: [] };
    const expanded = !!expandedVolunteerIds[item.uid];
    const phone = String(item.contactNumber || '').replace(/[^\d+]/g, '');

    return (
      <View style={styles.card}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => {
            navigation.navigate('ParentsAssignSelectParents', { volunteerId: item.uid });
          }}
        >
          <View style={styles.cardHeader}>
            <Text style={styles.name}>{item.parentName}</Text>
            <MaterialIcons name="chevron-right" size={20} color={COLORS.primary} />
          </View>
          <Text style={styles.email}>{item.email}</Text>

          <View style={styles.metaRow}>
            <TouchableOpacity
              style={styles.parentsCountPill}
              activeOpacity={0.85}
              onPress={() => toggleExpand(item.uid)}
            >
              <MaterialIcons name="group" size={16} color={COLORS.primary} />
              <Text style={styles.parentsCountText}>Parents: {info.count}</Text>
              <MaterialIcons
                name={expanded ? 'expand-less' : 'expand-more'}
                size={18}
                color={COLORS.primary}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.callButton, !phone ? { opacity: 0.45 } : null]}
              activeOpacity={0.85}
              disabled={!phone}
              onPress={async () => {
                if (!phone) return;
                const url = `tel:${phone}`;
                const canOpen = await Linking.canOpenURL(url);
                if (!canOpen) {
                  Alert.alert('Error', 'Calling is not supported on this device.');
                  return;
                }
                Linking.openURL(url);
              }}
            >
              <MaterialIcons name="phone" size={18} color={COLORS.primary} />
            </TouchableOpacity>
          </View>
        </TouchableOpacity>

        {expanded ? (
          <View style={styles.expandArea}>
            {info.names.length ? (
              info.names.map((n, idx) => (
                <View key={`${item.uid}_${idx}`} style={styles.parentChip}>
                  <Text style={styles.parentChipText}>{n}</Text>
                </View>
              ))
            ) : (
              <Text style={styles.noParentsText}>No parents assigned</Text>
            )}
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader
        title="Volunteer"
        showLogout={true}
        showDrawerIcon={showDrawer}
        onPressDrawerIcon={() => setDrawerVisible(true)}
      />
      <AdminDrawer visible={drawerVisible} onClose={() => setDrawerVisible(false)} />

      <View style={styles.content}>
        <TouchableOpacity
          style={styles.addButton}
          activeOpacity={0.9}
          onPress={() => navigation.navigate('AddNewVolunteer')}
        >
          <MaterialIcons name="person-add-alt-1" size={18} color={COLORS.white} />
          <Text style={styles.addButtonText}>Add New Volunteer</Text>
        </TouchableOpacity>

        <View style={styles.searchContainer}>
          <MaterialIcons name="search" size={20} color={COLORS.textLight} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by name, email or phone"
            placeholderTextColor={COLORS.textLight}
            value={search}
            onChangeText={setSearch}
          />
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>Loading volunteers...</Text>
          </View>
        ) : filtered.length === 0 ? (
          <View style={styles.emptyContainer}>
            <MaterialIcons name="people-alt" size={64} color={COLORS.textLight} />
            <Text style={styles.emptyText}>No volunteers found</Text>
          </View>
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={(item) => item.uid}
            renderItem={renderItem}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { flex: 1, paddingHorizontal: 16, paddingTop: 12 },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 12,
    marginBottom: 12,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 2,
  },
  addButtonText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.white,
    fontWeight: '700',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 12,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 1,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.text,
  },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { ...TYPOGRAPHY.bodySmall, color: COLORS.textLight, marginTop: 8 },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  emptyText: { ...TYPOGRAPHY.heading2, color: COLORS.text, marginTop: 12 },
  listContent: { paddingBottom: 16 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  name: { ...TYPOGRAPHY.heading3, color: COLORS.text },
  email: { ...TYPOGRAPHY.bodySmall, color: COLORS.textLight, marginTop: 4 },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
    gap: 12,
  },
  parentsCountPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 106, 0, 0.08)',
  },
  parentsCountText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.text,
    fontWeight: '700',
    flex: 1,
  },
  callButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 106, 0, 0.10)',
  },
  expandArea: {
    marginTop: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  parentChip: {
    backgroundColor: COLORS.tabBackground,
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  parentChipText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.text,
    fontWeight: '600',
  },
  noParentsText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textLight,
  },
});

