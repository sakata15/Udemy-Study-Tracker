const STORAGE_KEY = 'udemy_study_tracker_v2';
const CUSTOM_PURPOSES_KEY = 'udemy_study_custom_tags_v2';
const CUSTOM_GENRES_KEY = 'udemy_study_custom_genres_v2';

export const DEFAULT_GENRE_TAGS = [
  'JavaScript',
  'Node.js',
  'HTML/CSS',
  'TypeScript',
  'React',
  'Python',
  'Git/GitHub',
  'SQL/DB',
  'AI・プロンプト',
  'デザイン'
];

export const DEFAULT_PURPOSE_TAGS = [
  '基礎固め',
  '実務ですぐ使う',
  '業務効率化',
  'アプリ・作品制作',
  '資格・試験対策',
  '復習・辞書代わり',
  '教養・トレンド把握'
];

const INITIAL_COURSES = [
  {
    id: 'sample-1',
    title: '【サンプル】モダンJavaScript & Node.js Web開発講座',
    url: 'https://www.udemy.com/',
    priority: 'high',
    genres: ['JavaScript', 'Node.js'],
    purposes: ['基礎固め', 'アプリ・作品制作'],
    totalMinutes: 600,
    watchedMinutes: 145,
    totalLectures: 60,
    watchedLectures: 15,
    sections: Array.from({ length: 8 }, (_, i) => ({
      id: `sec-${i + 1}`,
      title: `セクション ${i + 1}`,
      done: i < 2
    })),
    memos: [
      {
        id: 'm1',
        text: '非同期処理（async/await）の章が分かりやすい。あとで見返す。',
        createdAt: '2026/12/01 14:30'
      }
    ],
    createdAt: Date.now(),
    updatedAt: Date.now()
  }
];

function normalizePriority(val) {
  return ['high', 'medium', 'low'].includes(val) ? val : 'medium';
}

export function loadCourses() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      saveCourses(INITIAL_COURSES);
      return INITIAL_COURSES;
    }
    const parsed = JSON.parse(raw);
    return parsed.map(c => ({
      ...c,
      priority: normalizePriority(c.priority),
      genres: Array.isArray(c.genres) ? c.genres : [],
      purposes: Array.isArray(c.purposes) ? c.purposes : [],
      createdAt: c.createdAt || c.updatedAt || Date.now()
    }));
  } catch (e) {
    console.error('Failed to load courses:', e);
    return [];
  }
}

export function saveCourses(courses) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(courses));
}

export function loadGenreTags() {
  try {
    const raw = localStorage.getItem(CUSTOM_GENRES_KEY);
    const custom = raw ? JSON.parse(raw) : [];
    return Array.from(new Set([...DEFAULT_GENRE_TAGS, ...custom]));
  } catch {
    return [...DEFAULT_GENRE_TAGS];
  }
}

export function addCustomGenreTag(tag) {
  const trimmed = tag.trim();
  if (!trimmed) return loadGenreTags();
  const raw = localStorage.getItem(CUSTOM_GENRES_KEY);
  const custom = raw ? JSON.parse(raw) : [];
  if (!custom.includes(trimmed) && !DEFAULT_GENRE_TAGS.includes(trimmed)) {
    custom.push(trimmed);
    localStorage.setItem(CUSTOM_GENRES_KEY, JSON.stringify(custom));
  }
  return loadGenreTags();
}

export function loadPurposeTags() {
  try {
    const raw = localStorage.getItem(CUSTOM_PURPOSES_KEY);
    const custom = raw ? JSON.parse(raw) : [];
    return Array.from(new Set([...DEFAULT_PURPOSE_TAGS, ...custom]));
  } catch {
    return [...DEFAULT_PURPOSE_TAGS];
  }
}

export function addCustomPurposeTag(tag) {
  const trimmed = tag.trim();
  if (!trimmed) return loadPurposeTags();
  const raw = localStorage.getItem(CUSTOM_PURPOSES_KEY);
  const custom = raw ? JSON.parse(raw) : [];
  if (!custom.includes(trimmed) && !DEFAULT_PURPOSE_TAGS.includes(trimmed)) {
    custom.push(trimmed);
    localStorage.setItem(CUSTOM_PURPOSES_KEY, JSON.stringify(custom));
  }
  return loadPurposeTags();
}

export function buildSections(count, existingSections = []) {
  const num = Math.max(0, Math.min(200, Number(count) || 0));
  const result = [];
  for (let i = 0; i < num; i++) {
    if (existingSections[i]) {
      result.push(existingSections[i]);
    } else {
      result.push({
        id: `sec-${Date.now()}-${i + 1}`,
        title: `セクション ${i + 1}`,
        done: false
      });
    }
  }
  return result;
}

export function exportCoursesToJson(courses) {
  const payload = {
    app: 'UdemyStudyTracker',
    version: 4,
    exportedAt: new Date().toISOString(),
    courses
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateStr = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `udemy-tracker-${dateStr}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function parseImportedJson(fileText) {
  const parsed = JSON.parse(fileText);
  const list = Array.isArray(parsed) ? parsed : parsed.courses;
  if (!Array.isArray(list)) {
    throw new Error('有効な講座データが見つかりませんでした。');
  }
  return list.map((item, idx) => ({
    id: item.id || `imported-${Date.now()}-${idx}`,
    title: String(item.title || '無題の講座'),
    url: String(item.url || ''),
    priority: normalizePriority(item.priority),
    genres: Array.isArray(item.genres) ? item.genres : [],
    purposes: Array.isArray(item.purposes) ? item.purposes : [],
    totalMinutes: Math.max(0, Number(item.totalMinutes) || 0),
    watchedMinutes: Math.max(0, Number(item.watchedMinutes) || 0),
    totalLectures: Math.max(1, Number(item.totalLectures) || 1),
    watchedLectures: Math.max(0, Number(item.watchedLectures) || 0),
    sections: Array.isArray(item.sections) ? item.sections : [],
    memos: Array.isArray(item.memos) ? item.memos : [],
    createdAt: item.createdAt || Date.now(),
    updatedAt: item.updatedAt || Date.now()
  }));
}