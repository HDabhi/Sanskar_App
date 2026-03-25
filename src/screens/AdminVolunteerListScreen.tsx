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

  const renderItem = ({ item }: { item: ParentData }) => (
    <TouchableOpacity
      style={styles.card}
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
        <View style={styles.metaItem}>
          <MaterialIcons name="work-outline" size={14} color={COLORS.textLight} />
          <Text style={styles.metaText}>{item.occupation || '—'}</Text>
        </View>
        <View style={styles.metaItem}>
          <MaterialIcons name="phone" size={14} color={COLORS.textLight} />
          <Text style={styles.metaText}>{item.contactNumber || '—'}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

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
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  metaText: { ...TYPOGRAPHY.caption, color: COLORS.textLight, flexShrink: 1 },
});

