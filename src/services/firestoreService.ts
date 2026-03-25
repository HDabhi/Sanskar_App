import { firebaseDB } from '../config/firebase';

export interface FirestoreMainCategory {
  id: string;
  title: string;
  description?: string;
  isActive?: boolean;
  order?: number;
}

export interface FirestoreSubCategory {
  id: string;
  title: string;
  titleHindi?: string;
  icon?: string;
  mainCategoryId: string;
  isActive?: boolean;
  maxScore?: number;
  order?: number;
}

export interface FirestoreQuestion {
  id: string;
  text: string;
  mainCategoryId: string;
  subCategoryId: string;
  isActive?: boolean;
  scoringType?: string;
  maxScore?: number;
  scoreNever?: number;
  scoreSometimes?: number;
  scoreAlways?: number;
  // Yes/No scoring
  scoreYes?: number;
  scoreNo?: number;
  // Generic 3-point rating with custom labels
  scoreOption1?: number;
  scoreOption2?: number;
  scoreOption3?: number;
  option1Label?: string;
  option2Label?: string;
  option3Label?: string;
  order?: number;
}

export interface SanskarKPICategory {
  id: string;
  title: string;
  emoji: string;
  questions: FirestoreQuestion[];
  mainCategoryId: string;
  mainCategoryTitle: string;
}

export interface DailySanskarReport {
  parentId: string;
  dateKey: string; // YYYY-MM-DD
  mainCategoryId: string;
  mainCategoryTitle: string;
  totalScore: number;
  maxScore: number;
  categoryData: Record<string, any>;
  submittedBy?: { uid: string; role: 'parent' | 'volunteer' | 'admin' };
  submittedAt?: number;
  createdAt: number;
  updatedAt: number;
}

export interface ShikhanKPICategory {
  id: string;
  title: string;
  emoji: string;
  questions: FirestoreQuestion[];
  mainCategoryId: string;
  mainCategoryTitle: string;
}

export interface DailyShikhanReport {
  parentId: string;
  dateKey: string; // YYYY-MM-DD
  mainCategoryId: string;
  mainCategoryTitle: string;
  totalScore: number;
  maxScore: number;
  categoryData: Record<string, any>;
  submittedBy?: { uid: string; role: 'parent' | 'volunteer' | 'admin' };
  submittedAt?: number;
  createdAt: number;
  updatedAt: number;
}

export interface SwasthyaKPICategory {
  id: string;
  title: string;
  emoji: string;
  questions: FirestoreQuestion[];
  mainCategoryId: string;
  mainCategoryTitle: string;
}

export interface KpiAssignmentSelectionSubCategory {
  subCategoryId: string;
  subCategoryTitle?: string;
  questionIds: string[];
}

export interface KpiAssignmentSelectionMainCategory {
  mainCategoryId: string;
  mainCategoryTitle?: string;
  subCategories: KpiAssignmentSelectionSubCategory[];
}

export interface DailySwasthyaReport {
  parentId: string;
  dateKey: string; // YYYY-MM-DD
  mainCategoryId: string;
  mainCategoryTitle: string;
  totalScore: number;
  maxScore: number;
  categoryData: Record<string, any>;
  submittedBy?: { uid: string; role: 'parent' | 'volunteer' | 'admin' };
  submittedAt?: number;
  createdAt: number;
  updatedAt: number;
}

/**
 * Load all sub categories and their questions for the
 * main category whose title contains the word "Sanskar".
 *
 * Firestore structure (from your screenshots):
 * - mainCategories: { id, title, ... }
 * - subCategories: { id, mainCategoryId, icon, title, ... }
 * - questions: { id, mainCategoryId, subCategoryId, text, ... }
 */
export const loadSanskarKPICategories = async (): Promise<SanskarKPICategory[]> => {
  // 1. Find the Sanskar main category
  const mainSnapshot = await firebaseDB.collection('mainCategories').get();

  const mainCategories: FirestoreMainCategory[] = mainSnapshot.docs.map((doc) => ({
    id: doc.id,
    ...(doc.data() as any),
  }));

  const sanskarMain = mainCategories.find(
    (mc) =>
      typeof mc.title === 'string' &&
      mc.title.toLowerCase().includes('sanskar'),
  );

  if (!sanskarMain) {
    return [];
  }

  // 2. Load all sub categories for this main category
  const subSnapshot = await firebaseDB
    .collection('subCategories')
    .where('mainCategoryId', '==', sanskarMain.id)
    .get();

    console.log('Sanskar sub categories:', subSnapshot.docs.map(doc => doc.data()));

  const subCategories: FirestoreSubCategory[] = subSnapshot.docs
    .map((doc) => ({
      id: doc.id,
      ...(doc.data() as any),
    }))
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  // 3. Load all questions for this main category
  const questionsSnapshot = await firebaseDB
    .collection('questions')
    .where('mainCategoryId', '==', sanskarMain.id)
    .get();

  const questions: FirestoreQuestion[] = questionsSnapshot.docs
    .map((doc) => ({
      id: doc.id,
      ...(doc.data() as any),
    }))
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  // Group questions by subCategoryId
  const questionsBySub: Record<string, FirestoreQuestion[]> = {};
  questions.forEach((q) => {
    if (!q.subCategoryId) {
      return;
    }
    if (!questionsBySub[q.subCategoryId]) {
      questionsBySub[q.subCategoryId] = [];
    }
    questionsBySub[q.subCategoryId].push(q);
  });

  // 4. Build KPI categories shaped for the existing UI
  const kpiCategories: SanskarKPICategory[] = subCategories.map((sub) => ({
    id: sub.id,
    title: sub.title,
    emoji: sub.icon || '',
    questions: questionsBySub[sub.id] || [],
    mainCategoryId: sanskarMain.id,
    mainCategoryTitle: sanskarMain.title,
  }));

  // Only keep sub categories that actually have questions
  return kpiCategories.filter((cat) => cat.questions.length > 0);
};

const resolveLatestKpiAssignment = async (
  parentId: string,
): Promise<{
  assignmentId: string;
  selections: KpiAssignmentSelectionMainCategory[];
} | null> => {
  const colRef = firebaseDB.collection('users').doc(parentId).collection('kpiAssignments');
  const snap = await colRef.get();
  if (snap.empty) return null;

  let bestDoc = snap.docs[0];
  let bestTime = Number(bestDoc.data()?.createdAt ?? bestDoc.data()?.updatedAt ?? 0);

  for (const d of snap.docs) {
    const t = Number(d.data()?.createdAt ?? d.data()?.updatedAt ?? 0);
    if (t >= bestTime) {
      bestTime = t;
      bestDoc = d;
    }
  }

  const data = bestDoc.data() as any;
  const selections = Array.isArray(data?.selections)
    ? (data.selections as KpiAssignmentSelectionMainCategory[])
    : [];

  return {
    assignmentId: bestDoc.id,
    selections,
  };
};

const loadAssignedKPICategories = async (params: {
  parentId: string;
  mainCategoryTitleIncludes: string;
}): Promise<{
  categories: Array<{
    id: string;
    title: string;
    emoji: string;
    questions: FirestoreQuestion[];
    mainCategoryId: string;
    mainCategoryTitle: string;
  }>;
}> => {
  const mainSnapshot = await firebaseDB.collection('mainCategories').get();
  const mainCategories: FirestoreMainCategory[] = mainSnapshot.docs.map((doc) => ({
    id: doc.id,
    ...(doc.data() as any),
  }));

  const keyword = params.mainCategoryTitleIncludes.toLowerCase();
  const main = mainCategories.find(
    (mc) => typeof mc.title === 'string' && mc.title.toLowerCase().includes(keyword),
  );
  if (!main) {
    return { categories: [] };
  }

  const assignment = await resolveLatestKpiAssignment(params.parentId);
  if (!assignment) {
    return { categories: [] };
  }

  const selectionForMain = assignment.selections.find((s) => s.mainCategoryId === main.id);
  if (!selectionForMain) {
    return { categories: [] };
  }

  const selectedSubCategoryIds = Array.from(
    new Set(
      (selectionForMain.subCategories ?? [])
        .map((s) => s.subCategoryId)
        .filter((id): id is string => typeof id === 'string' && id.length > 0),
    ),
  );

  const selectedQuestionIdsSet = new Set<string>();
  for (const sub of selectionForMain.subCategories ?? []) {
    for (const qid of sub.questionIds ?? []) {
      if (typeof qid === 'string' && qid.length > 0) selectedQuestionIdsSet.add(qid);
    }
  }
  const selectedQuestionIds = Array.from(selectedQuestionIdsSet);

  if (!selectedSubCategoryIds.length || !selectedQuestionIds.length) {
    return { categories: [] };
  }

  // Load subcategories/questions for this main category, then filter to assigned ids.
  const [subSnap, qSnap] = await Promise.all([
    firebaseDB
      .collection('subCategories')
      .where('mainCategoryId', '==', main.id)
      .get(),
    firebaseDB
      .collection('questions')
      .where('mainCategoryId', '==', main.id)
      .get(),
  ]);

  const subCategories: FirestoreSubCategory[] = subSnap.docs
    .map((doc) => ({ id: doc.id, ...(doc.data() as any) }))
    .filter((sub) => selectedSubCategoryIds.includes(sub.id))
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  const questions: FirestoreQuestion[] = qSnap.docs
    .map((doc) => ({ id: doc.id, ...(doc.data() as any) }))
    .filter((q) => selectedQuestionIdsSet.has(q.id))
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  // Group questions by subCategoryId
  const questionsBySub: Record<string, FirestoreQuestion[]> = {};
  for (const q of questions) {
    if (!q.subCategoryId) continue;
    if (!questionsBySub[q.subCategoryId]) questionsBySub[q.subCategoryId] = [];
    questionsBySub[q.subCategoryId].push(q);
  }

  const selectionSubTitleById = new Map<string, string>();
  for (const sub of selectionForMain.subCategories ?? []) {
    if (sub?.subCategoryId) selectionSubTitleById.set(sub.subCategoryId, sub.subCategoryTitle || '');
  }

  const categories = subCategories.map((sub) => ({
    id: sub.id,
    title: sub.title || selectionSubTitleById.get(sub.id) || '',
    emoji: sub.icon || '',
    questions: questionsBySub[sub.id] || [],
    mainCategoryId: main.id,
    mainCategoryTitle: main.title || '',
  }));

  return { categories: categories.filter((c) => c.questions.length > 0) };
};

export const loadAssignedSanskarKPICategories = async (
  parentId: string,
): Promise<SanskarKPICategory[]> => {
  const { categories } = await loadAssignedKPICategories({
    parentId,
    mainCategoryTitleIncludes: 'sanskar',
  });
  return categories;
};

export const loadAssignedShikhanKPICategories = async (
  parentId: string,
): Promise<ShikhanKPICategory[]> => {
  const { categories } = await loadAssignedKPICategories({
    parentId,
    mainCategoryTitleIncludes: 'shikshan',
  });
  return categories;
};

export const loadAssignedSwasthyaKPICategories = async (
  parentId: string,
): Promise<SwasthyaKPICategory[]> => {
  const { categories } = await loadAssignedKPICategories({
    parentId,
    mainCategoryTitleIncludes: 'swasthya',
  });
  return categories;
};

/**
 * Save a parent's filled Sanskar answers for a given day.
 *
 * Data is stored under:
 * users/{parentId}/sanskarDailyReports/{dateKey}_{mainCategoryId}
 *
 * - parentId: Firebase auth UID of the parent
 * - dateKey: 'YYYY-MM-DD'
 */
export const saveDailySanskarReport = async (
  parentId: string,
  dateKey: string,
  payload: Omit<DailySanskarReport, 'parentId' | 'dateKey' | 'createdAt' | 'updatedAt'>,
): Promise<void> => {
  const docId = `${dateKey}_${payload.mainCategoryId}`;

  const docRef = firebaseDB
    .collection('users')
    .doc(parentId)
    .collection('sanskarDailyReports')
    .doc(docId);

  const now = Date.now();

  const data: DailySanskarReport = {
    parentId,
    dateKey,
    createdAt: now,
    updatedAt: now,
    ...payload,
  };

  await docRef.set(data, { merge: true });
};

/**
 * Save volunteer-submitted Sanskar report for a specific parent.
 *
 * Data is stored under:
 * users/{volunteerId}/parents/{parentId}/sanskarDailyReports/{dateKey}_{mainCategoryId}
 */
export const saveVolunteerDailySanskarReport = async (
  volunteerId: string,
  parentId: string,
  dateKey: string,
  payload: Omit<DailySanskarReport, 'parentId' | 'dateKey' | 'createdAt' | 'updatedAt'>,
): Promise<void> => {
  const docId = `${dateKey}_${payload.mainCategoryId}`;

  const docRef = firebaseDB
    .collection('users')
    .doc(volunteerId)
    .collection('parents')
    .doc(parentId)
    .collection('sanskarDailyReports')
    .doc(docId);

  const now = Date.now();

  const data: DailySanskarReport = {
    parentId,
    dateKey,
    createdAt: now,
    updatedAt: now,
    ...payload,
  };

  await docRef.set(data, { merge: true });
};

/**
 * Fetch all daily Sanskar reports for a parent
 * Returns reports sorted by date in descending order (latest first)
 */
export const getDailySanskarReports = async (
  parentId: string,
): Promise<DailySanskarReport[]> => {
  const snapshot = await firebaseDB
    .collection('users')
    .doc(parentId)
    .collection('sanskarDailyReports')
    .orderBy('dateKey', 'desc')
    .get();

  const reports: DailySanskarReport[] = snapshot.docs.map((doc) => ({
    ...doc.data(),
  } as DailySanskarReport));

  return reports;
};

/**
 * Fetch volunteer-submitted daily Sanskar reports for a parent
 * Stored under: users/{volunteerId}/parents/{parentId}/sanskarDailyReports/*
 */
export const getVolunteerDailySanskarReports = async (
  volunteerId: string,
  parentId: string,
): Promise<DailySanskarReport[]> => {
  const snapshot = await firebaseDB
    .collection('users')
    .doc(volunteerId)
    .collection('parents')
    .doc(parentId)
    .collection('sanskarDailyReports')
    .orderBy('dateKey', 'desc')
    .get();

  return snapshot.docs.map((doc) => doc.data() as DailySanskarReport);
};

/**
 * Fetch daily Sanskar reports for the last N days
 * Useful for showing recent trends
 */
export const getRecentSanskarReports = async (
  parentId: string,
  days: number = 30,
): Promise<DailySanskarReport[]> => {
  const reports = await getDailySanskarReports(parentId);
  return reports.slice(0, days);
};

/**
 * Fetch a single day's report for a parent
 */
export const getDailySanskarReportForDate = async (
  parentId: string,
  dateKey: string,
): Promise<DailySanskarReport | null> => {
  const snapshot = await firebaseDB
    .collection('users')
    .doc(parentId)
    .collection('sanskarDailyReports')
    .where('dateKey', '==', dateKey)
    .limit(1)
    .get();

  if (snapshot.empty) {
    return null;
  }

  return snapshot.docs[0].data() as DailySanskarReport;
};

/**
 * Load all sub categories and their questions for the
 * main category whose title contains the word "Shikshan".
 *
 * Similar to loadSanskarKPICategories but for Shikshan
 */
export const loadShikhanKPICategories = async (): Promise<ShikhanKPICategory[]> => {
  try {
    // 1. Find the Shikshan main category
    console.log('Loading Shikshan categories...');
    const mainSnapshot = await firebaseDB.collection('mainCategories').get();

    const mainCategories: FirestoreMainCategory[] = mainSnapshot.docs.map((doc) => ({
      id: doc.id,
      ...(doc.data() as any),
    }));

    console.log('All main categories:', mainCategories.map(m => m.title));

    const shikhanMain = mainCategories.find(
      (mc) =>
        typeof mc.title === 'string' &&
        mc.title.toLowerCase().includes('shikshan'),
    );

    if (!shikhanMain) {
      console.warn('Shikshan main category not found');
      return [];
    }

    console.log('Found Shikshan main category:', shikhanMain.id, shikhanMain.title);

    // 2. Load all sub categories for this main category
    const subSnapshot = await firebaseDB
      .collection('subCategories')
      .where('mainCategoryId', '==', shikhanMain.id)
      .get();

    const subCategories: FirestoreSubCategory[] = subSnapshot.docs
      .map((doc) => ({
        id: doc.id,
        ...(doc.data() as any),
      }))
      .sort((a, b) => (a.order || 0) - (b.order || 0));

    console.log('Shikshan sub categories:', subCategories.map(s => s.title));

    // 3. Load all questions for this main category
    const questionsSnapshot = await firebaseDB
      .collection('questions')
      .where('mainCategoryId', '==', shikhanMain.id)
      .get();

    const questions: FirestoreQuestion[] = questionsSnapshot.docs
      .map((doc) => ({
        id: doc.id,
        ...(doc.data() as any),
      }))
      .sort((a, b) => (a.order || 0) - (b.order || 0));

    console.log('Shikshan questions count:', questions.length);

    // Group questions by subCategoryId
    const questionsBySub: Record<string, FirestoreQuestion[]> = {};
    questions.forEach((q) => {
      if (!q.subCategoryId) {
        return;
      }
      if (!questionsBySub[q.subCategoryId]) {
        questionsBySub[q.subCategoryId] = [];
      }
      questionsBySub[q.subCategoryId].push(q);
    });

    // 4. Build KPI categories shaped for the existing UI
    const kpiCategories: ShikhanKPICategory[] = subCategories.map((sub) => ({
      id: sub.id,
      title: sub.title,
      emoji: sub.icon || '',
      questions: questionsBySub[sub.id] || [],
      mainCategoryId: shikhanMain.id,
      mainCategoryTitle: shikhanMain.title,
    }));

    const filtered = kpiCategories.filter((cat) => cat.questions.length > 0);
    console.log('Final Shikshan KPI categories:', filtered.length);
    return filtered;
  } catch (error) {
    console.error('Error loading Shikshan KPI categories:', error);
    throw error;
  }
};

/**
 * Save a parent's filled Shikshan answers for a given day.
 *
 * Data is stored under:
 * users/{parentId}/shikhanDailyReports/{dateKey}_{mainCategoryId}
 *
 * - parentId: Firebase auth UID of the parent
 * - dateKey: 'YYYY-MM-DD'
 */
export const saveDailyShikhanReport = async (
  parentId: string,
  dateKey: string,
  payload: Omit<DailyShikhanReport, 'parentId' | 'dateKey' | 'createdAt' | 'updatedAt'>,
): Promise<void> => {
  const docId = `${dateKey}_${payload.mainCategoryId}`;

  const docRef = firebaseDB
    .collection('users')
    .doc(parentId)
    .collection('shikshanDailyReports')
    .doc(docId);

  const now = Date.now();

  const data: DailyShikhanReport = {
    parentId,
    dateKey,
    createdAt: now,
    updatedAt: now,
    ...payload,
  };

  console.log('Saving Shikshan report with docRef:', {
    path: `users/${parentId}/shikshanDailyReports/${docId}`,
    data: data,
  });

  try {
    await docRef.set(data, { merge: true });
    console.log('Shikshan report saved successfully');
  } catch (error) {
    console.error('Failed to save Shikshan report:', error);
    throw error;
  }
};

/**
 * Save volunteer-submitted Shikshan report for a specific parent.
 *
 * Data is stored under:
 * users/{volunteerId}/parents/{parentId}/shikshanDailyReports/{dateKey}_{mainCategoryId}
 */
export const saveVolunteerDailyShikhanReport = async (
  volunteerId: string,
  parentId: string,
  dateKey: string,
  payload: Omit<DailyShikhanReport, 'parentId' | 'dateKey' | 'createdAt' | 'updatedAt'>,
): Promise<void> => {
  const docId = `${dateKey}_${payload.mainCategoryId}`;

  const docRef = firebaseDB
    .collection('users')
    .doc(volunteerId)
    .collection('parents')
    .doc(parentId)
    .collection('shikshanDailyReports')
    .doc(docId);

  const now = Date.now();

  const data: DailyShikhanReport = {
    parentId,
    dateKey,
    createdAt: now,
    updatedAt: now,
    ...payload,
  };

  await docRef.set(data, { merge: true });
};

/**
 * Fetch all daily Shikshan reports for a parent
 * Returns reports sorted by date in descending order (latest first)
 */
export const getDailyShikhanReports = async (
  parentId: string,
): Promise<DailyShikhanReport[]> => {
  try {
    console.log('Fetching Shikshan reports for parent:', parentId);
    const snapshot = await firebaseDB
      .collection('users')
      .doc(parentId)
      .collection('shikshanDailyReports')
      .orderBy('dateKey', 'desc')
      .get();

    const reports: DailyShikhanReport[] = snapshot.docs.map((doc) => ({
      ...doc.data(),
    } as DailyShikhanReport));

    console.log('Fetched Shikshan reports count:', reports.length);
    return reports;
  } catch (error) {
    console.error('Error fetching Shikshan daily reports:', error);
    return [];
  }
};

/**
 * Fetch volunteer-submitted daily Shikshan reports for a parent
 * Stored under: users/{volunteerId}/parents/{parentId}/shikshanDailyReports/*
 */
export const getVolunteerDailyShikhanReports = async (
  volunteerId: string,
  parentId: string,
): Promise<DailyShikhanReport[]> => {
  try {
    const snapshot = await firebaseDB
      .collection('users')
      .doc(volunteerId)
      .collection('parents')
      .doc(parentId)
      .collection('shikshanDailyReports')
      .orderBy('dateKey', 'desc')
      .get();

    return snapshot.docs.map((doc) => doc.data() as DailyShikhanReport);
  } catch (error) {
    console.error('Error fetching volunteer Shikshan daily reports:', error);
    return [];
  }
};

/**
 * Fetch daily Shikshan reports for the last N days
 * Useful for showing recent trends
 */
export const getRecentShikhanReports = async (
  parentId: string,
  days: number = 30,
): Promise<DailyShikhanReport[]> => {
  const reports = await getDailyShikhanReports(parentId);
  return reports.slice(0, days);
};

/**
 * Fetch a single day's report for a parent
 */
export const getDailyShikhanReportForDate = async (
  parentId: string,
  dateKey: string,
): Promise<DailyShikhanReport | null> => {
  const snapshot = await firebaseDB
    .collection('users')
    .doc(parentId)
    .collection('shikshanDailyReports')
    .where('dateKey', '==', dateKey)
    .limit(1)
    .get();

  if (snapshot.empty) {
    return null;
  }

  return snapshot.docs[0].data() as DailyShikhanReport;
};

/**
 * Load all sub categories and their questions for the
 * main category whose title contains the word "Swasthya".
 *
 * Similar to loadSanskarKPICategories but for Swasthya
 */
export const loadSwasthyaKPICategories = async (): Promise<SwasthyaKPICategory[]> => {
  try {
    console.log('Loading Swasthya categories...');
    const mainSnapshot = await firebaseDB.collection('mainCategories').get();

    const mainCategories: FirestoreMainCategory[] = mainSnapshot.docs.map((doc) => ({
      id: doc.id,
      ...(doc.data() as any),
    }));

    console.log('All main categories:', mainCategories.map(m => m.title));

    const swasthyaMain = mainCategories.find(
      (mc) =>
        typeof mc.title === 'string' &&
        mc.title.toLowerCase().includes('swasthya'),
    );

    if (!swasthyaMain) {
      console.warn('Swasthya main category not found');
      return [];
    }

    console.log('Found Swasthya main category:', swasthyaMain.id, swasthyaMain.title);

    const subSnapshot = await firebaseDB
      .collection('subCategories')
      .where('mainCategoryId', '==', swasthyaMain.id)
      .get();

    const subCategories: FirestoreSubCategory[] = subSnapshot.docs
      .map((doc) => ({
        id: doc.id,
        ...(doc.data() as any),
      }))
      .sort((a, b) => (a.order || 0) - (b.order || 0));

    console.log('Swasthya sub categories:', subCategories.map(s => s.title));

    const questionsSnapshot = await firebaseDB
      .collection('questions')
      .where('mainCategoryId', '==', swasthyaMain.id)
      .get();

    const questions: FirestoreQuestion[] = questionsSnapshot.docs
      .map((doc) => ({
        id: doc.id,
        ...(doc.data() as any),
      }))
      .sort((a, b) => (a.order || 0) - (b.order || 0));

    console.log('Swasthya questions count:', questions.length);

    const questionsBySub: Record<string, FirestoreQuestion[]> = {};
    questions.forEach((q) => {
      if (!q.subCategoryId) {
        return;
      }
      if (!questionsBySub[q.subCategoryId]) {
        questionsBySub[q.subCategoryId] = [];
      }
      questionsBySub[q.subCategoryId].push(q);
    });

    const kpiCategories: SwasthyaKPICategory[] = subCategories.map((sub) => ({
      id: sub.id,
      title: sub.title,
      emoji: sub.icon || '',
      questions: questionsBySub[sub.id] || [],
      mainCategoryId: swasthyaMain.id,
      mainCategoryTitle: swasthyaMain.title,
    }));

    const filtered = kpiCategories.filter((cat) => cat.questions.length > 0);
    console.log('Final Swasthya KPI categories:', filtered.length);
    return filtered;
  } catch (error) {
    console.error('Error loading Swasthya KPI categories:', error);
    throw error;
  }
};

/**
 * Save a parent's filled Swasthya answers for a given day.
 *
 * Data is stored under:
 * users/{parentId}/swasthyaDailyReports/{dateKey}_{mainCategoryId}
 */
export const saveDailySwasthyaReport = async (
  parentId: string,
  dateKey: string,
  payload: Omit<DailySwasthyaReport, 'parentId' | 'dateKey' | 'createdAt' | 'updatedAt'>,
): Promise<void> => {
  const docId = `${dateKey}_${payload.mainCategoryId}`;

  const docRef = firebaseDB
    .collection('users')
    .doc(parentId)
    .collection('swasthyaDailyReports')
    .doc(docId);

  const now = Date.now();

  const data: DailySwasthyaReport = {
    parentId,
    dateKey,
    createdAt: now,
    updatedAt: now,
    ...payload,
  };

  console.log('Saving Swasthya report with docRef:', {
    path: `users/${parentId}/swasthyaDailyReports/${docId}`,
    data: data,
  });

  try {
    await docRef.set(data, { merge: true });
    console.log('Swasthya report saved successfully');
  } catch (error) {
    console.error('Failed to save Swasthya report:', error);
    throw error;
  }
};

/**
 * Save volunteer-submitted Swasthya report for a specific parent.
 *
 * Data is stored under:
 * users/{volunteerId}/parents/{parentId}/swasthyaDailyReports/{dateKey}_{mainCategoryId}
 */
export const saveVolunteerDailySwasthyaReport = async (
  volunteerId: string,
  parentId: string,
  dateKey: string,
  payload: Omit<DailySwasthyaReport, 'parentId' | 'dateKey' | 'createdAt' | 'updatedAt'>,
): Promise<void> => {
  const docId = `${dateKey}_${payload.mainCategoryId}`;

  const docRef = firebaseDB
    .collection('users')
    .doc(volunteerId)
    .collection('parents')
    .doc(parentId)
    .collection('swasthyaDailyReports')
    .doc(docId);

  const now = Date.now();

  const data: DailySwasthyaReport = {
    parentId,
    dateKey,
    createdAt: now,
    updatedAt: now,
    ...payload,
  };

  await docRef.set(data, { merge: true });
};

/**
 * Fetch all daily Swasthya reports for a parent
 * Returns reports sorted by date in descending order (latest first)
 */
export const getDailySwasthyaReports = async (
  parentId: string,
): Promise<DailySwasthyaReport[]> => {
  try {
    console.log('Fetching Swasthya reports for parent:', parentId);
    const snapshot = await firebaseDB
      .collection('users')
      .doc(parentId)
      .collection('swasthyaDailyReports')
      .orderBy('dateKey', 'desc')
      .get();

    const reports: DailySwasthyaReport[] = snapshot.docs.map((doc) => ({
      ...doc.data(),
    } as DailySwasthyaReport));

    console.log('Fetched Swasthya reports count:', reports.length);
    return reports;
  } catch (error) {
    console.error('Error fetching Swasthya daily reports:', error);
    return [];
  }
};

/**
 * Fetch volunteer-submitted daily Swasthya reports for a parent
 * Stored under: users/{volunteerId}/parents/{parentId}/swasthyaDailyReports/*
 */
export const getVolunteerDailySwasthyaReports = async (
  volunteerId: string,
  parentId: string,
): Promise<DailySwasthyaReport[]> => {
  try {
    const snapshot = await firebaseDB
      .collection('users')
      .doc(volunteerId)
      .collection('parents')
      .doc(parentId)
      .collection('swasthyaDailyReports')
      .orderBy('dateKey', 'desc')
      .get();

    return snapshot.docs.map((doc) => doc.data() as DailySwasthyaReport);
  } catch (error) {
    console.error('Error fetching volunteer Swasthya daily reports:', error);
    return [];
  }
};

/**
 * Fetch daily Swasthya reports for the last N days
 */
export const getRecentSwasthyaReports = async (
  parentId: string,
  days: number = 30,
): Promise<DailySwasthyaReport[]> => {
  const reports = await getDailySwasthyaReports(parentId);
  return reports.slice(0, days);
};

/**
 * Fetch a single day's Swasthya report for a parent
 */
export const getDailySwasthyaReportForDate = async (
  parentId: string,
  dateKey: string,
): Promise<DailySwasthyaReport | null> => {
  const snapshot = await firebaseDB
    .collection('users')
    .doc(parentId)
    .collection('swasthyaDailyReports')
    .where('dateKey', '==', dateKey)
    .limit(1)
    .get();

  if (snapshot.empty) {
    return null;
  }

  return snapshot.docs[0].data() as DailySwasthyaReport;
};
