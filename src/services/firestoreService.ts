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

export interface DailySwasthyaReport {
  parentId: string;
  dateKey: string; // YYYY-MM-DD
  mainCategoryId: string;
  mainCategoryTitle: string;
  totalScore: number;
  maxScore: number;
  categoryData: Record<string, any>;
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

/**
 * Save a parent's filled Sanskar answers for a given day.
 *
 * Data is stored under:
 * parents/{parentId}/sanskarDailyReports/{dateKey}_{mainCategoryId}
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
    .collection('parents')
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
    .collection('parents')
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
 * parents/{parentId}/shikhanDailyReports/{dateKey}_{mainCategoryId}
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

  console.log('Saving Shikshan report with docRef:', {
    path: `parents/${parentId}/shikshanDailyReports/${docId}`,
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
 * Fetch all daily Shikshan reports for a parent
 * Returns reports sorted by date in descending order (latest first)
 */
export const getDailyShikhanReports = async (
  parentId: string,
): Promise<DailyShikhanReport[]> => {
  try {
    console.log('Fetching Shikshan reports for parent:', parentId);
    const snapshot = await firebaseDB
      .collection('parents')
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
    .collection('parents')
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
 * parents/{parentId}/swasthyaDailyReports/{dateKey}_{mainCategoryId}
 */
export const saveDailySwasthyaReport = async (
  parentId: string,
  dateKey: string,
  payload: Omit<DailySwasthyaReport, 'parentId' | 'dateKey' | 'createdAt' | 'updatedAt'>,
): Promise<void> => {
  const docId = `${dateKey}_${payload.mainCategoryId}`;

  const docRef = firebaseDB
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

  console.log('Saving Swasthya report with docRef:', {
    path: `parents/${parentId}/swasthyaDailyReports/${docId}`,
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
 * Fetch all daily Swasthya reports for a parent
 * Returns reports sorted by date in descending order (latest first)
 */
export const getDailySwasthyaReports = async (
  parentId: string,
): Promise<DailySwasthyaReport[]> => {
  try {
    console.log('Fetching Swasthya reports for parent:', parentId);
    const snapshot = await firebaseDB
      .collection('parents')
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
    .collection('parents')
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
