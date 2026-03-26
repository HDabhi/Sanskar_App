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

interface ParentListItem extends ParentData {
  assignedVolunteerName?: string;
}

export const AdminParentListScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute<any>();
  const [parents, setParents] = useState<ParentListItem[]>([]);
  const [filteredParents, setFilteredParents] = useState<ParentListItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const showDrawer = !!route?.params?.showDrawer;
  const [drawerVisible, setDrawerVisible] = useState(false);

  const fetchParents = useCallback(async () => {
      try {
        setLoading(true);

        // Fetch all parents (users with role === 'parent')
        const snapshot = await firebaseDB
          .collection('users')
          .where('role', '==', 'parent')
          .get();

        const rawList: ParentListItem[] = snapshot.docs.map((doc) => {
          const data = doc.data() as ParentData;
          return { ...data, uid: data.uid || doc.id };
        });

        const volunteerIds = Array.from(
          new Set(
            rawList
              .map((p) => p.assignedVolunteerId)
              .filter((id): id is string => Boolean(id)),
          ),
        );

        const volunteerNameMap: Record<string, string> = {};
        await Promise.all(
          volunteerIds.map(async (vid) => {
            const vDoc = await firebaseDB.collection('users').doc(vid).get();
            if (!vDoc.exists) {
              volunteerNameMap[vid] = vid;
              return;
            }
            const v = vDoc.data() as ParentData;
            volunteerNameMap[vid] = v.parentName || v.email || vid;
          }),
        );

        const list: ParentListItem[] = rawList.map((p) => ({
          ...p,
          assignedVolunteerName: p.assignedVolunteerId
            ? volunteerNameMap[p.assignedVolunteerId] || p.assignedVolunteerId
            : '',
        }));

        setParents(list);
        setFilteredParents(list);
      } catch (error) {
        console.error('Error loading parents:', error);
        Alert.alert('Error', 'Failed to load parent list.');
      } finally {
        setLoading(false);
      }
  }, []);

  useFocusEffect(
    useCallback(() => {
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
    (navigation as any).navigate('AdminParentReports', {
      parentId: parent.uid,
      parentName: parent.parentName,
      parentEmail: parent.email,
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
        <View style={styles.assignedRow}>
          <MaterialIcons
            name="volunteer-activism"
            size={16}
            color={item.assignedVolunteerId ? COLORS.primary : COLORS.textLight}
          />
          <Text style={styles.assignedText}>
            {item.assignedVolunteerId
              ? `Assigned to: ${item.assignedVolunteerName || '—'}`
              : 'Unassigned'}
          </Text>
        </View>
        <TouchableOpacity
          style={[
            styles.callButton,
            !item.contactNumber ? { opacity: 0.45 } : null,
          ]}
          activeOpacity={0.85}
          disabled={!item.contactNumber}
          onPress={async () => {
            const phone = String(item.contactNumber || '').replace(/[^\d+]/g, '');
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
  );

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader
        title="Parents"
        showLogout={true}
        showDrawerIcon={showDrawer}
        onPressDrawerIcon={() => setDrawerVisible(true)}
      />
      <AdminDrawer visible={drawerVisible} onClose={() => setDrawerVisible(false)} />

      <View style={styles.content}>
        <TouchableOpacity
          style={styles.addParentButton}
          activeOpacity={0.9}
          onPress={() => (navigation as any).navigate('AdminAddParent')}
        >
          <MaterialIcons name="person-add-alt-1" size={18} color={COLORS.white} />
          <Text style={styles.addParentButtonText}>Add New Parent</Text>
        </TouchableOpacity>

        <View style={styles.searchContainer}>
          <MaterialIcons
            name="search"
            size={20}
            color={COLORS.textLight}
          />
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
              Make sure parent accounts are created and have role set to
              "parent" in Firestore.
            </Text>
          </View>
        ) : (
          <FlatList
            data={filteredParents}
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
  addParentButton: {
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
  addParentButtonText: {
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
  assignedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  assignedText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.text,
    flexShrink: 1,
    fontWeight: '700',
  },
  cardMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  callButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 106, 0, 0.10)',
  },
});

