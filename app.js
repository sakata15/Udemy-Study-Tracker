// 状態管理キー
const STORAGE_KEY = 'modern_jp_todos_v3';
const GROUPS_KEY = 'modern_jp_todo_groups_v1';
const NOTIF_ENABLED_KEY = 'modern_jp_todo_notif_enabled_v1';
const SORT_MODE_KEY = 'modern_jp_todo_sort_mode_v1';
const HIDE_COMPLETED_KEY = 'modern_jp_todo_hide_completed_v1';

// カラーパレット定義（優しいくすみパステル系）
const GROUP_COLORS = [
  { id: 'rose', name: 'くすみピンク', dot: 'bg-[#d48c99]', badge: 'bg-[#faeff1] text-[#b56a78] border-[#f0dce0]' },
  { id: 'lavender', name: 'ラベンダーローズ', dot: 'bg-[#b594c4]', badge: 'bg-[#f6f1f8] text-[#8a6899] border-[#e8dced]' },
  { id: 'peach', name: 'ピーチベージュ', dot: 'bg-[#dfa086]', badge: 'bg-[#fcf3ef] text-[#b57358] border-[#f2dfd6]' },
  { id: 'sage', name: 'セージグリーン', dot: 'bg-[#8fb39e]', badge: 'bg-[#f1f6f3] text-[#5e856f] border-[#dce8e1]' },
  { id: 'sky', name: 'ダスティブルー', dot: 'bg-[#8aa9c4]', badge: 'bg-[#f0f5f9] text-[#5c7c99] border-[#dce6ef]' },
  { id: 'mocha', name: 'モカベージュ', dot: 'bg-[#b39b8d]', badge: 'bg-[#f7f3f1] text-[#856d5f] border-[#e8dfd9]' }
];

const DEFAULT_GROUPS = [
  { id: 'work', name: '仕事', color: 'rose' },
  { id: 'private', name: 'プライベート', color: 'lavender' },
  { id: 'shopping', name: '買い物', color: 'peach' },
  { id: 'other', name: 'その他', color: 'mocha' }
];

// 優先度の重み付け（数値が小さいほど上位）
const PRIORITY_WEIGHT = {
  high: 1,
  medium: 2,
  low: 3
};

// 状態変数
let groups = [];
let todos = [];
let currentFilter = 'all';
let currentGroup = 'all';
let sortMode = 'manual'; // 'manual' | 'dueDate' | 'priority'
let hideCompletedInAll = false; // 「すべて」表示時に完了済みを折りたたむか
let selectedNewGroupColor = 'rose';
let editingGroupId = null;
let editingGroupColor = 'rose';
let toastTimer = null;
let isNotificationEnabled = false;
let notifCheckInterval = null;
let draggedTodoId = null;

// DOM要素の取得
const todoForm = document.getElementById('todo-form');
const todoInput = document.getElementById('todo-input');
const todoGroupSelect = document.getElementById('todo-group');
const todoPriority = document.getElementById('todo-priority');
const todoRepeat = document.getElementById('todo-repeat');
const todoDueDate = document.getElementById('todo-due-date');
const todoDueTime = document.getElementById('todo-due-time');
const todoList = document.getElementById('todo-list');
const emptyState = document.getElementById('empty-state');
const emptyTitle = document.getElementById('empty-title');
const emptySubtitle = document.getElementById('empty-subtitle');
const filterBtns = document.querySelectorAll('.filter-btn');
const clearCompletedBtn = document.getElementById('clear-completed-btn');
const progressBar = document.getElementById('progress-bar');
const progressPercentage = document.getElementById('progress-percentage');
const progressCount = document.getElementById('progress-count');
const progressScopeTitle = document.getElementById('progress-scope-title');
const progressLabel = document.getElementById('progress-label');
const currentDateEl = document.getElementById('current-date');
const groupTabsContainer = document.getElementById('group-tabs');

// 並び替えボタン関連
const sortToggleBtn = document.getElementById('sort-toggle-btn');
const sortLabel = document.getElementById('sort-label');

// 通知ボタン関連
const notificationToggleBtn = document.getElementById('notification-toggle-btn');
const notifLabel = document.getElementById('notif-label');

// バックアップ・復元関連
const exportBtn = document.getElementById('export-btn');
const importBtn = document.getElementById('import-btn');
const importFileInput = document.getElementById('import-file-input');
const toastEl = document.getElementById('toast');
const toastMessageEl = document.getElementById('toast-message');

// 編集モーダル関連
const editModal = document.getElementById('edit-modal');
const editForm = document.getElementById('edit-form');
const editId = document.getElementById('edit-id');
const editText = document.getElementById('edit-text');
const editGroupSelect = document.getElementById('edit-group');
const editPriority = document.getElementById('edit-priority');
const editRepeat = document.getElementById('edit-repeat');
const editDueDate = document.getElementById('edit-due-date');
const editDueTime = document.getElementById('edit-due-time');
const cancelEditBtn = document.getElementById('cancel-edit-btn');

// グループ管理モーダル関連
const groupModal = document.getElementById('group-modal');
const openGroupModalBtn = document.getElementById('open-group-modal-btn');
const closeGroupModalBtn = document.getElementById('close-group-modal-btn');
const addGroupForm = document.getElementById('add-group-form');
const newGroupNameInput = document.getElementById('new-group-name');
const colorPickerContainer = document.getElementById('color-picker');
const manageGroupList = document.getElementById('manage-group-list');

// iOS判定と日時入力欄のクリック改善
function setupDateTimeInputs() {
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  if (isIOS) {
    document.body.classList.add('is-ios');
  }

  document.querySelectorAll('.ios-datetime-input').forEach((input) => {
    const wrapper = input.parentElement;
    if (wrapper) {
      wrapper.addEventListener('click', (e) => {
        if (e.target !== input) {
          input.focus();
          if (typeof input.showPicker === 'function') {
            try {
              input.showPicker();
            } catch (err) {
              // showPicker非対応時はfocusのみ
            }
          }
        }
      });
    }
  });
}

// 初期化
function init() {
  setupDateTimeInputs();
  displayCurrentDate();
  loadGroups();
  loadTodos();
  initSortMode();
  initHideCompletedState();
  initNotificationState();
  renderGroupControls();
  renderTodos();
  registerServiceWorker();
}

// 完了済み非表示設定の読み込み・切り替え
function initHideCompletedState() {
  hideCompletedInAll = localStorage.getItem(HIDE_COMPLETED_KEY) === 'true';
}

function toggleHideCompleted() {
  hideCompletedInAll = !hideCompletedInAll;
  localStorage.setItem(HIDE_COMPLETED_KEY, String(hideCompletedInAll));
  renderTodos();
}

// PWA Service Worker の登録
function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch((err) => {
        console.log('ServiceWorker registration skipped or failed:', err);
      });
    });
  }
}

// 日付文字列の加算ヘルパー（繰り返し次回日計算用）
function getNextDueDate(baseDateStr, repeatType) {
  const base = baseDateStr ? new Date(baseDateStr + 'T00:00:00') : new Date();
  if (isNaN(base.getTime())) return '';

  if (repeatType === 'daily') {
    base.setDate(base.getDate() + 1);
  } else if (repeatType === 'weekly') {
    base.setDate(base.getDate() + 7);
  } else if (repeatType === 'monthly') {
    const origDay = base.getDate();
    base.setMonth(base.getMonth() + 1);
    if (base.getDate() < origDay) {
      base.setDate(0);
    }
  }

  const yyyy = base.getFullYear();
  const mm = String(base.getMonth() + 1).padStart(2, '0');
  const dd = String(base.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

// 並び替えモードの初期化と切り替え
function initSortMode() {
  const saved = localStorage.getItem(SORT_MODE_KEY);
  if (saved === 'dueDate' || saved === 'priority' || saved === 'manual') {
    sortMode = saved;
  }
  updateSortButtonUI();
}

function updateSortButtonUI() {
  if (sortMode === 'dueDate') {
    sortToggleBtn.classList.remove('bg-white', 'text-stone-600', 'border-[#ebd5da]');
    sortToggleBtn.classList.add('bg-[#faeff1]', 'text-[#b56a78]', 'border-[#dfa4b0]');
    sortLabel.textContent = '期限が近い順';
  } else if (sortMode === 'priority') {
    sortToggleBtn.classList.remove('bg-white', 'text-stone-600', 'border-[#ebd5da]');
    sortToggleBtn.classList.add('bg-[#faeff1]', 'text-[#b56a78]', 'border-[#dfa4b0]');
    sortLabel.textContent = '優先度が高い順';
  } else {
    sortToggleBtn.classList.add('bg-white', 'text-stone-600', 'border-[#ebd5da]');
    sortToggleBtn.classList.remove('bg-[#faeff1]', 'text-[#b56a78]', 'border-[#dfa4b0]');
    sortLabel.textContent = '手動順';
  }
}

sortToggleBtn.addEventListener('click', () => {
  if (sortMode === 'manual') {
    sortMode = 'dueDate';
    showToast('期限が近い順に並び替えました');
  } else if (sortMode === 'dueDate') {
    sortMode = 'priority';
    showToast('優先度が高い順に並び替えました');
  } else {
    sortMode = 'manual';
    showToast('手動の並び順に戻しました');
  }

  localStorage.setItem(SORT_MODE_KEY, sortMode);
  updateSortButtonUI();
  renderTodos();
});

function getDueTimestamp(todo) {
  if (!todo.dueDate) return Infinity;
  const timePart = todo.dueTime ? `${todo.dueTime}:00` : '23:59:59';
  const dt = new Date(`${todo.dueDate}T${timePart}`);
  return isNaN(dt.getTime()) ? Infinity : dt.getTime();
}

function getPriorityRank(priority) {
  return PRIORITY_WEIGHT[priority] || 2;
}

function sortTodoList(list) {
  if (sortMode === 'manual') {
    return list;
  }
  if (sortMode === 'dueDate') {
    return [...list].sort((a, b) => {
      const timeA = getDueTimestamp(a);
      const timeB = getDueTimestamp(b);
      if (timeA === timeB) return 0;
      return timeA - timeB;
    });
  }
  return [...list].sort((a, b) => {
    const rankA = getPriorityRank(a.priority);
    const rankB = getPriorityRank(b.priority);
    if (rankA === rankB) return 0;
    return rankA - rankB;
  });
}

function getDisplayTodos(scopedTodos) {
  const filtered = scopedTodos.filter(todo => {
    if (currentFilter === 'active') return !todo.completed;
    if (currentFilter === 'completed') return todo.completed;
    return true;
  });

  return sortTodoList(filtered);
}

function canSwapTodos(todoA, todoB) {
  if (!todoA || !todoB || todoA.id === todoB.id) return false;
  if (sortMode === 'manual') return true;
  if (sortMode === 'dueDate') {
    return !todoA.dueDate && !todoB.dueDate;
  }
  if (sortMode === 'priority') {
    return getPriorityRank(todoA.priority) === getPriorityRank(todoB.priority);
  }
  return false;
}

function swapTodoOrder(idA, idB) {
  if (!idA || !idB || idA === idB) return;
  const idxA = todos.findIndex(t => t.id === idA);
  const idxB = todos.findIndex(t => t.id === idB);
  if (idxA === -1 || idxB === -1) return;

  const [moved] = todos.splice(idxA, 1);
  todos.splice(idxB, 0, moved);

  saveTodos();
  renderTodos();
}

function moveTodoRelative(todoId, direction) {
  const scopedTodos = currentGroup === 'all'
    ? todos
    : todos.filter(t => t.groupId === currentGroup);

  // 「すべて」タブ表示時は未完了グループ内・完了済みグループ内でそれぞれ移動する
  let displayList;
  if (currentFilter === 'all') {
    const activeList = sortTodoList(scopedTodos.filter(t => !t.completed));
    const completedList = sortTodoList(scopedTodos.filter(t => t.completed));
    displayList = activeList.some(t => t.id === todoId) ? activeList : completedList;
  } else {
    displayList = getDisplayTodos(scopedTodos);
  }

  const currentIndex = displayList.findIndex(t => t.id === todoId);
  const targetIndex = currentIndex + direction;
  if (currentIndex === -1 || targetIndex < 0 || targetIndex >= displayList.length) return;

  const currentTodo = displayList[currentIndex];
  const targetTodo = displayList[targetIndex];

  if (!canSwapTodos(currentTodo, targetTodo)) return;

  swapTodoOrder(currentTodo.id, targetTodo.id);
}

// 通知機能の初期化
function initNotificationState() {
  if (!('Notification' in window)) {
    notificationToggleBtn.classList.add('opacity-50');
    notifLabel.textContent = '通知非対応';
    return;
  }

  const savedPref = localStorage.getItem(NOTIF_ENABLED_KEY) === 'true';
  if (savedPref && Notification.permission === 'granted') {
    isNotificationEnabled = true;
    startNotificationWatcher();
  } else {
    isNotificationEnabled = false;
  }
  updateNotificationButtonUI();
}

function updateNotificationButtonUI() {
  if (isNotificationEnabled) {
    notificationToggleBtn.classList.remove('bg-white', 'text-stone-500', 'border-[#ebd5da]');
    notificationToggleBtn.classList.add('bg-[#faeff1]', 'text-[#b56a78]', 'border-[#dfa4b0]');
    notifLabel.textContent = '通知ON';
  } else {
    notificationToggleBtn.classList.add('bg-white', 'text-stone-500', 'border-[#ebd5da]');
    notificationToggleBtn.classList.remove('bg-[#faeff1]', 'text-[#b56a78]', 'border-[#dfa4b0]');
    notifLabel.textContent = '通知OFF';
  }
}

notificationToggleBtn.addEventListener('click', async () => {
  if (!('Notification' in window)) {
    alert('お使いのブラウザは通知機能に対応していません。');
    return;
  }

  if (isNotificationEnabled) {
    isNotificationEnabled = false;
    localStorage.setItem(NOTIF_ENABLED_KEY, 'false');
    stopNotificationWatcher();
    updateNotificationButtonUI();
    showToast('期限通知をOFFにしました');
    return;
  }

  if (Notification.permission === 'denied') {
    alert('ブラウザの設定で通知がブロックされています。URLバーの鍵マーク（サイト設定）から通知を「許可」に変更してください。');
    return;
  }

  let permission = Notification.permission;
  if (permission !== 'granted') {
    permission = await Notification.requestPermission();
  }

  if (permission === 'granted') {
    isNotificationEnabled = true;
    localStorage.setItem(NOTIF_ENABLED_KEY, 'true');
    updateNotificationButtonUI();
    startNotificationWatcher();
    showToast('期限通知をONにしました');
    sendBrowserNotification('通知が有効になりました', 'タスクの期限時間になるとお知らせします。');
  } else {
    showToast('通知が許可されませんでした');
  }
});

function sendBrowserNotification(title, body) {
  if (!isNotificationEnabled || Notification.permission !== 'granted') return;

  const options = {
    body: body,
    icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 512 512'%3E%3Crect width='512' height='512' rx='110' fill='%23d48c99'/%3E%3Cpath d='M160 264l64 64 128-144' fill='none' stroke='%23ffffff' stroke-width='44' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E",
    badge: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 512 512'%3E%3Crect width='512' height='512' rx='110' fill='%23d48c99'/%3E%3Cpath d='M160 264l64 64 128-144' fill='none' stroke='%23ffffff' stroke-width='44' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E"
  };

  if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
    navigator.serviceWorker.ready.then((reg) => {
      reg.showNotification(title, options);
    }).catch(() => {
      new Notification(title, options);
    });
  } else {
    new Notification(title, options);
  }
}

function startNotificationWatcher() {
  stopNotificationWatcher();
  checkDueNotifications();
  notifCheckInterval = setInterval(checkDueNotifications, 10000);
}

function stopNotificationWatcher() {
  if (notifCheckInterval) {
    clearInterval(notifCheckInterval);
    notifCheckInterval = null;
  }
}

function checkDueNotifications() {
  if (!isNotificationEnabled) return;

  const now = new Date();
  let updated = false;

  todos = todos.map(todo => {
    if (!todo.completed && todo.dueDate && todo.dueTime && !todo.notified) {
      const dueDateTime = new Date(`${todo.dueDate}T${todo.dueTime}:00`);
      if (now >= dueDateTime) {
        const grp = groups.find(g => g.id === todo.groupId);
        const grpPrefix = grp ? `[${grp.name}] ` : '';
        sendBrowserNotification(
          `⏰ タスクの期限です (${todo.dueTime})`,
          `${grpPrefix}${todo.text}`
        );
        updated = true;
        return { ...todo, notified: true };
      }
    }
    return todo;
  });

  if (updated) {
    saveTodos();
    renderTodos();
  }
}

// トースト通知の表示
function showToast(message) {
  toastMessageEl.textContent = message;
  toastEl.classList.remove('hidden');
  toastEl.classList.add('flex');

  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.add('hidden');
    toastEl.classList.remove('flex');
  }, 3000);
}

// JSONバックアップ書き出し（エクスポート）
exportBtn.addEventListener('click', () => {
  const backupData = {
    version: 1,
    exportedAt: new Date().toISOString(),
    groups: groups,
    todos: todos
  };

  const jsonStr = JSON.stringify(backupData, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');

  const a = document.createElement('a');
  a.href = url;
  a.download = `todo-backup-${yyyy}-${mm}-${dd}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  showToast(`バックアップを保存しました（タスク ${todos.length}件）`);
});

// JSONバックアップ読み込み（インポート）
importBtn.addEventListener('click', () => {
  importFileInput.value = '';
  importFileInput.click();
});

importFileInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      const parsed = JSON.parse(event.target.result);

      if (!parsed || !Array.isArray(parsed.todos) || !Array.isArray(parsed.groups)) {
        alert('無効なバックアップファイルです。正しいJSONファイルを選択してください。');
        return;
      }

      if (parsed.groups.length === 0) {
        alert('グループデータが空のため復元できません。');
        return;
      }

      const ok = confirm(
        `バックアップデータ（グループ ${parsed.groups.length}件、タスク ${parsed.todos.length}件）を復元しますか？\n※現在のデータは上書きされます。`
      );
      if (!ok) return;

      groups = parsed.groups;
      todos = parsed.todos;
      currentGroup = 'all';
      currentFilter = 'all';

      filterBtns.forEach(b => {
        if (b.dataset.filter === 'all') {
          b.classList.add('bg-white', 'text-[#b56a78]', 'shadow-sm');
          b.classList.remove('text-stone-500');
        } else {
          b.classList.remove('bg-white', 'text-[#b56a78]', 'shadow-sm');
          b.classList.add('text-stone-500');
        }
      });

      saveGroups();
      saveTodos();
      renderGroupControls();
      renderTodos();
      showToast(`データを復元しました（タスク ${todos.length}件）`);
    } catch (err) {
      alert('ファイルの読み込みに失敗しました。JSON形式が壊れている可能性があります。');
    }
  };
  reader.readAsText(file);
});

// 今日の日付を表示
function displayCurrentDate() {
  const now = new Date();
  const options = { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' };
  currentDateEl.textContent = now.toLocaleDateString('ja-JP', options);
}

// グループの読み込み・保存
function loadGroups() {
  const saved = localStorage.getItem(GROUPS_KEY);
  if (saved) {
    try {
      groups = JSON.parse(saved);
    } catch (e) {
      groups = [...DEFAULT_GROUPS];
    }
  } else {
    groups = [...DEFAULT_GROUPS];
    saveGroups();
  }
}

function saveGroups() {
  localStorage.setItem(GROUPS_KEY, JSON.stringify(groups));
}

// タスクの読み込み・保存
function loadTodos() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      todos = JSON.parse(saved);
    } catch (e) {
      todos = [];
    }
  } else {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    todos = [
      { id: '1', text: 'プロジェクトの企画書を作成する', groupId: 'work', priority: 'high', repeat: 'none', dueDate: todayStr, dueTime: '17:00', completed: false, completedAt: null, notified: false },
      { id: '2', text: '週末のカフェの予約をする', groupId: 'private', priority: 'medium', repeat: 'none', dueDate: '', dueTime: '', completed: false, completedAt: null, notified: false },
      { id: '3', text: 'コーヒー豆とミルクを買う', groupId: 'shopping', priority: 'low', repeat: 'weekly', dueDate: '', dueTime: '', completed: true, completedAt: now.toISOString(), notified: false }
    ];
    saveTodos();
  }
}

function saveTodos() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

// カラー情報取得ヘルパー
function getColorConfig(colorId) {
  return GROUP_COLORS.find(c => c.id === colorId) || GROUP_COLORS[0];
}

// グループタブ＆セレクトボックスの再描画
function renderGroupControls() {
  const totalActiveCount = todos.filter(t => !t.completed).length;

  let tabsHtml = `
    <button type="button" data-group="all" class="group-tab shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
      currentGroup === 'all'
        ? 'bg-[#d48c99] text-white shadow-xs shadow-[#d48c99]/40'
        : 'bg-white text-stone-600 hover:bg-[#faeff1] border border-[#f0e1e5]'
    }">
      <span>すべて</span>
      <span class="px-1.5 py-0.2 rounded-full text-[10px] ${
        currentGroup === 'all' ? 'bg-white/25 text-white' : 'bg-[#f8eff1] text-[#b56a78]'
      }">${totalActiveCount}</span>
    </button>
  `;

  groups.forEach(group => {
    const activeCount = todos.filter(t => t.groupId === group.id && !t.completed).length;
    const isSelected = currentGroup === group.id;
    const colorCfg = getColorConfig(group.color);

    tabsHtml += `
      <button type="button" data-group="${group.id}" class="group-tab shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
        isSelected
          ? 'bg-[#d48c99] text-white shadow-xs shadow-[#d48c99]/40'
          : 'bg-white text-stone-600 hover:bg-[#faeff1] border border-[#f0e1e5]'
      }">
        <span class="w-2 h-2 rounded-full ${isSelected ? 'bg-white' : colorCfg.dot}"></span>
        <span>${escapeHtml(group.name)}</span>
        <span class="px-1.5 py-0.2 rounded-full text-[10px] ${
          isSelected ? 'bg-white/25 text-white' : 'bg-[#f8eff1] text-stone-500'
        }">${activeCount}</span>
      </button>
    `;
  });

  groupTabsContainer.innerHTML = tabsHtml;

  document.querySelectorAll('.group-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      currentGroup = btn.dataset.group;
      if (currentGroup !== 'all') {
        todoGroupSelect.value = currentGroup;
      }
      renderGroupControls();
      renderTodos();
    });
  });

  const optionsHtml = groups.map(g => `<option value="${g.id}">${escapeHtml(g.name)}</option>`).join('');
  const prevAddVal = todoGroupSelect.value;
  todoGroupSelect.innerHTML = optionsHtml;
  if (currentGroup !== 'all' && groups.some(g => g.id === currentGroup)) {
    todoGroupSelect.value = currentGroup;
  } else if (groups.some(g => g.id === prevAddVal)) {
    todoGroupSelect.value = prevAddVal;
  }

  editGroupSelect.innerHTML = optionsHtml;
}

// タスクの追加
todoForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = todoInput.value.trim();
  if (!text) return;

  let dueDateVal = todoDueDate.value;
  const dueTimeVal = todoDueTime.value;
  if (!dueDateVal && dueTimeVal) {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    dueDateVal = `${yyyy}-${mm}-${dd}`;
  }

  const newTodo = {
    id: Date.now().toString(),
    text: text,
    groupId: todoGroupSelect.value || (groups[0] ? groups[0].id : 'other'),
    priority: todoPriority.value,
    repeat: todoRepeat.value || 'none',
    dueDate: dueDateVal,
    dueTime: dueTimeVal,
    completed: false,
    completedAt: null,
    notified: false
  };

  todos.unshift(newTodo);
  saveTodos();
  renderGroupControls();
  renderTodos();

  if (dueTimeVal && !isNotificationEnabled) {
    showToast('右上の「通知OFF」を押すと期限時間に通知が届きます');
  }

  todoInput.value = '';
  todoDueDate.value = '';
  todoDueTime.value = '';
  todoPriority.value = 'medium';
  todoRepeat.value = 'none';
  todoInput.focus();
});

// タスクのコピー（複製）
function duplicateTodo(id) {
  const target = todos.find(t => t.id === id);
  if (!target) return;

  const copiedTodo = {
    ...target,
    id: Date.now().toString() + '_' + Math.random().toString(36).slice(2, 6),
    completed: false,
    completedAt: null,
    notified: false,
    repeatSpawned: false
  };

  const targetIdx = todos.findIndex(t => t.id === id);
  if (targetIdx !== -1) {
    todos.splice(targetIdx, 0, copiedTodo);
  } else {
    todos.unshift(copiedTodo);
  }

  saveTodos();
  renderGroupControls();
  renderTodos();
  showToast('タスクをコピーして作成しました');
}

// 完了状態の切り替え（繰り返し設定があれば次回タスクを自動生成）
function toggleTodo(id) {
  let spawnedNextTodo = null;

  todos = todos.map(todo => {
    if (todo.id !== id) return todo;
    const nextCompleted = !todo.completed;
    const repeatType = todo.repeat || 'none';

    if (nextCompleted && repeatType !== 'none' && !todo.repeatSpawned) {
      const nextDate = getNextDueDate(todo.dueDate, repeatType);
      spawnedNextTodo = {
        ...todo,
        id: Date.now().toString() + '_' + Math.random().toString(36).slice(2, 6),
        dueDate: nextDate,
        completed: false,
        completedAt: null,
        notified: false,
        repeatSpawned: false
      };
    }

    return {
      ...todo,
      completed: nextCompleted,
      completedAt: nextCompleted ? new Date().toISOString() : null,
      repeatSpawned: nextCompleted && repeatType !== 'none' ? true : todo.repeatSpawned
    };
  });

  if (spawnedNextTodo) {
    todos.unshift(spawnedNextTodo);
    const shortDate = spawnedNextTodo.dueDate
      ? `${Number(spawnedNextTodo.dueDate.split('-')[1])}/${Number(spawnedNextTodo.dueDate.split('-')[2])}`
      : '';
    showToast(`次回のタスク（${shortDate}）を自動作成しました`);
  }

  saveTodos();
  renderGroupControls();
  renderTodos();
}

// タスクの削除
function deleteTodo(id) {
  todos = todos.filter(todo => todo.id !== id);
  saveTodos();
  renderGroupControls();
  renderTodos();
}

// 完了済みタスクの一括削除
clearCompletedBtn.addEventListener('click', () => {
  if (currentGroup === 'all') {
    todos = todos.filter(todo => !todo.completed);
  } else {
    todos = todos.filter(todo => !(todo.completed && todo.groupId === currentGroup));
  }
  saveTodos();
  renderGroupControls();
  renderTodos();
});

// ステータスフィルター切り替え
filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => {
      b.classList.remove('bg-white', 'text-[#b56a78]', 'shadow-sm');
      b.classList.add('text-stone-500');
    });
    btn.classList.add('bg-white', 'text-[#b56a78]', 'shadow-sm');
    btn.classList.remove('text-stone-500');

    currentFilter = btn.dataset.filter;
    renderTodos();
  });
});

// 編集モーダルを開く
function openEditModal(id) {
  const todo = todos.find(t => t.id === id);
  if (!todo) return;

  editId.value = todo.id;
  editText.value = todo.text;
  editGroupSelect.value = groups.some(g => g.id === todo.groupId) ? todo.groupId : (groups[0]?.id || '');
  editPriority.value = todo.priority;
  editRepeat.value = todo.repeat || 'none';
  editDueDate.value = todo.dueDate || '';
  editDueTime.value = todo.dueTime || '';

  editModal.classList.remove('hidden');
  editModal.classList.add('flex');
  editText.focus();
}

function closeEditModal() {
  editModal.classList.add('hidden');
  editModal.classList.remove('flex');
}

cancelEditBtn.addEventListener('click', closeEditModal);
editModal.addEventListener('click', (e) => {
  if (e.target === editModal) closeEditModal();
});

editForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const id = editId.value;
  const text = editText.value.trim();
  if (!text) return;

  let newDueDate = editDueDate.value;
  const newDueTime = editDueTime.value;
  if (!newDueDate && newDueTime) {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    newDueDate = `${yyyy}-${mm}-${dd}`;
  }

  todos = todos.map(todo => {
    if (todo.id !== id) return todo;
    const isDateTimeChanged = todo.dueDate !== newDueDate || todo.dueTime !== newDueTime;
    return {
      ...todo,
      text,
      groupId: editGroupSelect.value,
      priority: editPriority.value,
      repeat: editRepeat.value || 'none',
      dueDate: newDueDate,
      dueTime: newDueTime,
      notified: isDateTimeChanged ? false : todo.notified
    };
  });

  saveTodos();
  renderGroupControls();
  renderTodos();
  closeEditModal();
});

// グループ管理モーダル操作
function openGroupModal() {
  editingGroupId = null;
  renderColorPicker();
  renderManageGroupList();
  groupModal.classList.remove('hidden');
  groupModal.classList.add('flex');
}

function closeGroupModal() {
  editingGroupId = null;
  groupModal.classList.add('hidden');
  groupModal.classList.remove('flex');
}

openGroupModalBtn.addEventListener('click', openGroupModal);
closeGroupModalBtn.addEventListener('click', closeGroupModal);
groupModal.addEventListener('click', (e) => {
  if (e.target === groupModal) closeGroupModal();
});

function renderColorPicker() {
  colorPickerContainer.innerHTML = GROUP_COLORS.map(c => `
    <button type="button" data-color="${c.id}" title="${c.name}"
      class="color-opt w-5 h-5 rounded-full ${c.dot} transition transform cursor-pointer ${
        selectedNewGroupColor === c.id ? 'ring-2 ring-offset-2 ring-[#d48c99] scale-110' : 'opacity-75 hover:opacity-100'
      }">
    </button>
  `).join('');

  document.querySelectorAll('.color-opt').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedNewGroupColor = btn.dataset.color;
      renderColorPicker();
    });
  });
}

function moveGroup(index, direction) {
  const targetIndex = index + direction;
  if (targetIndex < 0 || targetIndex >= groups.length) return;

  const temp = groups[index];
  groups[index] = groups[targetIndex];
  groups[targetIndex] = temp;

  saveGroups();
  renderManageGroupList();
  renderGroupControls();
}

function renderManageGroupList() {
  manageGroupList.innerHTML = groups.map((g, index) => {
    const colorCfg = getColorConfig(g.color);
    const taskCount = todos.filter(t => t.groupId === g.id).length;
    const canDelete = groups.length > 1;
    const isFirst = index === 0;
    const isLast = index === groups.length - 1;

    if (editingGroupId === g.id) {
      return `
        <li class="p-3 rounded-xl bg-[#fdf8f9] border border-[#dfa4b0] space-y-2.5">
          <div class="flex items-center gap-2">
            <input type="text" id="edit-group-name-input" value="${escapeHtml(g.name)}" maxlength="15"
              class="flex-1 rounded-lg border border-[#e8d4d9] bg-white px-2.5 py-1 text-sm text-stone-700 focus:outline-none focus:border-[#d48c99]">
          </div>
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-1.5">
              ${GROUP_COLORS.map(c => `
                <button type="button" data-edit-color="${c.id}" title="${c.name}"
                  class="edit-color-opt w-4 h-4 rounded-full ${c.dot} transition cursor-pointer ${
                    editingGroupColor === c.id ? 'ring-2 ring-offset-1 ring-[#d48c99] scale-110' : 'opacity-70 hover:opacity-100'
                  }">
                </button>
              `).join('')}
            </div>
            <div class="flex items-center gap-1 shrink-0">
              <button type="button" id="cancel-edit-group-btn" class="text-xs text-stone-400 hover:text-stone-600 px-2 py-1 rounded-lg hover:bg-white transition cursor-pointer">
                取消
              </button>
              <button type="button" id="save-edit-group-btn" data-save-group="${g.id}" class="text-xs font-semibold text-white bg-[#d48c99] hover:bg-[#c57b88] px-2.5 py-1 rounded-lg transition cursor-pointer">
                保存
              </button>
            </div>
          </div>
        </li>
      `;
    }

    return `
      <li class="flex items-center justify-between px-3 py-2 rounded-xl bg-white border border-[#f2e2e5] gap-2">
        <div class="flex items-center gap-2 min-w-0">
          <div class="flex flex-col shrink-0">
            <button type="button" data-move-up="${index}" ${isFirst ? 'disabled' : ''} title="上へ移動"
              class="move-up-btn p-0.5 leading-none rounded text-stone-400 hover:text-[#b56a78] hover:bg-[#faeff1] disabled:opacity-25 disabled:pointer-events-none transition cursor-pointer">
              <svg class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 15l7-7 7 7"></path></svg>
            </button>
            <button type="button" data-move-down="${index}" ${isLast ? 'disabled' : ''} title="下へ移動"
              class="move-down-btn p-0.5 leading-none rounded text-stone-400 hover:text-[#b56a78] hover:bg-[#faeff1] disabled:opacity-25 disabled:pointer-events-none transition cursor-pointer">
              <svg class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"></path></svg>
            </button>
          </div>

          <span class="w-2.5 h-2.5 rounded-full shrink-0 ${colorCfg.dot}"></span>
          <span class="text-sm font-medium text-stone-700 truncate">${escapeHtml(g.name)}</span>
          <span class="text-[11px] text-stone-400 shrink-0">(${taskCount}件)</span>
        </div>

        <div class="flex items-center gap-1 shrink-0">
          <button type="button" data-edit-group="${g.id}" class="edit-group-btn text-xs text-stone-400 hover:text-[#b56a78] px-2 py-1 rounded-lg hover:bg-[#faeff1] transition cursor-pointer">
            編集
          </button>
          ${canDelete ? `
            <button type="button" data-del-group="${g.id}" class="del-group-btn text-xs text-stone-400 hover:text-[#c76b7c] px-2 py-1 rounded-lg hover:bg-[#faeff1] transition cursor-pointer">
              削除
            </button>
          ` : `<span class="text-[11px] text-stone-300 px-1">必須</span>`}
        </div>
      </li>
    `;
  }).join('');

  document.querySelectorAll('.move-up-btn').forEach(btn => {
    btn.addEventListener('click', () => moveGroup(Number(btn.dataset.moveUp), -1));
  });
  document.querySelectorAll('.move-down-btn').forEach(btn => {
    btn.addEventListener('click', () => moveGroup(Number(btn.dataset.moveDown), 1));
  });

  document.querySelectorAll('.edit-group-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = groups.find(g => g.id === btn.dataset.editGroup);
      if (!target) return;
      editingGroupId = target.id;
      editingGroupColor = target.color;
      renderManageGroupList();
      const input = document.getElementById('edit-group-name-input');
      if (input) {
        input.focus();
        input.select();
      }
    });
  });

  if (editingGroupId) {
    document.querySelectorAll('.edit-color-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        editingGroupColor = btn.dataset.editColor;
        renderManageGroupList();
      });
    });

    const cancelBtn = document.getElementById('cancel-edit-group-btn');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => {
        editingGroupId = null;
        renderManageGroupList();
      });
    }

    const saveBtn = document.getElementById('save-edit-group-btn');
    const nameInput = document.getElementById('edit-group-name-input');
    const commitGroupEdit = () => {
      const newName = nameInput ? nameInput.value.trim() : '';
      if (!newName) return;
      groups = groups.map(g =>
        g.id === editingGroupId ? { ...g, name: newName, color: editingGroupColor } : g
      );
      editingGroupId = null;
      saveGroups();
      renderManageGroupList();
      renderGroupControls();
      renderTodos();
    };

    if (saveBtn) saveBtn.addEventListener('click', commitGroupEdit);
    if (nameInput) {
      nameInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          commitGroupEdit();
        } else if (e.key === 'Escape') {
          editingGroupId = null;
          renderManageGroupList();
        }
      });
    }
  }

  document.querySelectorAll('.del-group-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.delGroup;
      if (groups.length <= 1) return;

      const fallbackGroup = groups.find(g => g.id !== targetId);
      todos = todos.map(t => t.groupId === targetId ? { ...t, groupId: fallbackGroup.id } : t);
      groups = groups.filter(g => g.id !== targetId);

      if (currentGroup === targetId) {
        currentGroup = 'all';
      }

      saveGroups();
      saveTodos();
      renderManageGroupList();
      renderGroupControls();
      renderTodos();
    });
  });
}

addGroupForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = newGroupNameInput.value.trim();
  if (!name) return;

  const newGroup = {
    id: 'grp_' + Date.now().toString(),
    name: name,
    color: selectedNewGroupColor
  };

  groups.push(newGroup);
  saveGroups();
  newGroupNameInput.value = '';

  renderManageGroupList();
  renderGroupControls();
  renderTodos();
});

// 優先度バッジ
function getPriorityBadge(priority) {
  switch (priority) {
    case 'high':
      return `<span class="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#fcebef] text-[#c46273] border border-[#f5d3dc]">高</span>`;
    case 'low':
      return `<span class="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#f5f2f3] text-stone-500 border border-[#e6dfe1]">低</span>`;
    default:
      return `<span class="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#fcf4ee] text-[#bd7b58] border border-[#f5e1d3]">中</span>`;
  }
}

// 繰り返しバッジ
function getRepeatBadge(repeat) {
  if (!repeat || repeat === 'none') return '';
  const labels = {
    daily: '毎日',
    weekly: '毎週',
    monthly: '毎月'
  };
  const label = labels[repeat] || '';
  if (!label) return '';

  return `
    <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-[#f6f1f8] text-[#8a6899] border border-[#e8dced]">
      <svg class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
      </svg>
      ${label}
    </span>
  `;
}

// グループバッジ
function getGroupBadge(groupId) {
  const group = groups.find(g => g.id === groupId);
  if (!group) return '';
  const colorCfg = getColorConfig(group.color);
  return `
    <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border ${colorCfg.badge}">
      <span class="w-1.5 h-1.5 rounded-full ${colorCfg.dot}"></span>
      ${escapeHtml(group.name)}
    </span>
  `;
}

// 期限日・時間のフォーマットと期限切れ判定
function formatDueDateTime(dateStr, timeStr, isCompleted) {
  if (!dateStr && !timeStr) return '';

  const now = new Date();
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  let colorClass = 'text-stone-400 bg-[#f9f3f4] border-[#efe3e6]';
  let label = '';

  if (dateStr) {
    const dueDateObj = new Date(dateStr + 'T00:00:00');
    const month = dueDateObj.getMonth() + 1;
    const day = dueDateObj.getDate();
    const formattedDate = `${month}/${day}`;
    const isSameDay = dueDateObj.getTime() === todayStart.getTime();

    if (timeStr) {
      const dueDateTime = new Date(`${dateStr}T${timeStr}:00`);
      const isOverdue = !isCompleted && dueDateTime < now;

      if (isOverdue) {
        colorClass = 'text-[#c45c6e] bg-[#fcebef] border-[#f5d3dc] font-semibold';
        label = `期限切れ (${formattedDate} ${timeStr})`;
      } else if (isSameDay) {
        colorClass = 'text-[#bd7b58] bg-[#fcf4ee] border-[#f5e1d3] font-semibold';
        label = `今日 ${timeStr}`;
      } else {
        label = `${formattedDate} ${timeStr}`;
      }
    } else {
      const isOverdue = !isCompleted && dueDateObj < todayStart;

      if (isOverdue) {
        colorClass = 'text-[#c45c6e] bg-[#fcebef] border-[#f5d3dc] font-semibold';
        label = `期限切れ (${formattedDate})`;
      } else if (isSameDay) {
        colorClass = 'text-[#bd7b58] bg-[#fcf4ee] border-[#f5e1d3] font-semibold';
        label = `今日まで`;
      } else {
        label = formattedDate;
      }
    }
  } else if (timeStr) {
    label = timeStr;
  }

  return `
    <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] border ${colorClass}">
      <svg class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path>
      </svg>
      ${label}
    </span>
  `;
}

// 完了日時のフォーマット表示
function formatCompletedAt(isoStr, isCompleted) {
  if (!isCompleted || !isoStr) return '';

  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return '';

  const month = d.getMonth() + 1;
  const day = d.getDate();
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');

  return `
    <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-[#f1f6f3] text-[#5e856f] border border-[#dce8e1]">
      <svg class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"></path>
      </svg>
      完了: ${month}/${day} ${hours}:${minutes}
    </span>
  `;
}

// HTMLエスケープ処理
function escapeHtml(str) {
  return str.replace(/[&<>"']/g, function (match) {
    const escape = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    };
    return escape[match];
  });
}

// タスク1件分のHTMLを生成するヘルパー
function buildTodoItemHtml(todo, idx, list) {
  const prevTodo = idx > 0 ? list[idx - 1] : null;
  const nextTodo = idx < list.length - 1 ? list[idx + 1] : null;

  const canMoveUp = canSwapTodos(todo, prevTodo);
  const canMoveDown = canSwapTodos(todo, nextTodo);
  const isMovableItem =
    sortMode === 'manual' ||
    (sortMode === 'dueDate' && !todo.dueDate) ||
    (sortMode === 'priority' && (canMoveUp || canMoveDown));

  const reorderControlsHtml = isMovableItem ? `
    <div class="flex flex-col items-center justify-center shrink-0 -ml-1 mr-0.5 text-stone-300">
      <button type="button" onclick="moveTodoRelative('${todo.id}', -1)" ${canMoveUp ? '' : 'disabled'} title="上へ移動"
        class="p-0.5 leading-none rounded hover:text-[#b56a78] hover:bg-[#faeff1] disabled:opacity-25 disabled:pointer-events-none transition cursor-pointer">
        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M5 15l7-7 7 7"></path>
        </svg>
      </button>
      <button type="button" onclick="moveTodoRelative('${todo.id}', 1)" ${canMoveDown ? '' : 'disabled'} title="下へ移動"
        class="p-0.5 leading-none rounded hover:text-[#b56a78] hover:bg-[#faeff1] disabled:opacity-25 disabled:pointer-events-none transition cursor-pointer">
        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"></path>
        </svg>
      </button>
    </div>
  ` : '';

  return `
    <li data-todo-id="${todo.id}" ${isMovableItem ? 'draggable="true"' : ''}
      class="todo-item group bg-white rounded-2xl p-3.5 sm:p-4 shadow-xs shadow-[#e6cfd4]/40 border border-[#f2e2e5] hover:border-[#e3b8c1] transition-all flex items-center justify-between gap-3 animate-slide-in ${todo.completed ? 'bg-[#fcf8f9]' : ''} ${isMovableItem ? 'cursor-grab active:cursor-grabbing' : ''}">
      <div class="flex items-center gap-2.5 sm:gap-3 flex-1 min-w-0">
        ${reorderControlsHtml}

        <!-- カスタムチェックボックス -->
        <label class="relative flex items-center justify-center cursor-pointer shrink-0">
          <input type="checkbox" class="sr-only checkbox-custom" ${todo.completed ? 'checked' : ''} onchange="toggleTodo('${todo.id}')">
          <div class="w-5 h-5 rounded-full border-2 border-[#dcc2c7] flex items-center justify-center transition-colors hover:border-[#d48c99]">
            <svg class="w-3 h-3 text-white check-icon" fill="none" stroke="currentColor" stroke-width="3" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"></path>
            </svg>
          </div>
        </label>

        <!-- タスク本文＆メタ情報 -->
        <div class="flex-1 min-w-0">
          <p class="text-sm sm:text-base font-medium break-words transition-all ${todo.completed ? 'line-through text-stone-400' : 'text-stone-700'}">
            ${escapeHtml(todo.text)}
          </p>
          <div class="flex flex-wrap items-center gap-1.5 mt-1.5">
            ${getGroupBadge(todo.groupId)}
            ${getPriorityBadge(todo.priority)}
            ${getRepeatBadge(todo.repeat)}
            ${formatDueDateTime(todo.dueDate, todo.dueTime, todo.completed)}
            ${formatCompletedAt(todo.completedAt, todo.completed)}
          </div>
        </div>
      </div>

      <!-- アクションボタン（コピー・編集・削除） -->
      <div class="flex items-center gap-0.5 sm:gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity shrink-0">
        <button type="button" onclick="duplicateTodo('${todo.id}')" title="コピーして作成"
          class="p-2 text-stone-400 hover:text-[#b56a78] hover:bg-[#faeff1] rounded-xl transition cursor-pointer">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"></path>
          </svg>
        </button>
        <button type="button" onclick="openEditModal('${todo.id}')" title="編集"
          class="p-2 text-stone-400 hover:text-[#b56a78] hover:bg-[#faeff1] rounded-xl transition cursor-pointer">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
          </svg>
        </button>
        <button type="button" onclick="deleteTodo('${todo.id}')" title="削除"
          class="p-2 text-stone-400 hover:text-[#c45c6e] hover:bg-[#fcebef] rounded-xl transition cursor-pointer">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
          </svg>
        </button>
      </div>
    </li>
  `;
}

// 進捗バーとリストの再描画
function renderTodos() {
  const scopedTodos = currentGroup === 'all'
    ? todos
    : todos.filter(t => t.groupId === currentGroup);

  const total = scopedTodos.length;
  const completedCount = scopedTodos.filter(t => t.completed).length;
  const percentage = total === 0 ? 0 : Math.round((completedCount / total) * 100);

  if (currentGroup === 'all') {
    progressScopeTitle.textContent = '全体のタスク達成度';
    progressLabel.textContent = '全体の完了率';
  } else {
    const grp = groups.find(g => g.id === currentGroup);
    const grpName = grp ? grp.name : '';
    progressScopeTitle.textContent = `「${grpName}」のタスク達成度`;
    progressLabel.textContent = `${grpName}の完了率`;
  }

  progressBar.style.width = `${percentage}%`;
  progressPercentage.textContent = `${percentage}%`;
  progressCount.textContent = `${completedCount} / ${total} 完了`;

  if (completedCount > 0) {
    clearCompletedBtn.classList.remove('hidden');
  } else {
    clearCompletedBtn.classList.add('hidden');
  }

  // 「すべて」タブ表示時は、未完了を上に表示し、その下に完了済み開閉バー＆完了済みリストを配置
  if (currentFilter === 'all') {
    const activeTodos = sortTodoList(scopedTodos.filter(t => !t.completed));
    const completedTodos = sortTodoList(scopedTodos.filter(t => t.completed));

    if (activeTodos.length === 0 && completedTodos.length === 0) {
      todoList.innerHTML = '';
      emptyState.classList.remove('hidden');

      if (currentGroup !== 'all') {
        const grp = groups.find(g => g.id === currentGroup);
        emptyTitle.textContent = `「${grp ? grp.name : ''}」のタスクはありません`;
        emptySubtitle.textContent = '上のフォームから新しいタスクを追加してみましょう';
      } else {
        emptyTitle.textContent = 'タスクがありません';
        emptySubtitle.textContent = '上のフォームから新しいタスクを追加してみましょう';
      }
      return;
    }

    emptyState.classList.add('hidden');

    let html = activeTodos.map((todo, idx) => buildTodoItemHtml(todo, idx, activeTodos)).join('');

    if (completedTodos.length > 0) {
      html += `
        <li class="pt-2 pb-0.5 list-none">
          <button type="button" onclick="toggleHideCompleted()"
            class="w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-[#f8eff1]/80 hover:bg-[#f3e3e7] border border-[#ebd5da] text-xs font-semibold text-[#9f5c69] transition cursor-pointer">
            <span class="inline-flex items-center gap-2">
              <svg class="w-3.5 h-3.5 transition-transform duration-200 ${hideCompletedInAll ? '-rotate-90' : ''}" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"></path>
              </svg>
              <span>${hideCompletedInAll ? '完了済みを再表示' : '完了済みを非表示'}</span>
            </span>
            <span class="px-2 py-0.5 rounded-full text-[11px] bg-white/80 text-[#b56a78]">
              ${completedTodos.length}件
            </span>
          </button>
        </li>
      `;

      if (!hideCompletedInAll) {
        html += completedTodos.map((todo, idx) => buildTodoItemHtml(todo, idx, completedTodos)).join('');
      }
    }

    todoList.innerHTML = html;
    attachDragAndDropEvents();
    return;
  }

  // 「未完了」「完了」タブ表示時
  const filteredTodos = getDisplayTodos(scopedTodos);

  if (filteredTodos.length === 0) {
    todoList.innerHTML = '';
    emptyState.classList.remove('hidden');

    if (currentGroup !== 'all') {
      const grp = groups.find(g => g.id === currentGroup);
      emptyTitle.textContent = `「${grp ? grp.name : ''}」のタスクはありません`;
      emptySubtitle.textContent = '上のフォームから新しいタスクを追加してみましょう';
    } else {
      emptyTitle.textContent = 'タスクがありません';
      emptySubtitle.textContent = '上のフォームから新しいタスクを追加してみましょう';
    }
    return;
  }

  emptyState.classList.add('hidden');
  todoList.innerHTML = filteredTodos.map((todo, idx) => buildTodoItemHtml(todo, idx, filteredTodos)).join('');
  attachDragAndDropEvents();
}

// ドラッグ＆ドロップによる並び替えイベント設定
function attachDragAndDropEvents() {
  const items = document.querySelectorAll('.todo-item[draggable="true"]');
  items.forEach(item => {
    item.addEventListener('dragstart', (e) => {
      draggedTodoId = item.dataset.todoId;
      item.classList.add('opacity-50', 'scale-[0.99]');
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', draggedTodoId);
      }
    });

    item.addEventListener('dragend', () => {
      draggedTodoId = null;
      item.classList.remove('opacity-50', 'scale-[0.99]');
      document.querySelectorAll('.todo-item').forEach(el => {
        el.classList.remove('border-[#d48c99]', 'bg-[#fdf6f8]');
      });
    });

    item.addEventListener('dragover', (e) => {
      e.preventDefault();
      if (!draggedTodoId || draggedTodoId === item.dataset.todoId) return;
      const srcTodo = todos.find(t => t.id === draggedTodoId);
      const dstTodo = todos.find(t => t.id === item.dataset.todoId);
      if (!canSwapTodos(srcTodo, dstTodo)) return;
      if (currentFilter === 'all' && srcTodo.completed !== dstTodo.completed) return;

      item.classList.add('border-[#d48c99]', 'bg-[#fdf6f8]');
    });

    item.addEventListener('dragleave', () => {
      item.classList.remove('border-[#d48c99]', 'bg-[#fdf6f8]');
    });

    item.addEventListener('drop', (e) => {
      e.preventDefault();
      item.classList.remove('border-[#d48c99]', 'bg-[#fdf6f8]');
      const targetId = item.dataset.todoId;
      if (!draggedTodoId || draggedTodoId === targetId) return;

      const srcTodo = todos.find(t => t.id === draggedTodoId);
      const dstTodo = todos.find(t => t.id === targetId);
      if (!canSwapTodos(srcTodo, dstTodo)) return;
      if (currentFilter === 'all' && srcTodo.completed !== dstTodo.completed) return;

      swapTodoOrder(draggedTodoId, targetId);
    });
  });
}

// アプリ起動
init();