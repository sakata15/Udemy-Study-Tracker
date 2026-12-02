import {
  loadCourses,
  saveCourses,
  loadGenreTags,
  addCustomGenreTag,
  removeGenreTag,
  resetDefaultGenreTags,
  loadPurposeTags,
  addCustomPurposeTag,
  removePurposeTag,
  resetDefaultPurposeTags,
  buildSections,
  exportCoursesToJson,
  parseImportedJson
} from './storage.js';
import {
  renderSummary,
  renderGenreFilterOptions,
  renderCourseList,
  renderTagSelector,
  renderDetailModal
} from './ui.js';

let courses = loadCourses();
let currentStatusFilter = 'all';
let currentGenreFilter = 'all';
let currentSortBy = 'manual';
let selectedPriority = 'medium';
let selectedGenres = [];
let selectedPurposes = [];
let activeDetailCourseId = null;

// DOM要素
const summaryEl = document.getElementById('stats-summary');
const sortSelectEl = document.getElementById('sort-select');
const genreFilterSelectEl = document.getElementById('genre-filter-select');
const courseListEl = document.getElementById('course-list');
const courseForm = document.getElementById('course-form');
const prioritySelectorEl = document.getElementById('priority-selector');
const genreSelectorEl = document.getElementById('genre-tag-selector');
const purposeSelectorEl = document.getElementById('purpose-tag-selector');
const watchedEditBoxEl = document.getElementById('watched-edit-box');

function updatePrioritySelectorUI() {
  prioritySelectorEl.querySelectorAll('.priority-option').forEach(btn => {
    btn.classList.toggle('selected', btn.dataset.priority === selectedPriority);
  });
}

function refresh() {
  saveCourses(courses);
  renderSummary(summaryEl, courses);
  renderGenreFilterOptions(genreFilterSelectEl, courses, currentGenreFilter);
  if (currentGenreFilter !== 'all' && !courses.some(c => (c.genres || []).includes(currentGenreFilter))) {
    currentGenreFilter = 'all';
    genreFilterSelectEl.value = 'all';
  }
  renderCourseList(courseListEl, courses, currentStatusFilter, currentGenreFilter, currentSortBy);
}

function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.remove('hidden');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.add('hidden'), 2600);
}

function openModal(id) {
  document.getElementById(id).classList.remove('hidden');
}

function closeModal(id) {
  document.getElementById(id).classList.add('hidden');
}

// 並び替え変更
sortSelectEl.addEventListener('change', e => {
  currentSortBy = e.target.value;
  renderCourseList(courseListEl, courses, currentStatusFilter, currentGenreFilter, currentSortBy);
});

// ジャンル絞り込み変更
genreFilterSelectEl.addEventListener('change', e => {
  currentGenreFilter = e.target.value;
  renderCourseList(courseListEl, courses, currentStatusFilter, currentGenreFilter, currentSortBy);
});

// ステータスフィルタータブ切替
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentStatusFilter = btn.dataset.filter;
    renderCourseList(courseListEl, courses, currentStatusFilter, currentGenreFilter, currentSortBy);
  });
});

// モーダル閉じる共通処理
document.querySelectorAll('[data-close-modal]').forEach(el => {
  el.addEventListener('click', () => closeModal(el.dataset.closeModal));
});

// 新規講座追加モーダルを開く
document.getElementById('btn-new-course').addEventListener('click', () => {
  document.getElementById('course-modal-title').textContent = '新しい講座を登録';
  courseForm.reset();
  document.getElementById('course-id').value = '';
  document.getElementById('total-hours').value = 5;
  document.getElementById('total-mins').value = 0;
  document.getElementById('total-lectures').value = 30;
  document.getElementById('total-sections').value = '';
  watchedEditBoxEl.style.display = 'none';
  selectedPriority = 'medium';
  selectedGenres = [];
  selectedPurposes = [];
  updatePrioritySelectorUI();
  renderTagSelector(genreSelectorEl, loadGenreTags(), selectedGenres, 'genre-style');
  renderTagSelector(purposeSelectorEl, loadPurposeTags(), selectedPurposes);
  openModal('course-modal');
});

// 優先度ボタン選択
prioritySelectorEl.addEventListener('click', e => {
  const btn = e.target.closest('.priority-option');
  if (!btn) return;
  selectedPriority = btn.dataset.priority;
  updatePrioritySelectorUI();
});

// ジャンルタグの選択・削除・初期復元
genreSelectorEl.addEventListener('click', e => {
  const delBtn = e.target.closest('.tag-chip-del');
  if (delBtn) {
    const tag = delBtn.dataset.deleteTag;
    const updatedTags = removeGenreTag(tag);
    selectedGenres = selectedGenres.filter(t => t !== tag);
    renderTagSelector(genreSelectorEl, updatedTags, selectedGenres, 'genre-style');
    showToast(`ジャンル「${tag}」を削除しました`);
    return;
  }

  if (e.target.closest('[data-restore-tags]')) {
    const restored = resetDefaultGenreTags();
    renderTagSelector(genreSelectorEl, restored, selectedGenres, 'genre-style');
    showToast('初期ジャンルタグを復元しました');
    return;
  }

  const toggleBtn = e.target.closest('.tag-chip-toggle');
  if (!toggleBtn) return;
  const tag = toggleBtn.dataset.tag;
  if (selectedGenres.includes(tag)) {
    selectedGenres = selectedGenres.filter(t => t !== tag);
  } else {
    selectedGenres.push(tag);
  }
  renderTagSelector(genreSelectorEl, loadGenreTags(), selectedGenres, 'genre-style');
});

// カスタムジャンルタグの追加
document.getElementById('btn-add-genre').addEventListener('click', () => {
  const input = document.getElementById('custom-genre-input');
  const val = input.value.trim();
  if (!val) return;
  const updatedTags = addCustomGenreTag(val);
  if (!selectedGenres.includes(val)) {
    selectedGenres.push(val);
  }
  input.value = '';
  renderTagSelector(genreSelectorEl, updatedTags, selectedGenres, 'genre-style');
});

// 目的タグの選択・削除・初期復元
purposeSelectorEl.addEventListener('click', e => {
  const delBtn = e.target.closest('.tag-chip-del');
  if (delBtn) {
    const tag = delBtn.dataset.deleteTag;
    const updatedTags = removePurposeTag(tag);
    selectedPurposes = selectedPurposes.filter(t => t !== tag);
    renderTagSelector(purposeSelectorEl, updatedTags, selectedPurposes);
    showToast(`視聴目的「${tag}」を削除しました`);
    return;
  }

  if (e.target.closest('[data-restore-tags]')) {
    const restored = resetDefaultPurposeTags();
    renderTagSelector(purposeSelectorEl, restored, selectedPurposes);
    showToast('初期の視聴目的タグを復元しました');
    return;
  }

  const toggleBtn = e.target.closest('.tag-chip-toggle');
  if (!toggleBtn) return;
  const tag = toggleBtn.dataset.tag;
  if (selectedPurposes.includes(tag)) {
    selectedPurposes = selectedPurposes.filter(t => t !== tag);
  } else {
    selectedPurposes.push(tag);
  }
  renderTagSelector(purposeSelectorEl, loadPurposeTags(), selectedPurposes);
});

// カスタム目的タグの追加
document.getElementById('btn-add-purpose').addEventListener('click', () => {
  const input = document.getElementById('custom-purpose-input');
  const val = input.value.trim();
  if (!val) return;
  const updatedTags = addCustomPurposeTag(val);
  if (!selectedPurposes.includes(val)) {
    selectedPurposes.push(val);
  }
  input.value = '';
  renderTagSelector(purposeSelectorEl, updatedTags, selectedPurposes);
});

// 講座の保存（新規・編集）
courseForm.addEventListener('submit', e => {
  e.preventDefault();
  const id = document.getElementById('course-id').value;
  const title = document.getElementById('course-title').value.trim();
  const url = document.getElementById('course-url').value.trim();
  const hours = Math.max(0, Number(document.getElementById('total-hours').value) || 0);
  const mins = Math.max(0, Number(document.getElementById('total-mins').value) || 0);
  const totalMinutes = hours * 60 + mins;
  const totalLectures = Math.max(1, Number(document.getElementById('total-lectures').value) || 1);
  const sectionCountInput = document.getElementById('total-sections').value;

  if (id) {
    const idx = courses.findIndex(c => c.id === id);
    if (idx !== -1) {
      const existing = courses[idx];
      const nextSections = sectionCountInput !== ''
        ? buildSections(sectionCountInput, existing.sections)
        : existing.sections;

      // 編集画面で直接入力された視聴済み時間・本数を反映
      const watchedHours = Math.max(0, Number(document.getElementById('watched-hours').value) || 0);
      const watchedMins = Math.max(0, Number(document.getElementById('watched-mins').value) || 0);
      const rawWatchedMinutes = watchedHours * 60 + watchedMins;
      const rawWatchedLectures = Math.max(0, Number(document.getElementById('watched-lectures').value) || 0);

      const watchedMinutes = totalMinutes > 0 ? Math.min(totalMinutes, rawWatchedMinutes) : rawWatchedMinutes;
      const watchedLectures = Math.min(totalLectures, rawWatchedLectures);

      courses[idx] = {
        ...existing,
        title,
        url,
        priority: selectedPriority,
        genres: [...selectedGenres],
        purposes: [...selectedPurposes],
        totalMinutes,
        watchedMinutes,
        totalLectures,
        watchedLectures,
        sections: nextSections,
        updatedAt: Date.now()
      };
    }
    showToast('講座情報と進捗を更新しました');
  } else {
    const now = Date.now();
    const newCourse = {
      id: `course-${now}`,
      title,
      url,
      priority: selectedPriority,
      genres: [...selectedGenres],
      purposes: [...selectedPurposes],
      totalMinutes,
      watchedMinutes: 0,
      totalLectures,
      watchedLectures: 0,
      sections: buildSections(sectionCountInput, []),
      memos: [],
      createdAt: now,
      updatedAt: now
    };
    courses.unshift(newCourse);
    showToast('新しい講座を追加しました🌸');
  }

  closeModal('course-modal');
  refresh();
});

// 手動並び替えヘルパー
function swapCoursePosition(courseId, direction) {
  const visibleCards = Array.from(courseListEl.querySelectorAll('.course-card'));
  const visibleIdx = visibleCards.findIndex(el => el.dataset.id === courseId);
  const targetVisibleIdx = visibleIdx + direction;
  if (visibleIdx === -1 || targetVisibleIdx < 0 || targetVisibleIdx >= visibleCards.length) return;

  const targetId = visibleCards[targetVisibleIdx].dataset.id;
  const idxA = courses.findIndex(c => c.id === courseId);
  const idxB = courses.findIndex(c => c.id === targetId);
  if (idxA === -1 || idxB === -1) return;

  [courses[idxA], courses[idxB]] = [courses[idxB], courses[idxA]];
  refresh();
}

// カード内の各種アクション
courseListEl.addEventListener('click', e => {
  const actionEl = e.target.closest('[data-action]');
  if (!actionEl) return;
  const card = e.target.closest('.course-card');
  const course = courses.find(c => c.id === card.dataset.id);
  if (!course) return;

  const action = actionEl.dataset.action;

  if (action === 'move-up') {
    swapCoursePosition(course.id, -1);
    return;
  }

  if (action === 'move-down') {
    swapCoursePosition(course.id, 1);
    return;
  }

  if (action === 'log-custom') {
    const minsInput = card.querySelector('.input-add-mins');
    const lecsInput = card.querySelector('.input-add-lecs');
    const addMins = Math.max(0, Number(minsInput.value) || 0);
    const addLecs = Math.max(0, Number(lecsInput.value) || 0);

    if (addMins === 0 && addLecs === 0) {
      showToast('分または本数を入力してください');
      return;
    }

    course.watchedMinutes = Math.min(course.totalMinutes || Infinity, course.watchedMinutes + addMins);
    course.watchedLectures = Math.min(course.totalLectures, course.watchedLectures + addLecs);
    course.updatedAt = Date.now();
    refresh();
    showToast(`+${addMins}分 / +${addLecs}本 を記録しました！`);
  }

  if (action === 'log-1lec') {
    course.watchedLectures = Math.min(course.totalLectures, course.watchedLectures + 1);
    course.updatedAt = Date.now();
    refresh();
    showToast('+1本 記録しました！');
  }

  if (action === 'edit') {
    document.getElementById('course-modal-title').textContent = '講座情報を編集';
    document.getElementById('course-id').value = course.id;
    document.getElementById('course-title').value = course.title;
    document.getElementById('course-url').value = course.url || '';
    document.getElementById('total-hours').value = Math.floor(course.totalMinutes / 60);
    document.getElementById('total-mins').value = course.totalMinutes % 60;
    document.getElementById('total-lectures').value = course.totalLectures;

    // 現在の進捗欄を表示し、現在の視聴済み時間・本数をセット
    watchedEditBoxEl.style.display = 'flex';
    document.getElementById('watched-hours').value = Math.floor(course.watchedMinutes / 60);
    document.getElementById('watched-mins').value = course.watchedMinutes % 60;
    document.getElementById('watched-lectures').value = course.watchedLectures;

    document.getElementById('total-sections').value = course.sections.length || '';
    selectedPriority = course.priority || 'medium';
    selectedGenres = [...(course.genres || [])];
    selectedPurposes = [...course.purposes];
    updatePrioritySelectorUI();
    renderTagSelector(genreSelectorEl, loadGenreTags(), selectedGenres, 'genre-style');
    renderTagSelector(purposeSelectorEl, loadPurposeTags(), selectedPurposes);
    openModal('course-modal');
  }

  if (action === 'delete') {
    if (confirm(`「${course.title}」を削除しますか？`)) {
      courses = courses.filter(c => c.id !== course.id);
      refresh();
      showToast('講座を削除しました');
    }
  }

  if (action === 'detail') {
    activeDetailCourseId = course.id;
    document.getElementById('detail-title').textContent = course.title;
    renderDetailModal(document.getElementById('detail-body'), course);
    openModal('detail-modal');
  }
});

// 詳細モーダル内の操作
const detailBodyEl = document.getElementById('detail-body');

detailBodyEl.addEventListener('change', e => {
  if (e.target.matches('input[type="checkbox"][data-sec-idx]')) {
    const course = courses.find(c => c.id === activeDetailCourseId);
    if (!course) return;
    const idx = Number(e.target.dataset.secIdx);
    course.sections[idx].done = e.target.checked;
    course.updatedAt = Date.now();
    renderDetailModal(detailBodyEl, course);
    refresh();
  }
});

detailBodyEl.addEventListener('click', e => {
  const course = courses.find(c => c.id === activeDetailCourseId);
  if (!course) return;

  if (e.target.id === 'btn-add-single-section') {
    const nextNum = course.sections.length + 1;
    course.sections.push({
      id: `sec-${Date.now()}`,
      title: `セクション ${nextNum}`,
      done: false
    });
    renderDetailModal(detailBodyEl, course);
    refresh();
  }

  if (e.target.id === 'btn-add-memo') {
    const input = document.getElementById('new-memo-input');
    const text = input.value.trim();
    if (!text) return;
    const now = new Date();
    const stamp = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    course.memos.unshift({
      id: `memo-${Date.now()}`,
      text,
      createdAt: stamp
    });
    renderDetailModal(detailBodyEl, course);
    refresh();
  }

  if (e.target.dataset.deleteMemo) {
    const memoId = e.target.dataset.deleteMemo;
    course.memos = course.memos.filter(m => m.id !== memoId);
    renderDetailModal(detailBodyEl, course);
    refresh();
  }
});

// JSONエクスポート・インポート処理
document.getElementById('btn-data-modal').addEventListener('click', () => openModal('data-modal'));

document.getElementById('btn-export-json').addEventListener('click', () => {
  exportCoursesToJson(courses);
  showToast('JSONファイルをエクスポートしました');
});

document.getElementById('import-file-input').addEventListener('change', async e => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const text = await file.text();
    const imported = parseImportedJson(text);
    const mode = document.querySelector('input[name="import-mode"]:checked').value;

    if (mode === 'replace') {
      courses = imported;
    } else {
      const map = new Map(courses.map(c => [c.id, c]));
      imported.forEach(item => map.set(item.id, item));
      courses = Array.from(map.values());
    }

    refresh();
    closeModal('data-modal');
    showToast(`${imported.length}件の講座データを読み込みました`);
  } catch (err) {
    alert(`インポートに失敗しました: ${err.message}`);
  } finally {
    e.target.value = '';
  }
});

// Service Worker登録
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

// 初期描画
refresh();