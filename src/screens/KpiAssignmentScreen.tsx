import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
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
import {
  FirestoreMainCategory,
  FirestoreQuestion,
  FirestoreSubCategory,
} from '../services/firestoreService';

type PickerKey = 'parents' | null;

type MainCategoryCache = {
  subCategories: FirestoreSubCategory[];
  questions: FirestoreQuestion[];
};

const toggleMultiSelect = (
  value: string,
  current: string[],
  setFn: (next: string[]) => void,
) => {
  if (current.includes(value)) {
    setFn(current.filter((v) => v !== value));
  } else {
    setFn([...current, value]);
  }
};

/**
 * One logical assignment per parent: reuse an existing kpiAssignments doc when present
 * (prefers latest by `createdAt`), otherwise create a new document.
 */
const resolveParentKpiAssignmentRef = async (parentId: string) => {
  const colRef = firebaseDB
    .collection('users')
    .doc(parentId)
    .collection('kpiAssignments');

  const snap = await colRef.get();
  if (snap.empty) {
    const newId = `${Date.now()}_${Math.random().toString(16).slice(2)}`;
    return { ref: colRef.doc(newId), isNew: true };
  }

  let bestDoc = snap.docs[0];
  let bestTime = Number(bestDoc.data()?.createdAt ?? 0);
  for (const d of snap.docs) {
    const t = Number(d.data()?.createdAt ?? 0);
    if (t >= bestTime) {
      bestTime = t;
      bestDoc = d;
    }
  }
  return { ref: bestDoc.ref, isNew: false };
};

export const KpiAssignmentScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { logout, currentUser } = useAuth();
  const route = useRoute<any>();

  const [loading, setLoading] = useState(false);
  const [openPicker, setOpenPicker] = useState<PickerKey>(null);

  const volunteerId: string | null = route?.params?.volunteerId || null;
  const [volunteerInfo, setVolunteerInfo] = useState<ParentData | null>(null);

  // Data sources
  const [volunteerParents, setVolunteerParents] = useState<ParentData[]>([]);
  const [mainCategories, setMainCategories] = useState<FirestoreMainCategory[]>([]);
  const [subCategories, setSubCategories] = useState<FirestoreSubCategory[]>([]);
  const [questionsForMain, setQuestionsForMain] = useState<FirestoreQuestion[]>([]);

  // Selections: question IDs per main category (persists when switching Sanskar ↔ Shikshan, etc.)
  const [selectionByMain, setSelectionByMain] = useState<
    Record<string, { questionIds: string[] }>
  >({});
  /** Cached sub/questions per main so Save can build payload without re-fetching visited mains */
  const [dataByMain, setDataByMain] = useState<Record<string, MainCategoryCache>>({});

  const [selectedParentIds, setSelectedParentIds] = useState<string[]>([]);
  const [selectedMainCategoryId, setSelectedMainCategoryId] = useState<string | null>(null);

  const selectedQuestionIds = selectedMainCategoryId
    ? selectionByMain[selectedMainCategoryId]?.questionIds ?? []
    : [];

  const selectedSubCategoryIds = useMemo(() => {
    if (!selectedMainCategoryId || !questionsForMain.length) return [];
    const set = new Set<string>();
    for (const q of questionsForMain) {
      if (selectedQuestionIds.includes(q.id)) set.add(q.subCategoryId);
    }
    return Array.from(set);
  }, [selectedMainCategoryId, questionsForMain, selectedQuestionIds]);

  const updateQuestionsForCurrentMain = (
    updater: (prev: string[]) => string[],
  ) => {
    const mainId = selectedMainCategoryId;
    if (!mainId) return;
    setSelectionByMain((prev) => {
      const cur = prev[mainId]?.questionIds ?? [];
      const next = updater(cur);
      return { ...prev, [mainId]: { questionIds: next } };
    });
  };

  const assignmentTotals = useMemo(() => {
    let totalQuestions = 0;
    let totalSubCategories = 0;
    const mainTitlesWithSelection: string[] = [];

    for (const m of mainCategories) {
      const qids = selectionByMain[m.id]?.questionIds ?? [];
      if (!qids.length) continue;
      totalQuestions += qids.length;
      mainTitlesWithSelection.push(m.title || m.id);

      const cached = dataByMain[m.id];
      if (cached?.questions?.length) {
        const subSet = new Set<string>();
        for (const q of cached.questions) {
          if (qids.includes(q.id)) subSet.add(q.subCategoryId);
        }
        totalSubCategories += subSet.size;
      }
    }

    return {
      totalQuestions,
      totalSubCategories,
      mainTitlesWithSelection,
    };
  }, [mainCategories, selectionByMain, dataByMain]);

  const selectedQuestionCount = assignmentTotals.totalQuestions;
  const volunteerDisplayName = volunteerInfo?.parentName || '';
  const volunteerDisplayEmail = volunteerInfo?.email || '';

  const getMainCategoryEmoji = (title: string) => {
    const t = String(title || '').toLowerCase();
    if (t.includes('sanskar')) return '🕉️';
    if (t.includes('shikshan')) return '📚';
    if (t.includes('swasthya')) return '💪';
    return '•';
  };

  const [expandedSubCategoryId, setExpandedSubCategoryId] = useState<string | null>(null);

  useEffect(() => {
    if (!openPicker) return;
    // Close picker when navigating away.
    return () => setOpenPicker(null);
  }, [navigation, openPicker]);

  // Bootstrap main categories only
  useEffect(() => {
    let cancelled = false;

    const bootstrap = async () => {
      try {
        setLoading(true);

        const mainSnap = await firebaseDB.collection('mainCategories').get();
        const mainList: FirestoreMainCategory[] = mainSnap.docs.map((doc) => ({
          id: doc.id,
          ...(doc.data() as any),
        }));
        mainList.sort((a, b) => (a.order || 0) - (b.order || 0));

        if (cancelled) return;
        setMainCategories(mainList);
        const defaultMain =
          mainList.find(
            (m) =>
              typeof m.title === 'string' &&
              m.title.toLowerCase().includes('sanskar'),
          ) || mainList[0];
        setSelectedMainCategoryId(defaultMain?.id || null);
      } catch (e) {
        console.error('KPI Assignment bootstrap error:', e);
        Alert.alert('Error', 'Failed to load KPI assignment options.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    bootstrap();
    return () => {
      cancelled = true;
    };
  }, []);

  // Load volunteer info for the label
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!volunteerId) {
        setVolunteerInfo(null);
        return;
      }
      try {
        const doc = await firebaseDB.collection('users').doc(volunteerId).get();
        if (!doc.exists) return;
        const data = doc.data() as ParentData;
        if (cancelled) return;
        setVolunteerInfo(data);
      } catch (e) {
        console.error('Fetch volunteer info error:', e);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [volunteerId]);

  // Fetch parents for selected volunteer
  useEffect(() => {
    if (!volunteerId) {
      setVolunteerParents([]);
      setSelectedParentIds([]);
      return;
    }

    let cancelled = false;

    const fetchParents = async () => {
      try {
        setLoading(true);

        const parentIdSnap = await firebaseDB
          .collection('users')
          .doc(volunteerId)
          .collection('parents')
          .get();

        const parentIds = parentIdSnap.docs.map((d) => d.id);
        if (!parentIds.length) {
          if (!cancelled) {
            setVolunteerParents([]);
            setSelectedParentIds([]);
          }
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

        if (cancelled) return;
        setVolunteerParents(parentList);
        setSelectedParentIds((prev) => prev.filter((id) => parentIds.includes(id)));
      } catch (e) {
        console.error('Fetch volunteer parents error:', e);
        Alert.alert('Error', 'Failed to load parents for the selected volunteer.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchParents();
    return () => {
      cancelled = true;
    };
  }, [volunteerId]);

  // Load sub categories + questions when main category changes
  useEffect(() => {
    if (!selectedMainCategoryId) {
      setSubCategories([]);
      setQuestionsForMain([]);
      setExpandedSubCategoryId(null);
      return;
    }

    let cancelled = false;
    const mainId = selectedMainCategoryId;

    const load = async () => {
      try {
        setLoading(true);

        const [subSnap, qSnap] = await Promise.all([
          firebaseDB
            .collection('subCategories')
            .where('mainCategoryId', '==', mainId)
            .get(),
          firebaseDB
            .collection('questions')
            .where('mainCategoryId', '==', mainId)
            .get(),
        ]);

        const subList: FirestoreSubCategory[] = subSnap.docs
          .map((doc) => ({
            id: doc.id,
            ...(doc.data() as any),
          }))
          .sort((a, b) => (a.order || 0) - (b.order || 0));

        const qList: FirestoreQuestion[] = qSnap.docs
          .map((doc) => ({
            id: doc.id,
            ...(doc.data() as any),
          }))
          .sort((a, b) => (a.order || 0) - (b.order || 0));

        if (cancelled) return;
        setSubCategories(subList);
        setQuestionsForMain(qList);
        setDataByMain((prev) => ({
          ...prev,
          [mainId]: { subCategories: subList, questions: qList },
        }));
        setExpandedSubCategoryId(null);

        const validQuestionIds = new Set(qList.map((q) => q.id));
        setSelectionByMain((prev) => {
          const existing = prev[mainId]?.questionIds ?? [];
          const filtered = existing.filter((id) => validQuestionIds.has(id));
          const unchanged =
            filtered.length === existing.length &&
            filtered.every((id, i) => id === existing[i]);
          if (unchanged) return prev;

          const next = { ...prev };
          if (filtered.length) next[mainId] = { questionIds: filtered };
          else delete next[mainId];
          return next;
        });
      } catch (e) {
        console.error('Load main category data error:', e);
        Alert.alert('Error', 'Failed to load sub categories/questions.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [selectedMainCategoryId]);

  const handleLogout = async () => {
    Alert.alert(
      'Logout Confirmation',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              await logout();
            } catch (e) {
              Alert.alert('Error', 'Failed to logout. Please try again.');
            } finally {
              setLoading(false);
            }
          },
        },
      ],
      { cancelable: true },
    );
  };

  const handleAssign = async () => {
    if (!volunteerId) {
      Alert.alert('Missing', 'Volunteer information missing.');
      return;
    }
    if (!selectedParentIds.length) {
      Alert.alert('Missing', 'Please select at least one parent.');
      return;
    }
    const mainsWithQuestions = mainCategories.filter(
      (m) => (selectionByMain[m.id]?.questionIds ?? []).length > 0,
    );
    if (!mainsWithQuestions.length) {
      Alert.alert(
        'Missing',
        'Please select at least one question in one or more main categories.',
      );
      return;
    }

    try {
      setLoading(true);

      const adminUid = currentUser?.uid || '';

      const fetchMainCategoryData = async (
        mainId: string,
      ): Promise<MainCategoryCache> => {
        const [subSnap, qSnap] = await Promise.all([
          firebaseDB
            .collection('subCategories')
            .where('mainCategoryId', '==', mainId)
            .get(),
          firebaseDB
            .collection('questions')
            .where('mainCategoryId', '==', mainId)
            .get(),
        ]);
        const subList: FirestoreSubCategory[] = subSnap.docs
          .map((doc) => ({
            id: doc.id,
            ...(doc.data() as any),
          }))
          .sort((a, b) => (a.order || 0) - (b.order || 0));
        const qList: FirestoreQuestion[] = qSnap.docs
          .map((doc) => ({
            id: doc.id,
            ...(doc.data() as any),
          }))
          .sort((a, b) => (a.order || 0) - (b.order || 0));
        return { subCategories: subList, questions: qList };
      };

      const selectionsPayload = await Promise.all(
        mainsWithQuestions.map(async (main) => {
          const questionIds = selectionByMain[main.id]?.questionIds ?? [];
          let cache = dataByMain[main.id];
          if (!cache) {
            cache = await fetchMainCategoryData(main.id);
          }
          const { subCategories: subs, questions: qs } = cache;

          const subCategoryIds = new Set<string>();
          for (const qid of questionIds) {
            const q = qs.find((x) => x.id === qid);
            if (q) subCategoryIds.add(q.subCategoryId);
          }

          const subCategories = Array.from(subCategoryIds)
            .map((subCategoryId) => {
              const subCategoryTitle =
                subs.find((s) => s.id === subCategoryId)?.title || '';
              const qIdsForSub = qs
                .filter(
                  (q) =>
                    q.subCategoryId === subCategoryId &&
                    questionIds.includes(q.id),
                )
                .map((q) => q.id);
              if (!qIdsForSub.length) return null;
              return { subCategoryId, subCategoryTitle, questionIds: qIdsForSub };
            })
            .filter(Boolean);

          return {
            mainCategoryId: main.id,
            mainCategoryTitle: main.title || '',
            subCategories,
          };
        }),
      );

      await Promise.all(
        selectedParentIds.map(async (parentId) => {
          const { ref, isNew } = await resolveParentKpiAssignmentRef(parentId);
          const payload: Record<string, unknown> = {
            assignmentId: ref.id,
            updatedAt: Date.now(),
            assignedBy: { uid: adminUid, role: 'admin' },
            volunteerId,
            selections: selectionsPayload,
          };
          if (isNew) {
            payload.createdAt = Date.now();
          }
          await ref.set(payload, { merge: true });
        }),
      );

      Alert.alert(
        'Saved',
        `KPI assigned to ${selectedParentIds.length} parent(s).`,
      );
      navigation.goBack();
    } catch (e) {
      console.error('Save & Assign KPI error:', e);
      Alert.alert('Error', 'Failed to save KPI assignment.');
    } finally {
      setLoading(false);
    }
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
          <Text style={styles.headerTitle}>KPI Assignment</Text>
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

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.loadingInline}>
            <ActivityIndicator size="small" color={COLORS.primary} />
            <Text style={styles.loadingText}>Loading...</Text>
          </View>
        ) : null}

        {/* Volunteer label (no dropdown here) */}
        <View style={styles.volunteerLabelBlock}>
          <Text style={styles.volunteerLabelTitle}>Volunteer</Text>
          <Text style={styles.volunteerLabelValue}>
            {volunteerDisplayName || '—'}
          </Text>
          {volunteerDisplayEmail ? (
            <Text style={styles.volunteerLabelEmail}>{volunteerDisplayEmail}</Text>
          ) : null}
        </View>

        {/* Parents multi */}
        <View style={styles.fieldBlock}>
          <Text style={styles.fieldLabel}>Parents</Text>
          <TouchableOpacity
            style={[
              styles.dropdownField,
              !volunteerId && styles.dropdownFieldDisabled,
            ]}
            activeOpacity={0.85}
            onPress={() => {
              if (!volunteerId) return;
              setOpenPicker((p) => (p === 'parents' ? null : 'parents'));
            }}
          >
            <Text style={styles.dropdownFieldText}>
              {selectedParentIds.length ? `${selectedParentIds.length} selected` : 'Select parents'}
            </Text>
            <MaterialIcons name="expand-more" size={20} color={COLORS.textLight} />
          </TouchableOpacity>

          {openPicker === 'parents' && volunteerId ? (
            <ScrollView style={styles.pickerList} nestedScrollEnabled>
              {volunteerParents.length ? (
                volunteerParents.map((p) => (
                  <TouchableOpacity
                    key={p.uid}
                    style={styles.pickerRow}
                    activeOpacity={0.85}
                    onPress={() => toggleMultiSelect(p.uid, selectedParentIds, setSelectedParentIds)}
                  >
                    <MaterialIcons
                      name={
                        selectedParentIds.includes(p.uid)
                          ? 'check-box'
                          : 'check-box-outline-blank'
                      }
                      size={18}
                      color={COLORS.primary}
                    />
                    <View style={styles.pickerRowTextWrap}>
                      <Text style={styles.pickerRowTitle}>{p.parentName}</Text>
                      <Text style={styles.pickerRowSubText}>{p.email}</Text>
                    </View>
                  </TouchableOpacity>
                ))
              ) : (
                <Text style={styles.emptyPickerText}>
                  No parents linked to this volunteer yet.
                </Text>
              )}
            </ScrollView>
          ) : null}
        </View>

        {/* Main Categories as tiles (no dropdown) */}
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionLabel}>Main Category</Text>
          <View style={styles.mainTilesRow}>
            {mainCategories.map((c) => {
              const selected = c.id === selectedMainCategoryId;
              const emoji = getMainCategoryEmoji(c.title);
              return (
                <TouchableOpacity
                  key={c.id}
                  style={[
                    styles.mainTile,
                    selected ? styles.mainTileSelected : styles.mainTileUnselected,
                  ]}
                  activeOpacity={0.85}
                  onPress={() => {
                    setSelectedMainCategoryId(c.id);
                    setExpandedSubCategoryId(null);
                  }}
                >
                  <Text style={styles.mainTileEmoji}>{emoji}</Text>
                  <Text style={selected ? styles.mainTileTextSelected : styles.mainTileTextUnselected}>
                    {c.title}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Sub Categories & Questions as accordions */}
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionLabel}>Sub Categories & Questions</Text>
          {!selectedMainCategoryId ? (
            <View style={styles.emptyInline}>
              <Text style={styles.emptyInlineText}>Select a main category</Text>
            </View>
          ) : subCategories.length ? (
            <View style={styles.accordionList}>
              {subCategories.map((s) => {
                const subQuestions = questionsForMain.filter(
                  (q) => q.subCategoryId === s.id,
                );
                const total = subQuestions.length;
                const selectedCount = subQuestions.filter((q) =>
                  selectedQuestionIds.includes(q.id),
                ).length;
                const isAnySelected = selectedCount > 0;
                const isAllSelected = total > 0 && selectedCount === total;
                const expanded = expandedSubCategoryId === s.id;

                const handleToggleAllQuestions = () => {
                  const questionIds = subQuestions.map((q) => q.id);
                  if (!questionIds.length) return;

                  updateQuestionsForCurrentMain((cur) =>
                    isAllSelected
                      ? cur.filter((id) => !questionIds.includes(id))
                      : Array.from(new Set([...cur, ...questionIds])),
                  );
                };

                const handleToggleQuestion = (qId: string) => {
                  const isSelected = selectedQuestionIds.includes(qId);
                  updateQuestionsForCurrentMain((cur) =>
                    isSelected
                      ? cur.filter((id) => id !== qId)
                      : [...cur, qId],
                  );
                };

                return (
                  <View key={s.id} style={styles.subAccordionCard}>
                    <TouchableOpacity
                      style={styles.subAccordionHeader}
                      activeOpacity={0.9}
                      onPress={() =>
                        setExpandedSubCategoryId(expanded ? null : s.id)
                      }
                    >
                      <MaterialIcons
                        name={
                          isAnySelected
                            ? 'check-box'
                            : 'check-box-outline-blank'
                        }
                        size={22}
                        color={COLORS.primary}
                      />
                      <Text style={styles.subAccordionTitle}>
                        {s.title}
                      </Text>

                      <View style={styles.subAccordionRight}>
                        <Text style={styles.subAccordionCount}>
                          {selectedCount}/{total} Q
                        </Text>
                        <MaterialIcons
                          name={expanded ? 'expand-less' : 'expand-more'}
                          size={22}
                          color={COLORS.primary}
                        />
                      </View>
                    </TouchableOpacity>

                    {expanded && (
                      <View style={styles.subAccordionBody}>
                        <TouchableOpacity
                          style={styles.selectAllRow}
                          activeOpacity={0.85}
                          onPress={handleToggleAllQuestions}
                        >
                          <MaterialIcons
                            name={isAllSelected ? 'check-box' : 'check-box-outline-blank'}
                            size={20}
                            color={COLORS.primary}
                          />
                          <Text style={styles.selectAllText}>Select all questions</Text>
                        </TouchableOpacity>

                        {subQuestions.map((q) => {
                          const checked = selectedQuestionIds.includes(q.id);
                          return (
                            <TouchableOpacity
                              key={q.id}
                              style={styles.questionRow}
                              activeOpacity={0.8}
                              onPress={() => handleToggleQuestion(q.id)}
                            >
                              <MaterialIcons
                                name={checked ? 'check-box' : 'check-box-outline-blank'}
                                size={20}
                                color={COLORS.primary}
                              />
                              <Text style={styles.questionText}>{q.text}</Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          ) : (
            <View style={styles.emptyInline}>
              <Text style={styles.emptyInlineText}>No sub categories found</Text>
            </View>
          )}
        </View>

        {/* Assignment Summary + Save */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Assignment Summary</Text>

          <View style={styles.summaryRow}>
            <MaterialIcons name="group" size={18} color={COLORS.primary} />
            <Text style={styles.summaryRowText}>
              Parents: {selectedParentIds.length}
            </Text>
          </View>

          <View style={styles.summaryRow}>
            <MaterialIcons name="category" size={18} color={COLORS.primary} />
            <Text style={styles.summaryRowText}>
              Main categories (with selections):{' '}
              {assignmentTotals.mainTitlesWithSelection.length
                ? assignmentTotals.mainTitlesWithSelection.join(', ')
                : '—'}
            </Text>
          </View>

          <View style={styles.summaryRow}>
            <MaterialIcons name="playlist-add" size={18} color={COLORS.primary} />
            <Text style={styles.summaryRowText}>
              Sub categories (total):{' '}
              {assignmentTotals.totalSubCategories ||
                (selectedSubCategoryIds.length
                  ? `${selectedSubCategoryIds.length} (current view)`
                  : '0')}
            </Text>
          </View>

          <View style={styles.summaryRow}>
            <MaterialIcons name="question-answer" size={18} color={COLORS.primary} />
            <Text style={styles.summaryRowText}>
              Questions (all mains): {selectedQuestionCount}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={[
            styles.saveAssignButton,
            loading && { opacity: 0.7 },
          ]}
          activeOpacity={0.85}
          onPress={handleAssign}
          disabled={loading}
        >
          <MaterialIcons name="save" size={20} color={COLORS.white} />
          <Text style={styles.saveAssignButtonText}>Save & Assign KPI</Text>
        </TouchableOpacity>

        <View style={{ height: 24 }} />
      </ScrollView>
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
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 18,
  },
  loadingInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  loadingText: { ...TYPOGRAPHY.bodySmall, color: COLORS.textLight },
  fieldBlock: {
    marginBottom: 12,
  },
  fieldLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textLight,
    marginBottom: 8,
  },
  volunteerLabelBlock: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  volunteerLabelTitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textLight,
    marginBottom: 6,
  },
  volunteerLabelValue: {
    ...TYPOGRAPHY.heading4,
    color: COLORS.text,
  },
  volunteerLabelEmail: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textLight,
    marginTop: 6,
  },
  dropdownField: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 44,
  },
  dropdownFieldDisabled: {
    opacity: 0.6,
  },
  dropdownFieldText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.text,
    flex: 1,
    paddingRight: 10,
  },
  pickerList: {
    maxHeight: 180,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    marginTop: 8,
    backgroundColor: COLORS.white,
  },
  pickerRow: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pickerRowTextWrap: {
    flex: 1,
  },
  pickerRowTitle: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.text,
    fontWeight: '600',
  },
  pickerRowSubText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textLight,
    marginTop: 2,
  },
  emptyPickerText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textLight,
    padding: 12,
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
    marginTop: 10,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 2,
  },
  assignButtonText: {
    ...TYPOGRAPHY.buttonText,
  },
  summaryCard: {
    marginTop: 14,
    backgroundColor: '#FFF5EE',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  summaryTitle: {
    ...TYPOGRAPHY.heading4,
    color: COLORS.primary,
    marginBottom: 12,
    fontWeight: '700',
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  summaryRowText: {
    ...TYPOGRAPHY.bodyLarge,
    color: COLORS.text,
    fontWeight: '600',
  },
  saveAssignButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 2,
    flexDirection: 'row',
  },
  saveAssignButtonText: {
    ...TYPOGRAPHY.buttonText,
    marginLeft: 8,
  },
  sectionBlock: {
    marginTop: 14,
    marginBottom: 12,
  },
  sectionLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textLight,
    marginBottom: 10,
    fontWeight: '600',
  },
  emptyInline: {
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyInlineText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textLight,
    fontWeight: '600',
  },
  mainTilesRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  mainTile: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mainTileSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  mainTileUnselected: {
    backgroundColor: COLORS.white,
  },
  mainTileEmoji: {
    fontSize: 28,
    marginBottom: 8,
  },
  mainTileTextSelected: {
    ...TYPOGRAPHY.heading4,
    color: COLORS.white,
    textAlign: 'center',
  },
  mainTileTextUnselected: {
    ...TYPOGRAPHY.heading4,
    color: COLORS.textLight,
    textAlign: 'center',
  },
  accordionList: {
    gap: 12,
  },
  subAccordionCard: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  subAccordionHeader: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: COLORS.background,
  },
  subAccordionTitle: {
    flex: 1,
    ...TYPOGRAPHY.heading4,
    color: COLORS.text,
  },
  subAccordionRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  subAccordionCount: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textLight,
    fontWeight: '700',
  },
  subAccordionBody: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  selectAllRow: {
    backgroundColor: COLORS.secondary,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  selectAllText: {
    ...TYPOGRAPHY.bodyLarge,
    color: COLORS.textLight,
    fontWeight: '700',
  },
  questionRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 8,
  },
  questionText: {
    flex: 1,
    ...TYPOGRAPHY.bodyLarge,
    color: COLORS.text,
    lineHeight: 20,
  },
});

