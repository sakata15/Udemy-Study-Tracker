const PRIORITY_META = {
  high: { label: '🔥 優先度: 高', className: 'high', rank: 3 },
  medium: { label: '🌸 優先度: 中', className: 'medium', rank: 2 },
  low: { label: '🌿 優先度: 低', className: 'low', rank: 1 }
};

export function formatMinutes(mins) {
  const m = Math.max(0, Math.round(mins));
  const h = Math.floor(m / 60);
  const rem = m % 60;
  if (h === 0) return `${rem}分`;
  if (rem === 0) return `${h}時間`;
  return `${h}時間${rem}分`;
}

export function calcProgress(course) {
  const timeRatio = course.totalMinutes > 0
    ? Math.min(1, course.watchedMinutes / course.totalMinutes)
    : 0;
  const lecRatio = course.totalLectures > 0
    ? Math.min(1, course.watchedLectures / course.totalLectures)
    : 0;

  const percent = Math.round(((timeRatio + lecRatio) / 2) * 100);
  const remainMinutes = Math.max(0, course.totalMinutes - course.watchedMinutes);
  const remainLectures = Math.max(0, course.totalLectures - course.watchedLectures);
  const isCompleted = percent >= 100 || (remainMinutes === 0 && remainLectures === 0);

  return { percent, remainMinutes, remainLectures, isCompleted };
}

export function renderSummary(container, courses) {
  const total = courses.length;
  const completed = courses.filter(c => calcProgress(c).isCompleted).length;
  const inProgress = total - completed;
  const totalWatchedMins = courses.reduce((acc, c) => acc + c.watchedMinutes, 0);

  container.innerHTML = `
    <div class="stat-pill">登録講座: <strong>${total}</strong>件</div>
    <div class="stat-pill">学習中: <strong>${inProgress}</strong>件</div>
    <div class="stat-pill">完了: <strong>${completed}</strong>件</div>
    <div class="stat-pill">累計視聴: <strong>${formatMinutes(totalWatchedMins)}</strong></div>
  `;
}

export function renderGenreFilterOptions(selectEl, courses, currentGenre) {
  const usedGenres = new Set();
  courses.forEach(c => (c.genres || []).forEach(g => usedGenres.add(g)));

  const options = ['<option value="all">すべてのジャンル</option>'];
  Array.from(usedGenres).sort().forEach(g => {
    const selected = g === currentGenre ? 'selected' : '';
    options.push(`<option value="${escapeHtml(g)}" ${selected}>${escapeHtml(g)}</option>`);
  });

  selectEl.innerHTML = options.join('');
}

// 講座カード一覧の描画
export function renderCourseList(container, courses, statusFilter, genreFilter, sortBy) {
  const filtered = courses.filter(course => {
    const { isCompleted } = calcProgress(course);
    if (statusFilter === 'completed' && !isCompleted) return false;
    if (statusFilter === 'in-progress' && isCompleted) return false;
    if (genreFilter !== 'all' && !(course.genres || []).includes(genreFilter)) return false;
    return true;
  });

  const sorted = [...filtered];
  if (sortBy === 'priority') {
    sorted.sort((a, b) => {
      const rankA = PRIORITY_META[a.priority || 'medium'].rank;
      const rankB = PRIORITY_META[b.priority || 'medium'].rank;
      return rankB - rankA;
    });
  } else if (sortBy === 'progress-desc') {
    sorted.sort((a, b) => calcProgress(b).percent - calcProgress(a).percent);
  } else if (sortBy === 'remain-asc') {
    sorted.sort((a, b) => calcProgress(a).remainMinutes - calcProgress(b).remainMinutes);
  } else if (sortBy === 'newest') {
    sorted.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }

  if (sorted.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <p>該当する講座がありません。「＋ 講座を追加」から登録するか、絞り込みを変更してください🌸</p>
      </div>
    `;
    return;
  }

  const isManualSort = sortBy === 'manual';

  container.innerHTML = sorted.map((course, idx) => {
    const { percent, remainMinutes, remainLectures, isCompleted } = calcProgress(course);
    const doneSections = course.sections.filter(s => s.done).length;
    const prio = PRIORITY_META[course.priority || 'medium'];

    const genreHtml = (course.genres && course.genres.length > 0)
      ? `<div class="tag-group">${course.genres.map(g => `<span class="genre-badge">💻 ${escapeHtml(g)}</span>`).join('')}</div>`
      : '';

    const purposeHtml = course.purposes.length > 0
      ? course.purposes.map(p => `<span class="purpose-badge"># ${escapeHtml(p)}</span>`).join('')
      : `<span class="purpose-badge" style="opacity:0.6;">目的未設定</span>`;

    const reorderHtml = isManualSort ? `
      <div class="reorder-controls" title="表示順を入れ替え">
        <button type="button" class="reorder-btn" data-action="move-up" ${idx === 0 ? 'disabled' : ''} aria-label="上へ移動">↑</button>
        <button type="button" class="reorder-btn" data-action="move-down" ${idx === sorted.length - 1 ? 'disabled' : ''} aria-label="下へ移動">↓</button>
      </div>
    ` : '';

    return `
      <article class="course-card ${prio.className === 'high' ? 'priority-high' : ''}" data-id="${course.id}">
        <div class="card-meta-header">
          <span class="priority-badge ${prio.className}">${prio.label}</span>
          ${reorderHtml}
        </div>

        <div class="card-top">
          <h3 class="course-title" data-action="detail">${escapeHtml(course.title)}</h3>
          <div class="card-menu">
            ${course.url ? `
              <a href="${escapeHtml(course.url)}" target="_blank" rel="noopener" class="icon-btn" title="Udemyを開く" aria-label="Udemyを開く">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
                  <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
                </svg>
              </a>` : ''}
            <button class="icon-btn" data-action="edit" title="編集" aria-label="編集">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>
                <path d="m15 5 4 4"/>
              </svg>
            </button>
            <button class="icon-btn" data-action="delete" title="削除" aria-label="削除">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M3 6h18"/>
                <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/>
                <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
                <line x1="10" x2="10" y1="11" y2="17"/>
                <line x1="14" x2="14" y1="11" y2="17"/>
              </svg>
            </button>
          </div>
        </div>

        <div class="tag-rows">
          ${genreHtml}
          <div class="tag-group">${purposeHtml}</div>
        </div>

        <div class="progress-box">
          <div class="progress-header">
            <span class="progress-percent">${percent}%</span>
            <span class="progress-remain">
              ${isCompleted ? '🎉 完了おめでとうございます！' : `残り ${formatMinutes(remainMinutes)} / あと ${remainLectures}本`}
            </span>
          </div>
          <div class="progress-bar-bg">
            <div class="progress-bar-fill ${isCompleted ? 'done' : ''}" style="width: ${percent}%"></div>
          </div>
          <div class="progress-sub-stats">
            <span>時間: ${formatMinutes(course.watchedMinutes)} / ${formatMinutes(course.totalMinutes)}</span>
            <span>講座: ${course.watchedLectures} / ${course.totalLectures}本</span>
          </div>
        </div>

        <div class="quick-log-area">
          <div class="quick-log-row">
            <div class="mini-input-group">
              <input type="number" class="input-add-mins" min="0" step="1" placeholder="0" aria-label="追加する分数">
              <span>分</span>
            </div>
            <div class="mini-input-group">
              <input type="number" class="input-add-lecs" min="0" step="1" placeholder="0" aria-label="追加する本数">
              <span>本</span>
            </div>
            <button type="button" class="btn btn-sm btn-primary" data-action="log-custom">記録する</button>
            <button type="button" class="btn btn-sm btn-outline" data-action="log-1lec" title="1レクチャー完了">+1本</button>
          </div>
        </div>

        <div class="card-footer-actions">
          <span class="help-text">
            ${course.sections.length > 0 ? `📑 セクション: ${doneSections}/${course.sections.length}完了` : '📑 セクション未設定'}
            ${course.memos.length > 0 ? ` ・ 📝 メモ${course.memos.length}件` : ''}
          </span>
          <button type="button" class="btn btn-sm btn-outline" data-action="detail">
            セクション・メモ
          </button>
        </div>
      </article>
    `;
  }).join('');
}

// 選択＆×削除対応のタグセレクター描画
export function renderTagSelector(container, allTags, selectedTags, extraClass = '') {
  const chipsHtml = allTags.map(tag => {
    const isSelected = selectedTags.includes(tag);
    return `
      <span class="tag-chip ${extraClass} ${isSelected ? 'selected' : ''}">
        <button type="button" class="tag-chip-toggle" data-tag="${escapeHtml(tag)}">
          ${isSelected ? '✓ ' : ''}${escapeHtml(tag)}
        </button>
        <button type="button" class="tag-chip-del" data-delete-tag="${escapeHtml(tag)}" title="このタグを削除">×</button>
      </span>
    `;
  }).join('');

  container.innerHTML = `
    ${chipsHtml}
    <button type="button" class="tag-restore-btn" data-restore-tags="true" title="消した初期タグを元に戻す">↺ 初期タグを復元</button>
  `;
}

export function renderDetailModal(container, course) {
  const sectionsHtml = course.sections.length > 0
    ? course.sections.map((sec, idx) => `
        <label class="section-item ${sec.done ? 'checked' : ''}">
          <input type="checkbox" data-sec-idx="${idx}" ${sec.done ? 'checked' : ''}>
          <span>${escapeHtml(sec.title)}</span>
        </label>
      `).join('')
    : `<p class="help-text">セクションが未設定です。編集ボタン（✏️）から「総セクション数」を入れると自動生成されます。</p>`;

  const memosHtml = course.memos.length > 0
    ? course.memos.map(m => `
        <div class="memo-item">
          <div>
            <span class="memo-date">${escapeHtml(m.createdAt)}</span>
            <div>${escapeHtml(m.text)}</div>
          </div>
          <button type="button" class="btn-danger-text" data-delete-memo="${m.id}">削除</button>
        </div>
      `).join('')
    : `<p class="help-text">まだメモはありません。</p>`;

  container.innerHTML = `
    <div class="form-group">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <label>📑 セクション進捗チェック（タップで完了切替）</label>
        <button type="button" class="btn btn-sm btn-outline" id="btn-add-single-section">＋ セクション追加</button>
      </div>
      <div class="detail-section-list">${sectionsHtml}</div>
    </div>

    <div class="form-group">
      <label>📝 学習メモ（気になった点・エラー解決メモなど）</label>
      <div style="display:flex; gap:8px;">
        <input type="text" id="new-memo-input" placeholder="メモを入力して追加...">
        <button type="button" class="btn btn-primary btn-sm" id="btn-add-memo">追加</button>
      </div>
      <div class="memo-list" style="margin-top:8px;">${memosHtml}</div>
    </div>
  `;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}