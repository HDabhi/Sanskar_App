import React, { useCallback, useState } from 'react';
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
import { useAuth } from '../context/AuthContext';

interface ParentListItem extends ParentData {}

export const VolunteerParentListScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute<any>();
  const { currentUser } = useAuth();
  const [parents, setParents] = useState<ParentListItem[]>([]);
  const [filteredParents, setFilteredParents] = useState<ParentListItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const showDrawer = !!route?.params?.showDrawer;
  const [drawerVisible, setDrawerVisible] = useState(false);

  const fetchParents = useCallback(async () => {
    try {
      setLoading(true);

      const volunteerId = currentUser?.uid;
      if (!volunteerId) {
        setParents([]);
        setFilteredParents([]);
        return;
      }

      const parentIdSnap = await firebaseDB
        .collection('users')
        .doc(volunteerId)
        .collection('parents')
        .get();

      const parentIds = parentIdSnap.docs.map((d) => d.id);
      if (!parentIds.length) {
        setParents([]);
        setFilteredParents([]);
        return;
      }

      const parentDocs = await Promise.all(
        parentIds.map((id) => firebaseDB.collection('users').doc(id).get()),
      );

      const list: ParentListItem[] = parentDocs
        .filter((d) => d.exists)
        .map((d) => {
          const data = d.data() as ParentData;
          return { ...data, uid: data.uid || d.id };
        })
        .filter((p) => p.role === 'parent');

      setParents(list);
      const term = search.trim().toLowerCase();
      if (!term) setFilteredParents(list);
      else {
        setFilteredParents(
          list.filter(
            (p) =>
              p.parentName.toLowerCase().includes(term) ||
              p.email.toLowerCase().includes(term) ||
              p.contactNumber.toLowerCase().includes(term),
          ),
        );
      }
    } catch (error) {
      console.error('Error loading parents (volunteer):', error);
      Alert.alert('Error', 'Failed to load parent list.');
    } finally {
      setLoading(false);
    }
  }, [currentUser?.uid, search]);

  useFocusEffect(
    useCallback(() => {
      // Refresh when returning from "Add New Parent"
      fetchParents();
      return () => {};
    }, [fetchParents]),
  );

  const handleSearchChange = (text: string) => {
    setSearch(text);
    const term = text.toLowerCase();
    if (!term) {
      setFilteredParents(parents);
      return;
    }

    setFilteredParents(
      parents.filter(
        (p) =>
          p.parentName.toLowerCase().includes(term) ||
          p.email.toLowerCase().includes(term) ||
          p.contactNumber.toLowerCase().includes(term),
      ),
    );
  };

  const handleSelectParent = (parent: ParentListItem) => {
    if (showDrawer) {
      (navigation as any).navigate('AdminParentReports', {
        parentId: parent.uid,
        parentName: parent.parentName,
        parentEmail: parent.email,
      });
      return;
    }

    // Open KPI/tabs for selected parent.
    (navigation as any).navigate('VolunteerParentTabs', {
      parentId: parent.uid,
      parentName: parent.parentName,
      parentEmail: parent.email,
      showBackButton: true,
    });
  };

  const renderItem = ({ item }: { item: ParentListItem }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => handleSelectParent(item)}
      activeOpacity={0.8}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.parentName}>{item.parentName}</Text>
        <MaterialIcons name="chevron-right" size={20} color={COLORS.primary} />
      </View>
      <Text style={styles.parentEmail}>{item.email}</Text>
      <View style={styles.cardMetaRow}>
        <View style={styles.metaItem}>
          <MaterialIcons
            name="work-outline"
            size={14}
            color={COLORS.textLight}
          />
          <Text style={styles.metaText}>{item.occupation}</Text>
        </View>
        <View style={styles.metaItem}>
          <MaterialIcons name="phone" size={14} color={COLORS.textLight} />
          <Text style={styles.metaText}>{item.contactNumber}</Text>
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
          style={styles.addVolunteerButton}
          activeOpacity={0.9}
          onPress={() => (navigation as any).navigate('VolunteerAddParent')}
        >
          <MaterialIcons name="person-add-alt-1" size={18} color={COLORS.white} />
          <Text style={styles.addVolunteerButtonText}>Add New Parent</Text>
        </TouchableOpacity>

        <View style={styles.searchContainer}>
          <MaterialIcons name="search" size={20} color={COLORS.textLight} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by name, email or phone"
            placeholderTextColor={COLORS.textLight}
            value={search}
            onChangeText={handleSearchChange}
          />
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>Loading parents...</Text>
          </View>
        ) : filteredParents.length === 0 ? (
          <View style={styles.emptyContainer}>
            <MaterialIcons
              name="people-alt"
              size={64}
              color={COLORS.textLight}
            />
            <Text style={styles.emptyText}>No parents found</Text>
            <Text style={styles.emptySubText}>
              Make sure parent accounts are created and have role set to "parent"
              in Firestore.
            </Text>
          </View>
        ) : (
          <FlatList
            data={filteredParents}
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
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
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
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 1,
  },
  addVolunteerButton: {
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
  addVolunteerButtonText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.white,
    fontWeight: '700',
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
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
  listContent: {
    paddingVertical: 8,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  parentName: {
    ...TYPOGRAPHY.heading4,
    color: COLORS.text,
  },
  parentEmail: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textLight,
    marginBottom: 6,
  },
  cardMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textLight,
  },
});

