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

// ジャンル絞り込みセレクトボックスの更新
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
export function renderCourseList(container, courses, statusFilter, genreFilter) {
  const filtered = courses.filter(course => {
    const { isCompleted } = calcProgress(course);
    if (statusFilter === 'completed' && !isCompleted) return false;
    if (statusFilter === 'in-progress' && isCompleted) return false;
    if (genreFilter !== 'all' && !(course.genres || []).includes(genreFilter)) return false;
    return true;
  });

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <p>該当する講座がありません。「＋ 講座を追加」から登録するか、絞り込みを変更してください🌸</p>
      </div>
    `;
    return;
  }

  container.innerHTML = filtered.map(course => {
    const { percent, remainMinutes, remainLectures, isCompleted } = calcProgress(course);
    const doneSections = course.sections.filter(s => s.done).length;

    const genreHtml = (course.genres && course.genres.length > 0)
      ? `<div class="tag-group">${course.genres.map(g => `<span class="genre-badge">💻 ${escapeHtml(g)}</span>`).join('')}</div>`
      : '';

    const purposeHtml = course.purposes.length > 0
      ? course.purposes.map(p => `<span class="purpose-badge"># ${escapeHtml(p)}</span>`).join('')
      : `<span class="purpose-badge" style="opacity:0.6;">目的未設定</span>`;

    return `
      <article class="course-card" data-id="${course.id}">
        <div class="card-top">
          <h3 class="course-title" data-action="detail">${escapeHtml(course.title)}</h3>
          <div class="card-menu">
            ${course.url ? `<a href="${escapeHtml(course.url)}" target="_blank" rel="noopener" class="icon-btn" title="Udemyを開く">🔗</a>` : ''}
            <button class="icon-btn" data-action="edit" title="編集">✏️</button>
            <button class="icon-btn" data-action="delete" title="削除">🗑️</button>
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

// タグセレクター共通描画（ジャンル・目的の両方に対応）
export function renderTagSelector(container, allTags, selectedTags, extraClass = '') {
  container.innerHTML = allTags.map(tag => {
    const isSelected = selectedTags.includes(tag);
    return `
      <button type="button" class="selectable-tag ${extraClass} ${isSelected ? 'selected' : ''}" data-tag="${escapeHtml(tag)}">
        ${isSelected ? '✓ ' : ''}${escapeHtml(tag)}
      </button>
    `;
  }).join('');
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