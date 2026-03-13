import React, { useEffect, useState } from 'react';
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
import { useNavigation } from '@react-navigation/native';
import { firebaseDB } from '../config/firebase';
import { COLORS } from '../theme/colors';
import { TYPOGRAPHY } from '../theme/typography';
import { AppHeader } from '../components/AppHeader';
import { ParentData } from '../services/authService';

interface ParentListItem extends ParentData {}

export const AdminParentListScreen: React.FC = () => {
  const navigation = useNavigation();
  const [parents, setParents] = useState<ParentListItem[]>([]);
  const [filteredParents, setFilteredParents] = useState<ParentListItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchParents = async () => {
      try {
        setLoading(true);

        // Fetch all parents with role === 'parent'
        const snapshot = await firebaseDB
          .collection('parents')
          .where('role', '==', 'parent')
          .get();

        const list: ParentListItem[] = snapshot.docs.map((doc) => ({
          ...(doc.data() as ParentData),
        }));

        setParents(list);
        setFilteredParents(list);
      } catch (error) {
        console.error('Error loading parents:', error);
        Alert.alert('Error', 'Failed to load parent list.');
      } finally {
        setLoading(false);
      }
    };

    fetchParents();
  }, []);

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
        <View style={styles.metaItem}>
          <MaterialIcons
            name="work-outline"
            size={14}
            color={COLORS.textLight}
          />
          <Text style={styles.metaText}>{item.occupation}</Text>
        </View>
        <View style={styles.metaItem}>
          <MaterialIcons
            name="phone"
            size={14}
            color={COLORS.textLight}
          />
          <Text style={styles.metaText}>{item.contactNumber}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader title="Parents" showLogout={true} />

      <View style={styles.content}>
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

