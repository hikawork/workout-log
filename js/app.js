/**
 * app.js
 * 메인 화면 렌더링 및 사용자 인터랙션 컨트롤러 (커스텀 SVG 아이콘 & 테마 지원)
 */

(function () {
  const Icons = window.WorkoutIcons;
  const Models = window.WorkoutModels;
  const Repo = window.WorkoutRepository;
  const Stats = window.WorkoutStats;

  const APP_VERSION = 'v1.7.0';
  const APP_BUILD_DATE = '2026.12.23 08:05';
  const THEME_STORAGE_KEY = 'workout_app_theme_v1';

  const THEMES = [
    {
      id: 'dark',
      label: '네온 다크',
      short: '🌙 다크',
      desc: '일렉트릭 라임',
      icon: '🌙',
      swatch: 'linear-gradient(135deg, #0d121f 0%, #a3e635 100%)',
      metaColor: '#0d121f',
    },
    {
      id: 'light',
      label: '클린 라이트',
      short: '☀️ 라이트',
      desc: '화이트 & 인디고',
      icon: '☀️',
      swatch: 'linear-gradient(135deg, #f8fafc 0%, #4f46e5 100%)',
      metaColor: '#f1f5f9',
    },
    {
      id: 'spring',
      label: '봄 · 사쿠라',
      short: '🌸 봄',
      desc: '벚꽃 핑크 & 새싹 민트',
      icon: '🌸',
      swatch: 'linear-gradient(135deg, #f43f5e 0%, #f472b6 55%, #34d399 100%)',
      metaColor: '#fff5f8',
    },
    {
      id: 'summer',
      label: '여름 · 오션',
      short: '🌊 여름',
      desc: '딥 마린 & 네온 아쿠아',
      icon: '🌊',
      swatch: 'linear-gradient(135deg, #061d33 0%, #00f2fe 100%)',
      metaColor: '#061d33',
    },
    {
      id: 'autumn',
      label: '가을 · 메이플',
      short: '🍁 가을',
      desc: '에스프레소 & 앰버 골드',
      icon: '🍁',
      swatch: 'linear-gradient(135deg, #2d1d14 0%, #f59e0b 60%, #ea580c 100%)',
      metaColor: '#1f140e',
    },
    {
      id: 'winter',
      label: '겨울 · 오로라',
      short: '❄️ 겨울',
      desc: '노르딕 설원 & 아이스',
      icon: '❄️',
      swatch: 'linear-gradient(135deg, #38bdf8 0%, #0284c7 50%, #8b5cf6 100%)',
      metaColor: '#eff6ff',
    },
  ];

  // 앱 상태
  const state = {
    activeTab: 'log', // 'log' | 'calendar' | 'settings'
    historyView: 'calendar', // 'calendar' | 'stats'
    selectedDate: Models.formatDateKey(new Date()),
    selectedExerciseId: 'running',
    editingLogId: null,
    form: {
      minutes: '',
      seconds: '',
      distanceKm: '',
      reps: '',
      sets: '',
      weightKg: '',
      note: '',
    },
    calendarYear: new Date().getFullYear(),
    calendarMonth: new Date().getMonth(),
    calendarSelectedDate: Models.formatDateKey(new Date()),
    statsPeriod: 'month', // 'week' | 'month' | 'days30' | 'all'
    customIconKey: 'custom_flame',
    customCategoryKey: 'strength',
    draftBalanceKeys: [],
    isManagingExercises: false,
    editingExerciseId: null,
    editingPresetId: null,
  };

  /**
   * 초기화
   */
  function init() {
    initTheme();
    renderAppVersion();
    renderCustomCategoryPicker();
    renderCustomIconPicker();
    selectExerciseForDate(state.selectedExerciseId);
    bindStaticEvents();
    Repo.onFileSyncChange(() => {
      renderFileSyncBar();
    });
    Repo.initSavedFileHandle();
    renderAll();
    registerServiceWorker();
  }

  /**
   * 오프라인 지원 및 PWA 설치를 위한 Service Worker 등록
   */
  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    if (!window.location.protocol.startsWith('http')) return;
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  /**
   * 앱 정보 카드에 현재 앱 버전 표시
   */
  function renderAppVersion() {
    const badgeEl = document.getElementById('app-version-badge');
    const textEl = document.getElementById('app-version-text');
    if (badgeEl) badgeEl.textContent = APP_VERSION;
    if (textEl) textEl.textContent = `${APP_VERSION} (${APP_BUILD_DATE})`;
  }

  /**
   * 6종 테마(다크/라이트 + 봄/여름/가을/겨울) 초기화 및 전환
   */
  function initTheme() {
    const saved = localStorage.getItem(THEME_STORAGE_KEY) || 'dark';
    applyTheme(saved);
  }

  function applyTheme(themeId) {
    const target = THEMES.find((t) => t.id === themeId) || THEMES[0];
    document.documentElement.setAttribute('data-theme', target.id);
    localStorage.setItem(THEME_STORAGE_KEY, target.id);

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', target.metaColor);
    }

    const toggleBtn = document.getElementById('theme-toggle-btn');
    if (toggleBtn) {
      toggleBtn.innerHTML = `<span>${target.short}</span><span style="font-size:10px;opacity:0.75">▾</span>`;
    }

    renderThemePickerPopover(target.id);
  }

  function renderThemePickerPopover(activeThemeId) {
    const popover = document.getElementById('theme-picker-popover');
    if (!popover) return;

    popover.innerHTML = `
      <div class="theme-picker-title">
        <span>🎨 테마 선택 (기본 2종 + 사계절 4종)</span>
      </div>
      <div class="theme-picker-grid">
        ${THEMES.map(
          (t) => `
          <button type="button" class="theme-option-btn ${
            t.id === activeThemeId ? 'active' : ''
          }" data-pick-theme="${t.id}">
            <span class="theme-swatch-dot" style="background: ${t.swatch}">${t.icon}</span>
            <span class="theme-opt-texts">
              <span class="theme-opt-name">${t.label}</span>
              <span class="theme-opt-desc">${t.desc}</span>
            </span>
          </button>
        `
        ).join('')}
      </div>
    `;
  }

  /**
   * 커스텀 운동 모달 내부 11종 카테고리 선택기 렌더링 (그래프에 포함된 항목을 우선 노출 및 표시)
   */
  function renderCustomCategoryPicker() {
    const container = document.getElementById('custom-category-picker');
    if (!container) return;
    const activeSet = new Set(Repo.getBalanceCategoryKeys());
    const sortedCats = [...Models.EXERCISE_CATEGORIES].sort((a, b) => {
      const aActive = activeSet.has(a.key) ? 0 : 1;
      const bActive = activeSet.has(b.key) ? 0 : 1;
      return aActive - bActive;
    });

    container.innerHTML = sortedCats
      .map((cat) => {
        const inGraph = activeSet.has(cat.key);
        return `
        <button type="button" class="category-pick-btn ${
          state.customCategoryKey === cat.key ? 'selected' : ''
        } ${inGraph ? 'in-graph' : ''}" data-pick-category="${cat.key}" title="${escapeHtml(
          cat.desc
        )}">
          <span class="cat-pick-icon">${cat.icon}</span>
          <span class="cat-pick-label">${cat.label}</span>
          ${inGraph ? '<span class="cat-in-graph-dot" title="현재 밸런스 그래프 포함"></span>' : ''}
        </button>
      `;
      })
      .join('');
  }

  /**
   * 내 운동 밸런스 그래프 항목 선택 모달 렌더링 (3~8개)
   */
  function renderBalanceConfigModal() {
    const listEl = document.getElementById('balance-config-list');
    const counterEl = document.getElementById('balance-select-counter');
    if (!listEl) return;

    const selectedSet = new Set(state.draftBalanceKeys);
    if (counterEl) {
      counterEl.textContent = `${selectedSet.size} / ${Models.BALANCE_MAX_COUNT} 선택`;
    }

    listEl.innerHTML = Models.EXERCISE_CATEGORIES.map((cat) => {
      const isChecked = selectedSet.has(cat.key);
      return `
        <button type="button" class="balance-opt-row ${
          isChecked ? 'selected' : ''
        }" data-toggle-balance-cat="${cat.key}">
          <div class="balance-opt-left">
            <span class="balance-opt-check">${isChecked ? '✓' : ''}</span>
            <span class="balance-opt-icon">${cat.icon}</span>
            <div class="balance-opt-texts">
              <div class="balance-opt-title">${escapeHtml(cat.label)}</div>
              <div class="balance-opt-desc">${escapeHtml(cat.desc)}</div>
            </div>
          </div>
          <span class="balance-opt-rec">${escapeHtml(cat.recommend)}</span>
        </button>
      `;
    }).join('');
  }

  function openBalanceConfigModal() {
    state.draftBalanceKeys = [...Repo.getBalanceCategoryKeys()];
    renderBalanceConfigModal();
    document.getElementById('balance-config-modal')?.classList.add('open');
  }

  /**
   * 커스텀 운동 모달 내부 벡터 아이콘 선택기 렌더링
   */
  function renderCustomIconPicker() {
    const container = document.getElementById('custom-icon-picker');
    if (!container) return;
    const options = Icons.getCustomSelectableIcons();
    container.innerHTML = options
      .map(
        (opt) => `
        <div class="icon-pick-option ${
          state.customIconKey === opt.key ? 'selected' : ''
        }" data-pick-icon="${opt.key}">
          ${Icons.renderExerciseBadge(opt.key, opt.key, 'sm')}
          <span style="font-size: 10px; font-weight: 700; color: var(--text-secondary)">${opt.label}</span>
        </div>
      `
      )
      .join('');
  }

  /**
   * 종목 모달의 기록 방식(세트/시간)에 맞춰 중량·이동 거리 옵션 표시 동기화
   */
  function syncCustomExerciseExtraOptions() {
    const selectedType =
      document.querySelector('input[name="custom-ex-type"]:checked')?.value ||
      Models.RECORD_TYPES.SETS;
    const isTime = selectedType === Models.RECORD_TYPES.TIME;
    const weightOpt = document.getElementById('custom-ex-weight-opt');
    const distOpt = document.getElementById('custom-ex-distance-opt');
    if (weightOpt) weightOpt.style.display = isTime ? 'none' : 'flex';
    if (distOpt) distOpt.style.display = isTime ? 'flex' : 'none';
  }

  /**
   * 종목별 '자주 쓰는 기록(프리셋)' 섹션 HTML 생성 (신규 기록 모드 전용)
   */
  function renderSavedPresetsHtml(ex) {
    if (!ex) return '';
    const presets = Repo.getPresetsForExercise(ex.id);
    const maxCount = Models.PRESET_MAX_PER_EXERCISE || 20;

    const chipsHtml =
      presets.length === 0
        ? `<div class="saved-presets-empty">자주 쓰는 수치(시간·횟수·무게)를 최대 ${maxCount}개까지 저장해 1탭으로 채울 수 있어요</div>`
        : presets
            .map((p) => {
              const safeId = escapeHtml(p.id);
              const summaryText = Models.formatPresetSummary(p);
              const hasCustomLabel = Boolean(p.label && p.label.trim());
              const displayTitle = hasCustomLabel ? p.label.trim() : summaryText;
              return `
                <div class="saved-preset-chip">
                  <button type="button" class="saved-preset-apply-btn" data-apply-preset-id="${safeId}" title="클릭하여 입력 칸에 채우기">
                    <span class="saved-preset-name">${escapeHtml(displayTitle)}</span>
                    ${
                      hasCustomLabel
                        ? `<span class="saved-preset-sub">${escapeHtml(summaryText)}</span>`
                        : ''
                    }
                  </button>
                  <button type="button" class="saved-preset-icon-btn" data-edit-preset-id="${safeId}" title="프리셋 수정">✎</button>
                  <button type="button" class="saved-preset-icon-btn del" data-delete-preset-id="${safeId}" title="프리셋 삭제">✕</button>
                </div>
              `;
            })
            .join('');

    return `
      <div class="saved-presets-header">
        <span class="saved-presets-title">⭐ 자주 쓰는 기록 <span class="saved-presets-count">${presets.length}/${maxCount}</span></span>
        <button type="button" class="preset-save-current-btn" id="open-save-preset-btn">+ 현재 수치 저장</button>
      </div>
      <div class="saved-presets-chips">
        ${chipsHtml}
      </div>
    `;
  }

  /**
   * 자주 쓰는 기록 섹션만 제자리 갱신 (입력 중인 값 및 스크롤 유지)
   */
  function renderSavedPresetsSection() {
    const sectionEl = document.getElementById('saved-presets-section');
    if (!sectionEl) return;
    const exercises = Repo.getAllExercises();
    const ex = exercises.find((e) => e.id === state.selectedExerciseId) || exercises[0];
    if (!ex) return;
    sectionEl.innerHTML = renderSavedPresetsHtml(ex);
  }

  /**
   * 자주 쓰는 기록(프리셋) 추가/수정 모달 열기
   */
  function openPresetModal(targetPreset = null) {
    const exercises = Repo.getAllExercises();
    const ex = exercises.find((e) => e.id === state.selectedExerciseId) || exercises[0];
    if (!ex) return;

    const modal = document.getElementById('preset-modal');
    const titleEl = document.getElementById('preset-modal-title');
    const exBadgeEl = document.getElementById('preset-modal-ex-badge');
    const labelEl = document.getElementById('preset-label-input');
    const fieldsEl = document.getElementById('preset-modal-fields');
    const saveBtn = document.getElementById('save-preset-btn');

    const isTimeMode = ex.recordType === Models.RECORD_TYPES.TIME;
    if (targetPreset) {
      state.editingPresetId = targetPreset.id;
      if (titleEl) titleEl.textContent = '자주 쓰는 기록 수정';
      if (saveBtn) saveBtn.textContent = '수정 저장';
      if (labelEl) labelEl.value = targetPreset.label || '';
    } else {
      state.editingPresetId = null;
      if (titleEl) titleEl.textContent = '자주 쓰는 기록 저장';
      if (saveBtn) saveBtn.textContent = '저장하기';
      if (labelEl) labelEl.value = '';
    }
    if (exBadgeEl) exBadgeEl.textContent = ex.name;

    if (fieldsEl) {
      if (isTimeMode) {
        const minVal = targetPreset ? targetPreset.minutes ?? '' : state.form.minutes;
        const secVal = targetPreset ? targetPreset.seconds ?? '' : state.form.seconds;
        const distVal = targetPreset ? targetPreset.distanceKm ?? '' : state.form.distanceKm;
        const showDist = ex.hasDistance || (targetPreset && targetPreset.distanceKm > 0);
        fieldsEl.innerHTML = `
          <div class="dual-grid">
            <div class="field-group">
              <label class="field-label" for="preset-minutes-input">분</label>
              <div class="number-input-wrap">
                <input type="number" inputmode="numeric" pattern="[0-9]*" id="preset-minutes-input" class="number-input" min="0" max="600" placeholder="0" value="${escapeHtml(minVal)}" />
                <span class="unit-suffix">분</span>
              </div>
            </div>
            <div class="field-group">
              <label class="field-label" for="preset-seconds-input">초</label>
              <div class="number-input-wrap">
                <input type="number" inputmode="numeric" pattern="[0-9]*" id="preset-seconds-input" class="number-input" min="0" max="59" placeholder="0" value="${escapeHtml(secVal)}" />
                <span class="unit-suffix">초</span>
              </div>
            </div>
          </div>
          ${
            showDist
              ? `
            <div class="field-group" style="margin-top: 10px">
              <label class="field-label" for="preset-distance-input">이동 거리 (선택)</label>
              <div class="number-input-wrap">
                <input type="number" inputmode="decimal" id="preset-distance-input" class="number-input" step="0.1" min="0" placeholder="0.0" value="${escapeHtml(distVal)}" />
                <span class="unit-suffix">KM</span>
              </div>
            </div>
          `
              : ''
          }
        `;
      } else {
        const repsVal = targetPreset ? targetPreset.reps ?? '' : state.form.reps;
        const setsVal = targetPreset ? targetPreset.sets ?? '' : state.form.sets;
        const weightVal = targetPreset ? targetPreset.weightKg ?? '' : state.form.weightKg;
        const showWeight = ex.hasWeight || (targetPreset && targetPreset.weightKg > 0);
        fieldsEl.innerHTML = `
          <div class="dual-grid">
            <div class="field-group">
              <label class="field-label" for="preset-reps-input">1세트당 횟수</label>
              <div class="number-input-wrap">
                <input type="number" inputmode="numeric" pattern="[0-9]*" id="preset-reps-input" class="number-input" min="1" max="500" placeholder="0" value="${escapeHtml(repsVal)}" />
                <span class="unit-suffix">회</span>
              </div>
            </div>
            <div class="field-group">
              <label class="field-label" for="preset-sets-input">세트 수</label>
              <div class="number-input-wrap">
                <input type="number" inputmode="numeric" pattern="[0-9]*" id="preset-sets-input" class="number-input" min="1" max="50" placeholder="0" value="${escapeHtml(setsVal)}" />
                <span class="unit-suffix">SET</span>
              </div>
            </div>
          </div>
          ${
            showWeight
              ? `
            <div class="field-group" style="margin-top: 10px">
              <label class="field-label" for="preset-weight-input">중량 (선택)</label>
              <div class="number-input-wrap">
                <input type="number" inputmode="decimal" id="preset-weight-input" class="number-input" step="0.5" min="0" placeholder="0" value="${escapeHtml(weightVal)}" />
                <span class="unit-suffix">KG</span>
              </div>
            </div>
          `
              : ''
          }
        `;
      }
    }

    modal?.classList.add('open');
  }

  /**
   * 운동 종목 추가 / 수정 모달 열기
   */
  function openExerciseModal(targetEx = null) {
    const modal = document.getElementById('custom-ex-modal');
    const titleEl = document.getElementById('custom-ex-modal-title');
    const saveBtn = document.getElementById('save-custom-ex-btn');
    const nameEl = document.getElementById('custom-ex-name');
    const iconHiddenEl = document.getElementById('custom-ex-icon');
    const catHiddenEl = document.getElementById('custom-ex-category');
    const hasWeightEl = document.getElementById('custom-ex-has-weight');
    const hasDistEl = document.getElementById('custom-ex-has-distance');
    const selectableKeys = Icons.getCustomSelectableIcons().map((o) => o.key);

    if (targetEx) {
      state.editingExerciseId = targetEx.id;
      if (titleEl) titleEl.textContent = '운동 종목 설정 수정';
      if (saveBtn) saveBtn.textContent = '수정 저장';
      if (nameEl) nameEl.value = targetEx.name || '';

      const initialCat = Models.resolveCategoryKey(targetEx);
      state.customCategoryKey = initialCat;
      if (catHiddenEl) catHiddenEl.value = initialCat;

      const initialIcon = selectableKeys.includes(targetEx.icon)
        ? targetEx.icon
        : selectableKeys.includes(targetEx.id)
        ? targetEx.id
        : 'custom_flame';
      state.customIconKey = initialIcon;
      if (iconHiddenEl) iconHiddenEl.value = initialIcon;

      const radio = document.querySelector(
        `input[name="custom-ex-type"][value="${targetEx.recordType}"]`
      );
      if (radio) radio.checked = true;
      if (hasWeightEl) hasWeightEl.checked = Boolean(targetEx.hasWeight);
      if (hasDistEl) hasDistEl.checked = Boolean(targetEx.hasDistance);
    } else {
      state.editingExerciseId = null;
      if (titleEl) titleEl.textContent = '나만의 운동 종목 추가';
      if (saveBtn) saveBtn.textContent = '추가하기';
      if (nameEl) nameEl.value = '';
      state.customCategoryKey = 'strength';
      if (catHiddenEl) catHiddenEl.value = 'strength';
      state.customIconKey = 'custom_flame';
      if (iconHiddenEl) iconHiddenEl.value = 'custom_flame';

      const defaultRadio = document.querySelector('input[name="custom-ex-type"][value="sets"]');
      if (defaultRadio) defaultRadio.checked = true;
      if (hasWeightEl) hasWeightEl.checked = true;
      if (hasDistEl) hasDistEl.checked = false;
    }

    syncCustomExerciseExtraOptions();
    renderCustomCategoryPicker();
    renderCustomIconPicker();
    modal?.classList.add('open');
  }

  /**
   * 기존 운동 기록을 폼에 불러오기 (수정 모드 진입)
   */
  function loadLogIntoForm(log) {
    if (!log) return;
    state.editingLogId = log.id;
    state.selectedDate = log.date;
    state.selectedExerciseId = log.exerciseId;
    state.form.minutes =
      log.minutes !== undefined && log.minutes !== null ? Number(log.minutes) : 30;
    state.form.seconds = Number(log.seconds) || 0;
    state.form.distanceKm = log.distanceKm ?? '';
    state.form.reps = log.reps || 15;
    state.form.sets = log.sets || 3;
    state.form.weightKg = log.weightKg ?? '';
    state.form.note = log.note || '';
  }

  /**
   * 운동 종목 기본값으로 폼 초기화 (신규 등록 모드)
   */
  function applyDefaultFormForExercise(exerciseId, keepEditingId = false) {
    const exercises = Repo.getAllExercises();
    const ex = exercises.find((e) => e.id === exerciseId) || exercises[0];
    if (!ex) return;

    if (!keepEditingId) {
      state.editingLogId = null;
    }
    state.selectedExerciseId = ex.id;
    if (ex.recordType === Models.RECORD_TYPES.TIME) {
      state.form.minutes = '';
      state.form.seconds = '';
      state.form.distanceKm = '';
    } else {
      state.form.reps = '';
      state.form.sets = '';
      state.form.weightKg = '';
    }
    if (!keepEditingId) {
      state.form.note = '';
    }
  }

  /**
   * 특정 날짜에서 운동 종목 선택 시:
   * - 같은 날 여러 번 운동할 수 있도록 항상 신규 등록 모드로 폼 초기화
   *   (기존 기록 수정은 아래 기록 목록에서 해당 항목 또는 '수정' 버튼을 클릭)
   */
  function selectExerciseForDate(exerciseId) {
    const allEx = Repo.getAllExercises();
    const validEx = allEx.find((e) => e.id === exerciseId) || allEx[0];
    const targetId = validEx ? validEx.id : exerciseId;

    applyDefaultFormForExercise(targetId, false);
  }

  /**
   * 토스트 메시지 표시
   */
  let toastTimer = null;
  function showToast(message) {
    const toast = document.getElementById('toast-msg');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
    }, 2200);
  }

  /**
   * 달력 · 통계 탭 내부 서브 뷰 전환 상태 반영
   */
  function renderHistorySubView() {
    const isCalendar = state.historyView !== 'stats';
    document.querySelectorAll('.sub-view-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.historyView === (isCalendar ? 'calendar' : 'stats'));
    });
    const calView = document.getElementById('history-view-calendar');
    const statsView = document.getElementById('history-view-stats');
    if (calView) calView.style.display = isCalendar ? 'flex' : 'none';
    if (statsView) statsView.style.display = isCalendar ? 'none' : 'flex';
  }

  /**
   * 전체 화면 갱신
   */
  function renderAll() {
    renderFileSyncBar();
    renderHeaderStreak();
    renderDateNavigator();
    renderExerciseGrid();
    renderInputForm();
    renderDailyLogs();
    renderHistorySubView();
    renderCalendarTab();
    renderStatsTab();
  }

  /**
   * 상단 로컬 파일 실시간 자동저장 상태 바 + 데이터 & 백업 관리 내 파일 연결 UI 렌더링
   */
  function renderFileSyncBar() {
    const info = Repo.getFileSyncStatus();
    const savedText = info.lastSavedAt ? `최근 저장 ${info.lastSavedAt}` : '실시간 자동저장 활성';

    const bar = document.getElementById('file-sync-bar');
    if (bar) {
      bar.classList.remove('connected', 'needs-perm', 'disconnected');

      if (!info.supported) {
        if (info.status === 'connected') {
          bar.classList.add('connected');
          bar.innerHTML = `
            <div class="sync-status-header" style="justify-content: space-between">
              <div style="display: flex; align-items: center; flex-wrap: wrap; gap: 7px; min-width: 0">
                <span class="sync-status-pill connected">
                  <span class="sync-dot"></span>
                  <span>기기 저장 + 자동 다운로드 중</span>
                </span>
                <span class="sync-file-pill">📄 ${escapeHtml(info.fileName)}</span>
              </div>
              <button type="button" class="sync-action-btn" data-sync-act="goto-backup">백업 관리 ›</button>
            </div>
          `;
        } else {
          bar.classList.add('disconnected');
          bar.innerHTML = `
            <div class="sync-status-header" style="justify-content: space-between">
              <div style="display: flex; align-items: center; flex-wrap: wrap; gap: 7px; min-width: 0">
                <span class="sync-status-pill disconnected">
                  <span class="sync-dot"></span>
                  <span>기기 내 브라우저 저장 중</span>
                </span>
                <span class="sync-saved-time">iCloud·파일 백업은 백업 관리에서 가능</span>
              </div>
              <button type="button" class="sync-action-btn" data-sync-act="goto-backup">백업 관리 ›</button>
            </div>
          `;
        }
      } else if (info.status === 'connected') {
        bar.classList.add('connected');
        bar.innerHTML = `
          <div class="sync-status-header">
            <span class="sync-status-pill connected">
              <span class="sync-dot"></span>
              <span>로컬 파일 사용 중</span>
            </span>
            <span class="sync-file-pill" title="현재 연결된 로컬 파일">📄 ${escapeHtml(info.fileName)}</span>
            <span class="sync-saved-time">${savedText}</span>
          </div>
        `;
      } else if (info.status === 'needs_permission') {
        bar.classList.add('needs-perm');
        bar.innerHTML = `
          <div class="sync-status-header" style="justify-content: space-between">
            <div style="display: flex; align-items: center; flex-wrap: wrap; gap: 7px; min-width: 0">
              <span class="sync-status-pill needs-perm">
                <span class="sync-dot"></span>
                <span>로컬 파일 재연결 필요</span>
              </span>
              <span class="sync-file-pill">📄 ${escapeHtml(info.fileName)}</span>
            </div>
            <button type="button" class="sync-action-btn primary" data-sync-act="reconnect">🔗 1클릭 재연결</button>
          </div>
        `;
      } else {
        bar.classList.add('disconnected');
        bar.innerHTML = `
          <div class="sync-status-header" style="justify-content: space-between">
            <div style="display: flex; align-items: center; flex-wrap: wrap; gap: 7px; min-width: 0">
              <span class="sync-status-pill disconnected">
                <span class="sync-dot"></span>
                <span>브라우저 임시 저장 중</span>
              </span>
              <span class="sync-saved-time">로컬 파일 연결은 백업 관리에서 설정</span>
            </div>
            <button type="button" class="sync-action-btn" data-sync-act="goto-backup">파일 설정 ›</button>
          </div>
        `;
      }
    }

    const backupSyncBox = document.getElementById('backup-sync-controls');
    if (backupSyncBox) {
      if (!info.supported) {
        // 모바일/일반 브라우저: 상단 상태 바와 동일한 문구로 통일
        const isAutoDownload = info.status === 'connected';
        backupSyncBox.innerHTML = `
          <div class="backup-sync-status">
            <span class="sync-status-pill ${isAutoDownload ? 'connected' : 'disconnected'}">
              <span class="sync-dot"></span>
              <span>${isAutoDownload ? '기기 저장 + 자동 다운로드 중' : '기기 내 브라우저 저장 중'}</span>
            </span>
            ${isAutoDownload ? `<span class="sync-file-pill">📄 ${escapeHtml(info.fileName)}</span>` : ''}
            <span class="sync-saved-time">저장 시 '파일에 저장'으로 iCloud·기기에 백업하고, 불러오기로 복원할 수 있어요</span>
          </div>
          <div class="sync-btn-group">
            <button type="button" class="sync-action-btn primary" data-sync-act="save-backup-as">💾 백업 파일 저장 (JSON)</button>
            <label for="import-json-input" class="sync-action-btn">📂 백업 파일 불러오기</label>
            ${
              isAutoDownload
                ? `<button type="button" class="sync-action-btn" data-sync-act="disconnect">🔌 자동 다운로드 해제</button>`
                : ''
            }
          </div>
        `;
      } else if (info.status === 'connected') {
        backupSyncBox.innerHTML = `
          <div class="backup-sync-status">
            <span class="sync-status-pill connected">
              <span class="sync-dot"></span>
              <span>로컬 파일 자동저장 중</span>
            </span>
            <span class="sync-file-pill">📄 ${escapeHtml(info.fileName)}</span>
            <span class="sync-saved-time">${savedText}</span>
          </div>
          <div class="sync-btn-group">
            <button type="button" class="sync-action-btn" data-sync-act="open-existing" title="다른 JSON 백업 파일을 불러오고 해당 파일로 자동저장을 변경합니다">📂 다른 백업 파일 열기(연결 변경)</button>
            <button type="button" class="sync-action-btn" data-sync-act="save-backup-as" title="현재 연결을 유지한 채 별도 이름의 JSON 백업 사본을 저장합니다">💾 사본 백업 저장</button>
            <button type="button" class="sync-action-btn" data-sync-act="disconnect" title="로컬 파일 자동저장 연결 해제">🔌 자동저장 해제</button>
          </div>
        `;
      } else if (info.status === 'needs_permission') {
        backupSyncBox.innerHTML = `
          <div class="backup-sync-status">
            <span class="sync-status-pill needs-perm">
              <span class="sync-dot"></span>
              <span>로컬 파일 재연결 필요</span>
            </span>
            <span class="sync-file-pill">📄 ${escapeHtml(info.fileName)}</span>
          </div>
          <div class="sync-btn-group">
            <button type="button" class="sync-action-btn primary" data-sync-act="reconnect">🔗 1클릭 재연결</button>
            <button type="button" class="sync-action-btn" data-sync-act="open-existing">📂 다른 백업 파일 열기</button>
            <button type="button" class="sync-action-btn" data-sync-act="save-backup-as">💾 사본 백업 저장</button>
            <button type="button" class="sync-action-btn" data-sync-act="disconnect">🔌 자동저장 해제</button>
          </div>
        `;
      } else {
        backupSyncBox.innerHTML = `
          <div class="backup-sync-status">
            <span class="sync-status-pill disconnected">
              <span class="sync-dot"></span>
              <span>로컬 파일 자동저장 미연결</span>
            </span>
            <span class="sync-saved-time">PC의 JSON 파일에 실시간 자동저장하거나 수동 백업할 수 있어요</span>
          </div>
          <div class="sync-btn-group">
            <button type="button" class="sync-action-btn primary" data-sync-act="connect-new">✨ 새 파일 자동저장 연결</button>
            <button type="button" class="sync-action-btn" data-sync-act="open-existing" title="기존 JSON 백업 파일을 불러오고 자동저장을 연결합니다">📂 백업 파일 불러오기(자동연결)</button>
            <button type="button" class="sync-action-btn" data-sync-act="save-backup-as" title="연결 없이 JSON 백업 파일만 저장합니다">💾 백업 파일만 저장</button>
          </div>
        `;
      }
    }
  }

  /**
   * 상단 연속 운동일 배지 렌더링
   */
  function renderHeaderStreak() {
    const allLogs = Repo.getAllLogs();
    const streak = Stats.calculateStreak(allLogs);
    const badge = document.getElementById('streak-badge');
    if (badge) {
      badge.innerHTML = streak > 0 ? `⚡ ${streak}일 연속 달성` : `⚡ READY`;
    }
  }

  /**
   * 상단 날짜 선택 바 렌더링
   */
  function renderDateNavigator() {
    const dateTextEl = document.getElementById('current-date-text');
    const dateInputEl = document.getElementById('date-picker-input');
    const todayBtn = document.getElementById('go-today-btn');

    const todayStr = Models.formatDateKey(new Date());
    const isToday = state.selectedDate === todayStr;

    if (dateTextEl) {
      dateTextEl.textContent =
        Models.formatKoreanDate(state.selectedDate) + (isToday ? ' · 오늘' : '');
    }
    if (dateInputEl) {
      dateInputEl.value = state.selectedDate;
    }
    if (todayBtn) {
      todayBtn.style.display = isToday ? 'none' : 'inline-block';
    }
  }

  /**
   * 운동 종류 선택 그리드 렌더링 ('종목 편집' 모드일 때만 삭제/복원 노출)
   */
  function renderExerciseGrid() {
    const container = document.getElementById('exercise-grid');
    if (!container) return;

    const toggleBtn = document.getElementById('toggle-ex-manage-btn');
    if (toggleBtn) {
      toggleBtn.classList.toggle('active', state.isManagingExercises);
      toggleBtn.textContent = state.isManagingExercises ? '✓ 편집 완료' : '⚙️ 종목 편집';
    }
    container.classList.toggle('managing', state.isManagingExercises);

    const exercises = Repo.getAllExercises();
    const dayLogs = Repo.getLogsByDate(state.selectedDate);
    const recordedCounts = {};
    dayLogs.forEach((l) => {
      recordedCounts[l.exerciseId] = (recordedCounts[l.exerciseId] || 0) + 1;
    });
    const hasDeletedDefaults = Repo.getDeletedDefaultIds().length > 0;

    const html = exercises
      .map((ex, idx) => {
        const isSelected = ex.id === state.selectedExerciseId;
        const recordedCount = recordedCounts[ex.id] || 0;
        const isRecorded = recordedCount > 0;
        const catMeta = Models.getCategoryMeta(Models.resolveCategoryKey(ex));
        const unitLabel = ex.recordType === Models.RECORD_TYPES.TIME ? '분·초' : '세트';
        const typeLabel = `${catMeta.shortLabel} · ${unitLabel}`;
        const recordedBadge =
          !state.isManagingExercises && isRecorded
            ? `<span class="recorded-dot-badge">${recordedCount > 1 ? `DONE ×${recordedCount}` : 'DONE'}</span>`
            : '';
        const safeExId = escapeHtml(ex.id);
        const editBtn = state.isManagingExercises
          ? `<button type="button" class="edit-custom-ex-btn" data-edit-ex="${safeExId}" title="${escapeHtml(ex.name)} 종목 수정">✎</button>`
          : '';
        const deleteBtn = state.isManagingExercises
          ? `<button type="button" class="delete-custom-ex-btn" data-delete-ex="${safeExId}" title="${escapeHtml(ex.name)} 종목 삭제">✕</button>`
          : '';
        const bottomTagOrOrderHtml = state.isManagingExercises
          ? `
            <div class="ex-manage-order-row">
              <button type="button" class="ex-order-btn" data-move-ex="${safeExId}" data-move-dir="-1" title="앞으로 이동" ${
              idx === 0 ? 'disabled' : ''
            }>◀</button>
              <span class="drag-handle ex-drag-handle" title="끌어서 순서 변경">⋮⋮</span>
              <button type="button" class="ex-order-btn" data-move-ex="${safeExId}" data-move-dir="1" title="뒤로 이동" ${
              idx === exercises.length - 1 ? 'disabled' : ''
            }>▶</button>
            </div>
          `
          : `<span class="ex-type-tag">${escapeHtml(typeLabel)}</span>`;
        return `
          <div class="exercise-chip ${isSelected ? 'selected' : ''} ${
          isRecorded ? 'recorded' : ''
        }" draggable="true" data-ex-id="${safeExId}" title="${
          state.isManagingExercises ? '클릭하여 종목 수정 / ◀▶ 또는 끌어서 순서 변경' : '끌어서 순서 변경'
        }">
            ${recordedBadge}
            ${editBtn}
            ${deleteBtn}
            ${Icons.renderExerciseBadge(ex.id, ex.icon, 'md')}
            <span class="ex-name">${escapeHtml(ex.name)}</span>
            ${bottomTagOrOrderHtml}
          </div>
        `;
      })
      .join('');

    const addBtnHtml = `
      <div class="exercise-chip add-exercise-chip" id="open-custom-ex-modal-btn">
        <div class="add-plus-circle">+</div>
        <span class="ex-name">종목 추가</span>
        <span class="ex-type-tag">CUSTOM</span>
      </div>
    `;

    const restoreBtnHtml =
      state.isManagingExercises && hasDeletedDefaults
        ? `
      <div class="exercise-chip add-exercise-chip" id="restore-default-ex-btn" title="삭제한 기본 운동 종목 다시 불러오기">
        <div class="add-plus-circle" style="font-size: 16px">↺</div>
        <span class="ex-name">기본 복원</span>
        <span class="ex-type-tag">RESET</span>
      </div>
    `
        : '';

    container.innerHTML = html + addBtnHtml + restoreBtnHtml;
  }

  /**
   * 선택된 운동 종목에 맞는 입력 폼 렌더링 (시간 중심 vs 횟수x세트 중심)
   */
  function renderInputForm() {
    const container = document.getElementById('dynamic-input-section');
    if (!container) return;

    const exercises = Repo.getAllExercises();
    const ex = exercises.find((e) => e.id === state.selectedExerciseId) || exercises[0];
    if (!ex) return;

    const isTimeMode = ex.recordType === Models.RECORD_TYPES.TIME;
    const isEditing = Boolean(state.editingLogId);

    let fieldsHtml = '';

    if (isTimeMode) {
      const durationPreviewText = Models.formatDuration(state.form.minutes, state.form.seconds);
      fieldsHtml = `
        <div class="dual-grid">
          <div class="field-group">
            <div class="field-label"><span>운동 시간 (분)</span></div>
            <div class="stepper-row">
              <button type="button" class="stepper-btn" data-step-field="minutes" data-step-delta="-1">-</button>
              <div class="number-input-wrap">
                <input type="number" inputmode="numeric" pattern="[0-9]*" id="input-minutes" class="number-input" min="0" max="600" placeholder="0" value="${state.form.minutes}" />
                <span class="unit-suffix">분</span>
              </div>
              <button type="button" class="stepper-btn" data-step-field="minutes" data-step-delta="1">+</button>
            </div>
            <div class="preset-chips">
              ${[1, 5, 15, 30, 60]
                .map(
                  (m) =>
                    `<button type="button" class="preset-btn" data-preset-field="minutes" data-preset-val="${m}">+${m}분</button>`
                )
                .join('')}
            </div>
          </div>

          <div class="field-group">
            <div class="field-label"><span>운동 시간 (초)</span></div>
            <div class="stepper-row">
              <button type="button" class="stepper-btn" data-step-field="seconds" data-step-delta="-10">-10</button>
              <div class="number-input-wrap">
                <input type="number" inputmode="numeric" pattern="[0-9]*" id="input-seconds" class="number-input" min="0" max="59" placeholder="0" value="${state.form.seconds}" />
                <span class="unit-suffix">초</span>
              </div>
              <button type="button" class="stepper-btn" data-step-field="seconds" data-step-delta="10">+10</button>
            </div>
            <div class="preset-chips">
              ${[15, 30, 45, 50]
                .map(
                  (s) =>
                    `<button type="button" class="preset-btn" data-preset-field="seconds" data-preset-val="${s}">+${s}초</button>`
                )
                .join('')}
            </div>
          </div>
        </div>

        <div class="volume-preview volume-preview-with-reset" id="time-duration-preview">
          <span id="time-duration-text">TOTAL TIME · 총 운동 시간 = <strong>${durationPreviewText}</strong></span>
          <button type="button" class="field-reset-btn" data-reset-field="time">초기화</button>
        </div>

        ${
          ex.hasDistance
            ? `
          <div class="field-group">
            <div class="field-label">
              <span>이동 거리 (선택사항)</span>
              <button type="button" class="field-reset-btn" data-reset-field="distanceKm">초기화</button>
            </div>
            <div class="number-input-wrap">
              <input type="number" inputmode="decimal" id="input-distance" class="number-input" step="0.1" min="0" placeholder="0.0" value="${state.form.distanceKm}" />
              <span class="unit-suffix">KM</span>
            </div>
          </div>
        `
            : ''
        }
      `;
    } else {
      const totalReps = (Number(state.form.reps) || 0) * (Number(state.form.sets) || 0);
      fieldsHtml = `
        <div class="dual-grid">
          <div class="field-group">
            <div class="field-label"><span>1세트당 횟수</span></div>
            <div class="stepper-row">
              <button type="button" class="stepper-btn" data-step-field="reps" data-step-delta="-1">-</button>
              <div class="number-input-wrap">
                <input type="number" inputmode="numeric" pattern="[0-9]*" id="input-reps" class="number-input" min="0" max="500" placeholder="0" value="${state.form.reps}" />
                <span class="unit-suffix">회</span>
              </div>
              <button type="button" class="stepper-btn" data-step-field="reps" data-step-delta="1">+</button>
            </div>
            <div class="preset-chips">
              ${[8, 10, 12, 15, 20, 30]
                .map(
                  (r) =>
                    `<button type="button" class="preset-btn" data-preset-field="reps" data-preset-val="${r}">+${r}회</button>`
                )
                .join('')}
            </div>
          </div>

          <div class="field-group">
            <div class="field-label"><span>세트 수</span></div>
            <div class="stepper-row">
              <button type="button" class="stepper-btn" data-step-field="sets" data-step-delta="-1">-</button>
              <div class="number-input-wrap">
                <input type="number" inputmode="numeric" pattern="[0-9]*" id="input-sets" class="number-input" min="0" max="50" placeholder="0" value="${state.form.sets}" />
                <span class="unit-suffix">SET</span>
              </div>
              <button type="button" class="stepper-btn" data-step-field="sets" data-step-delta="1">+</button>
            </div>
            <div class="preset-chips">
              ${[1, 3, 4, 5, 6]
                .map(
                  (s) =>
                    `<button type="button" class="preset-btn" data-preset-field="sets" data-preset-val="${s}">+${s}세트</button>`
                )
                .join('')}
            </div>
          </div>
        </div>

        <div class="volume-preview volume-preview-with-reset" id="sets-volume-preview">
          <span id="sets-volume-text">TOTAL VOLUME · ${Number(state.form.reps) || 0}회 × ${Number(state.form.sets) || 0}세트 = <strong>${totalReps}회</strong></span>
          <button type="button" class="field-reset-btn" data-reset-field="setsAndReps">초기화</button>
        </div>

        ${
          ex.hasWeight
            ? `
          <div class="field-group">
            <div class="field-label">
              <span>중량 추가 (선택사항 · 맨몸이면 비워두세요)</span>
              <button type="button" class="field-reset-btn" data-reset-field="weightKg">초기화</button>
            </div>
            <div class="number-input-wrap">
              <input type="number" inputmode="decimal" id="input-weight" class="number-input" step="0.5" min="0" placeholder="0" value="${state.form.weightKg}" />
              <span class="unit-suffix">KG</span>
            </div>
          </div>
        `
            : ''
        }
      `;
    }

    const lastLog = !isEditing
      ? Repo.getAllLogs().find((l) => l.exerciseId === ex.id)
      : null;
    const lastLogRecallHtml = lastLog
      ? `
        <div class="last-log-recall-row">
          <button type="button" class="last-log-recall-btn" id="apply-last-log-btn" title="이 종목의 가장 최근 기록 수치를 입력 칸에 채웁니다">
            <span>↺ 직전 기록 채우기</span>
            <span class="last-log-recall-meta">${escapeHtml(Models.formatLogSummary(lastLog))}</span>
          </button>
        </div>
      `
      : '';

    const savedPresetsHtml = !isEditing
      ? `<div id="saved-presets-section" class="saved-presets-section">${renderSavedPresetsHtml(ex)}</div>`
      : '';

    container.innerHTML = `
      <div class="selected-exercise-banner ${isEditing ? 'editing-mode' : ''}">
        <div class="selected-ex-title">
          ${Icons.renderExerciseBadge(ex.id, ex.icon, 'sm')}
          <span>${escapeHtml(ex.name)} ${
      isEditing ? '· 기록 수정 모드' : '· 신규 기록'
    }</span>
        </div>
        <span class="record-mode-badge ${isTimeMode ? 'time' : 'sets'}">
          ${isTimeMode ? 'TIME MODE' : 'SETS × REPS'}
        </span>
      </div>

      ${lastLogRecallHtml}

      ${savedPresetsHtml}

      ${fieldsHtml}

      <div class="field-group">
        <div class="field-label">
          <span>운동 메모 (선택)</span>
          <button type="button" class="field-reset-btn" data-reset-field="note">초기화</button>
        </div>
        <input type="text" id="input-note" class="text-input" maxlength="80" placeholder="오늘의 루틴이나 컨디션을 남겨보세요" value="${escapeHtml(state.form.note)}" />
      </div>

      <div class="submit-btn-row">
        ${
          isEditing
            ? `
            <button type="button" class="primary-btn" id="save-workout-btn">
              <span>기록 수정 저장</span>
            </button>
            <button type="button" class="secondary-btn" id="add-as-new-workout-btn" title="기존 기록을 유지하고 별도 세트로 하나 더 추가합니다">
              + 새로 추가
            </button>
            <button type="button" class="secondary-btn" id="cancel-edit-workout-btn">
              취소
            </button>
          `
            : `
            <button type="button" class="primary-btn" id="save-workout-btn">
              <span>+ 오늘 운동 등록하기</span>
            </button>
          `
        }
      </div>
    `;
  }

  /**
   * 선택한 날짜의 운동 기록 목록 렌더링
   */
  function renderDailyLogs() {
    const listEl = document.getElementById('daily-log-list');
    const summaryEl = document.getElementById('daily-summary-strip');
    const countBadge = document.getElementById('daily-count-badge');
    if (!listEl || !summaryEl) return;

    const logs = Repo.getLogsByDate(state.selectedDate);
    if (countBadge) {
      countBadge.textContent = `${logs.length}건`;
    }

    let dayTotalSeconds = 0;
    let daySets = 0;
    let dayReps = 0;
    logs.forEach((l) => {
      if (l.recordType === Models.RECORD_TYPES.TIME) {
        dayTotalSeconds += Math.round((Number(l.minutes) || 0) * 60 + (Number(l.seconds) || 0));
      } else {
        daySets += Number(l.sets) || 0;
        dayReps += (Number(l.reps) || 0) * (Number(l.sets) || 0);
      }
    });

    const dayTimeText =
      dayTotalSeconds > 0
        ? Models.formatDuration(Math.floor(dayTotalSeconds / 60), dayTotalSeconds % 60)
        : '0분';

    summaryEl.innerHTML = `
      <div class="summary-pill">
        <div class="s-label">완료 종목</div>
        <div class="s-val">${logs.length}개</div>
      </div>
      <div class="summary-pill">
        <div class="s-label">유산소 시간</div>
        <div class="s-val">${dayTimeText}</div>
      </div>
      <div class="summary-pill">
        <div class="s-label">근력 볼륨</div>
        <div class="s-val">${daySets}셋 (${dayReps}회)</div>
      </div>
    `;

    if (logs.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <div style="margin-bottom: 10px">${Icons.renderExerciseBadge('custom_bolt', 'custom_bolt', 'md')}</div>
          <div>이 날짜에 등록된 운동 기록이 없습니다.<br/>위에서 운동 종목을 눌러 간편하게 등록해 보세요!</div>
        </div>
      `;
      return;
    }

    listEl.innerHTML = logs
      .map((log) => {
        const isEditing = state.editingLogId === log.id;
        const safeLogId = escapeHtml(log.id);
        return `
          <div class="log-item ${isEditing ? 'editing' : ''}" draggable="true" data-row-edit-id="${safeLogId}">
            <div class="log-left">
              <span class="drag-handle" title="끌어서 순서 변경">⋮⋮</span>
              ${Icons.renderExerciseBadge(log.exerciseId, log.exerciseIcon, 'md')}
              <div class="log-info">
                <div class="log-title-row">
                  <span class="log-ex-name">${escapeHtml(log.exerciseName)}</span>
                  ${
                    isEditing
                      ? `<span style="font-size:10px;font-weight:800;color:var(--accent-orange);background:var(--accent-orange-soft);padding:2px 7px;border-radius:99px;">EDITING</span>`
                      : ''
                  }
                </div>
                <div class="log-metric">${escapeHtml(Models.formatLogSummary(log))}</div>
                ${log.note ? `<div class="log-note">${escapeHtml(log.note)}</div>` : ''}
              </div>
            </div>
            <div class="log-actions">
              <button type="button" class="icon-btn" data-edit-id="${safeLogId}" title="이 기록 수정">수정</button>
              <button type="button" class="icon-btn delete" data-delete-id="${safeLogId}" title="삭제">삭제</button>
            </div>
          </div>
        `;
      })
      .join('');
  }

  /**
   * 캘린더 탭(월간 일별 기록 조회) 렌더링
   */
  function renderCalendarTab() {
    const titleEl = document.getElementById('cal-month-title');
    const gridEl = document.getElementById('calendar-grid');
    const detailTitleEl = document.getElementById('cal-selected-date-title');
    const detailListEl = document.getElementById('cal-selected-log-list');
    if (!titleEl || !gridEl) return;

    const year = state.calendarYear;
    const month = state.calendarMonth;
    titleEl.textContent = `${year}년 ${month + 1}월`;

    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const monthStart = Models.formatDateKey(new Date(year, month, 1));
    const monthEnd = Models.formatDateKey(new Date(year, month, daysInMonth));
    const monthLogs = Repo.getLogsByDateRange(monthStart, monthEnd);

    const logsByDate = {};
    monthLogs.forEach((l) => {
      if (!logsByDate[l.date]) logsByDate[l.date] = [];
      logsByDate[l.date].push(l);
    });

    const todayStr = Models.formatDateKey(new Date());
    let cellsHtml = '';

    for (let i = 0; i < firstDayOfWeek; i++) {
      cellsHtml += `<div class="cal-day empty"></div>`;
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = Models.formatDateKey(new Date(year, month, d));
      const dayLogs = logsByDate[dateStr] || [];
      const isToday = dateStr === todayStr;
      const isSelected = dateStr === state.calendarSelectedDate;
      const hasLogs = dayLogs.length > 0;

      const miniBadges = dayLogs
        .slice(0, 3)
        .map((l) => Icons.renderCalendarMiniDot(l.exerciseId, l.exerciseIcon))
        .join('');

      cellsHtml += `
        <div class="cal-day ${isToday ? 'today' : ''} ${isSelected ? 'selected' : ''} ${
        hasLogs ? 'has-logs' : ''
      }" data-cal-date="${dateStr}">
          <span class="cal-day-num">${d}</span>
          <div class="cal-day-icons">${miniBadges}</div>
          <span class="cal-day-count">${hasLogs ? `${dayLogs.length}건` : ''}</span>
        </div>
      `;
    }

    gridEl.innerHTML = cellsHtml;

    if (detailTitleEl && detailListEl) {
      detailTitleEl.textContent = Models.formatKoreanDate(state.calendarSelectedDate);
      const selectedLogs = Repo.getLogsByDate(state.calendarSelectedDate);

      if (selectedLogs.length === 0) {
        detailListEl.innerHTML = `
          <div class="empty-state">
            <div>이 날에는 등록된 운동 기록이 없습니다.</div>
          </div>
        `;
      } else {
        detailListEl.innerHTML = selectedLogs
          .map((log) => {
            const safeLogId = escapeHtml(log.id);
            return `
          <div class="log-item" draggable="true" data-cal-edit-id="${safeLogId}">
            <div class="log-left">
              <span class="drag-handle" title="끌어서 순서 변경">⋮⋮</span>
              ${Icons.renderExerciseBadge(log.exerciseId, log.exerciseIcon, 'md')}
              <div class="log-info">
                <div class="log-ex-name">${escapeHtml(log.exerciseName)}</div>
                <div class="log-metric">${escapeHtml(Models.formatLogSummary(log))}</div>
                ${log.note ? `<div class="log-note">${escapeHtml(log.note)}</div>` : ''}
              </div>
            </div>
            <div class="log-actions">
              <button type="button" class="icon-btn" data-cal-edit-id="${safeLogId}">수정</button>
              <button type="button" class="icon-btn delete" data-cal-delete-id="${safeLogId}">삭제</button>
            </div>
          </div>
        `;
          })
          .join('');
      }
    }
  }

  /**
   * 사용자 맞춤 운동 카테고리(3~8개) 원형 레이더 성취도 차트 렌더링 (N각형 동심원 그래프)
   */
  function renderCategoryRadar(filteredLogs, allExercises, period) {
    const container = document.getElementById('stats-radar-container');
    const goalBadge = document.getElementById('radar-period-goal-badge');
    if (!container) return;

    const selectedKeys = Repo.getBalanceCategoryKeys();
    const balance = Stats.computeCategoryBalance(filteredLogs, allExercises, period, selectedKeys);
    if (goalBadge) {
      goalBadge.textContent = `${balance.items.length}개 항목 · ${balance.goalLabel}`;
    }

    const cx = 180;
    const cy = 148;
    const maxR = 80;
    const rings = [20, 40, 60, 80, 100];
    const items = balance.items;
    const count = items.length;

    const getPoint = (idx, radius) => {
      const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / count;
      return {
        angle,
        x: cx + Math.cos(angle) * radius,
        y: cy + Math.sin(angle) * radius,
      };
    };

    // 1. 둥근 동심원 가이드 (20% ~ 100%)
    const circlesSvg = rings
      .map((pct) => {
        const r = (pct / 100) * maxR;
        const isOuter = pct === 100;
        return `
          <circle
            cx="${cx}"
            cy="${cy}"
            r="${r.toFixed(1)}"
            fill="${isOuter ? 'var(--primary-soft)' : 'none'}"
            fill-opacity="${isOuter ? '0.18' : '0'}"
            stroke="${isOuter ? 'var(--border-highlight)' : 'var(--border-color)'}"
            stroke-width="${isOuter ? '1.6' : '1'}"
            stroke-dasharray="${isOuter ? 'none' : '3 3'}"
          />
        `;
      })
      .join('');

    // 눈금 숫자
    const ringTicksSvg = [40, 80, 100]
      .map((pct) => {
        const yPos = cy - (pct / 100) * maxR + 3;
        return `<text x="${cx + 4}" y="${yPos.toFixed(1)}" class="radar-ring-tick">${pct}%</text>`;
      })
      .join('');

    // 2. 원 중심에서 N방향으로 뻗는 축선
    const axesSvg = items
      .map((_, i) => {
        const end = getPoint(i, maxR);
        return `<line x1="${cx}" y1="${cy}" x2="${end.x.toFixed(1)}" y2="${end.y.toFixed(
          1
        )}" stroke="var(--border-color)" stroke-width="1.2" />`;
      })
      .join('');

    // 3. 성취도 N각형 폴리곤 & 꼭짓점 도트
    const polyCoords = items.map((item, i) => {
      const r = item.plotPercent > 0 ? Math.max(8, (item.plotPercent / 100) * maxR) : 3;
      return getPoint(i, r);
    });
    const pointsAttr = polyCoords.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

    const dotsSvg = polyCoords
      .map((p, i) => {
        const item = items[i];
        return `
          <circle
            cx="${p.x.toFixed(1)}"
            cy="${p.y.toFixed(1)}"
            r="${item.plotPercent > 0 ? '4.5' : '2.8'}"
            fill="${item.plotPercent > 0 ? item.color : 'var(--text-muted)'}"
            stroke="var(--bg-card-solid)"
            stroke-width="2"
          />
        `;
      })
      .join('');

    // 4. 꼭짓점 바깥쪽 라벨 + 성취도(%) — 임의 각도 N각형에 맞춰 자동 정렬
    const labelsSvg = items
      .map((item, i) => {
        const labelR = maxR + (count >= 7 ? 24 : 22);
        const pos = getPoint(i, labelR);
        const cos = Math.cos(pos.angle);
        const sin = Math.sin(pos.angle);

        let anchor = 'middle';
        let dx = 0;
        let dy = 0;

        if (Math.abs(cos) < 0.22) {
          anchor = 'middle';
        } else if (cos > 0) {
          anchor = 'start';
          dx = 3;
        } else {
          anchor = 'end';
          dx = -3;
        }

        if (sin < -0.65) {
          dy = -10;
        } else if (sin > 0.65) {
          dy = 8;
        } else {
          dy = -1;
        }

        const lx = pos.x + dx;
        const ly = pos.y + dy;
        return `
          <g class="radar-axis-label-group">
            <text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anchor}" class="radar-cat-name">
              ${item.icon} ${escapeHtml(item.shortLabel)}
            </text>
            <text x="${lx.toFixed(1)}" y="${(ly + 14).toFixed(1)}" text-anchor="${anchor}" class="radar-cat-pct" style="fill: ${
          item.percent > 0 ? item.color : 'var(--text-muted)'
        }">
              ${item.percent}%
            </text>
          </g>
        `;
      })
      .join('');

    // 5. 하단 선택된 카테고리 상세 카드
    const legendHtml = items
      .map(
        (item) => `
        <div class="radar-legend-item">
          <div class="radar-legend-top">
            <span class="radar-legend-name">
              <span class="radar-dot" style="background: ${item.color}"></span>
              <span>${item.icon} ${escapeHtml(item.label)}</span>
            </span>
            <span class="radar-legend-pct" style="color: ${
              item.percent > 0 ? item.color : 'var(--text-muted)'
            }">${item.percent}%</span>
          </div>
          <div class="radar-legend-bar-track">
            <div class="radar-legend-bar-fill" style="width: ${item.plotPercent}%; background: ${
          item.color
        }"></div>
          </div>
          <div class="radar-legend-metric">${item.metricText}</div>
        </div>
      `
      )
      .join('');

    container.innerHTML = `
      <div class="radar-svg-wrap">
        <svg viewBox="0 0 360 298" class="radar-svg" role="img" aria-label="내 운동 밸런스 레이더 차트">
          ${circlesSvg}
          ${axesSvg}
          ${ringTicksSvg}
          <polygon
            points="${pointsAttr}"
            fill="var(--primary)"
            fill-opacity="0.22"
            stroke="var(--primary)"
            stroke-width="2.4"
            stroke-linejoin="round"
          />
          <circle cx="${cx}" cy="${cy}" r="3" fill="var(--text-muted)" opacity="0.65" />
          ${dotsSvg}
          ${labelsSvg}
        </svg>
        <div class="radar-center-score-pill">
          <span>종합 밸런스 달성률</span>
          <strong>${balance.averagePercent}%</strong>
        </div>
      </div>
      <div class="radar-legend-grid ${items.length % 2 === 1 ? 'odd-count' : ''}">
        ${legendHtml}
      </div>
    `;
  }

  /**
   * 통계 탭 렌더링
   */
  function renderStatsTab() {
    const allLogs = Repo.getAllLogs();
    const allExercises = Repo.getAllExercises();
    const range = Stats.getDateRangeForPeriod(state.statsPeriod);
    const filteredLogs = Repo.getLogsByDateRange(range.startDate, range.endDate);
    const summary = Stats.computeSummary(filteredLogs, allLogs);

    document.querySelectorAll('.period-tab-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.period === state.statsPeriod);
    });

    const kpiContainer = document.getElementById('stats-kpi-grid');
    if (kpiContainer) {
      const hoursText =
        summary.totalSeconds > 0
          ? Models.formatDuration(summary.totalMinutes, summary.remainSeconds)
          : '0분';

      kpiContainer.innerHTML = `
        <div class="kpi-card">
          <span class="kpi-label">ACTIVE DAYS · 출석일</span>
          <span class="kpi-value">${summary.activeDaysCount}일</span>
          <span class="kpi-sub">총 ${summary.totalLogsCount}건의 운동 완료</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">CARDIO TIME · 총 시간</span>
          <span class="kpi-value">${hoursText}</span>
          <span class="kpi-sub">누적 거리 ${summary.totalDistanceKm}km</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">TOTAL SETS · 총 세트</span>
          <span class="kpi-value">${summary.totalSets}세트</span>
          <span class="kpi-sub">근력/맨몸 루틴 합산</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">TOTAL REPS · 총 횟수</span>
          <span class="kpi-value">${summary.totalReps.toLocaleString()}회</span>
          <span class="kpi-sub">횟수 × 세트 누적 볼륨</span>
        </div>
      `;
    }

    renderCategoryRadar(filteredLogs, allExercises, state.statsPeriod);

    const trendContainer = document.getElementById('stats-trend-chart');
    const trendTitleEl = document.getElementById('stats-trend-title');
    if (trendContainer) {
      const { chartTitle, buckets } = Stats.getPeriodTrend(allLogs, state.statsPeriod);
      if (trendTitleEl) {
        trendTitleEl.textContent = chartTitle;
      }
      trendContainer.innerHTML = buckets
        .map((b) => {
          const timePart =
            b.totalSeconds > 0
              ? b.minutes > 0
                ? `${b.minutes}분`
                : `${b.seconds}초`
              : '';
          const valLabel =
            b.count === 0
              ? '-'
              : timePart && b.sets > 0
              ? `${timePart}/${b.sets}셋`
              : timePart
              ? timePart
              : `${b.sets}세트`;
          return `
            <div class="trend-col">
              <span class="trend-val">${valLabel}</span>
              <div class="trend-bar-wrap">
                <div class="trend-bar ${b.count > 0 ? 'active' : ''}" style="height: ${b.heightPercent}%"></div>
              </div>
              <span class="trend-day ${b.isCurrent ? 'today' : ''}">${b.label}</span>
              <span style="font-size: 10px; color: var(--text-muted); line-height: 1">${b.subLabel || ''}</span>
            </div>
          `;
        })
        .join('');
    }

    const breakdownContainer = document.getElementById('stats-exercise-breakdown');
    if (breakdownContainer) {
      if (summary.exerciseBreakdown.length === 0) {
        breakdownContainer.innerHTML = `
          <div class="empty-state">
            <div>선택한 기간(${range.label})에 기록된 운동이 없습니다.<br/>하단의 [샘플 기록 채우기] 버튼으로 통계를 미리 확인해 보세요!</div>
          </div>
        `;
      } else {
        breakdownContainer.innerHTML = summary.exerciseBreakdown
          .map((item) => {
            let detailText = '';
            if (item.recordType === Models.RECORD_TYPES.TIME) {
              detailText = `누적 시간 ${Models.formatDuration(item.totalMinutes, item.remainSeconds)}`;
              if (item.totalDistanceKm > 0) {
                detailText += ` · 누적 거리 ${Math.round(item.totalDistanceKm * 10) / 10}km`;
              }
            } else {
              detailText = `누적 ${item.totalSets}세트 · 총 ${item.totalReps.toLocaleString()}회`;
              if (item.maxWeightKg > 0) {
                detailText += ` · 최고 중량 ${item.maxWeightKg}kg`;
              }
            }

            return `
              <div class="stat-ex-item">
                <div class="stat-ex-top">
                  <span class="stat-ex-name">
                    ${Icons.renderExerciseBadge(item.exerciseId, item.exerciseIcon, 'sm')}
                    <span>${escapeHtml(item.exerciseName)}</span>
                  </span>
                  <span class="stat-ex-count">${item.count}회 (${item.percentage}%)</span>
                </div>
                <div class="stat-ex-detail">${escapeHtml(detailText)}</div>
                <div class="stat-bar-track">
                  <div class="stat-bar-fill" style="width: ${item.barWidth}%"></div>
                </div>
              </div>
            `;
          })
          .join('');
      }
    }
  }

  /**
   * 폼에서 현재 입력된 값 동기화
   */
  function syncFormFromDOM() {
    const minEl = document.getElementById('input-minutes');
    const secEl = document.getElementById('input-seconds');
    const distEl = document.getElementById('input-distance');
    const repsEl = document.getElementById('input-reps');
    const setsEl = document.getElementById('input-sets');
    const weightEl = document.getElementById('input-weight');
    const noteEl = document.getElementById('input-note');

    if (minEl)
      state.form.minutes = minEl.value === '' ? '' : Math.max(0, Math.floor(Number(minEl.value) || 0));
    if (secEl)
      state.form.seconds = secEl.value === '' ? '' : Math.max(0, Math.floor(Number(secEl.value) || 0));
    if (distEl) state.form.distanceKm = distEl.value;
    if (repsEl)
      state.form.reps = repsEl.value === '' ? '' : Math.max(0, Math.floor(Number(repsEl.value) || 0));
    if (setsEl)
      state.form.sets = setsEl.value === '' ? '' : Math.max(0, Math.floor(Number(setsEl.value) || 0));
    if (weightEl) state.form.weightKg = weightEl.value;
    if (noteEl) state.form.note = noteEl.value;
  }

  /**
   * 운동 종목 선택 시 '신규 기록' 입력 영역이 상단 헤더 바로 아래에 오도록 스크롤 이동
   */
  function scrollToInputSection() {
    const inputEl = document.getElementById('dynamic-input-section');
    if (!inputEl) return;
    const headerEl = document.querySelector('.app-header');
    const headerHeight = headerEl ? headerEl.getBoundingClientRect().height : 0;
    const targetTop =
      window.scrollY + inputEl.getBoundingClientRect().top - headerHeight - 10;
    window.scrollTo({
      top: Math.max(0, targetTop),
      behavior: 'smooth',
    });
  }

  /**
   * 선택된 입력 폼의 값과 요약 텍스트만 제자리에서 갱신 (모바일 스크롤 튐 방지)
   */
  function updateInputFormValuesInPlace() {
    const minEl = document.getElementById('input-minutes');
    const secEl = document.getElementById('input-seconds');
    const distEl = document.getElementById('input-distance');
    const repsEl = document.getElementById('input-reps');
    const setsEl = document.getElementById('input-sets');
    const weightEl = document.getElementById('input-weight');
    const noteEl = document.getElementById('input-note');

    if (minEl) minEl.value = state.form.minutes;
    if (secEl) secEl.value = state.form.seconds;
    if (distEl) distEl.value = state.form.distanceKm;
    if (repsEl) repsEl.value = state.form.reps;
    if (setsEl) setsEl.value = state.form.sets;
    if (weightEl) weightEl.value = state.form.weightKg;
    if (noteEl) noteEl.value = state.form.note;

    const durationTextEl = document.getElementById('time-duration-text');
    if (durationTextEl) {
      const durationText = Models.formatDuration(state.form.minutes, state.form.seconds);
      durationTextEl.innerHTML = `TOTAL TIME · 총 운동 시간 = <strong>${escapeHtml(
        durationText
      )}</strong>`;
    }

    const volumeTextEl = document.getElementById('sets-volume-text');
    if (volumeTextEl) {
      const repsVal = Number(state.form.reps) || 0;
      const setsVal = Number(state.form.sets) || 0;
      const total = repsVal * setsVal;
      volumeTextEl.innerHTML = `TOTAL VOLUME · ${repsVal}회 × ${setsVal}세트 = <strong>${total}회</strong>`;
    }
  }

  /**
   * 운동 기록 저장 (수정 모드일 때는 알림창 후 일별 달력으로 이동)
   */
  function handleSaveWorkout(forceAddNew = false) {
    syncFormFromDOM();
    const exercises = Repo.getAllExercises();
    const ex = exercises.find((e) => e.id === state.selectedExerciseId);
    if (!ex) return;

    if (
      ex.recordType === Models.RECORD_TYPES.TIME &&
      (Number(state.form.minutes) || 0) <= 0 &&
      (Number(state.form.seconds) || 0) <= 0
    ) {
      alert('운동 시간(분 또는 초)을 1초 이상 입력해 주세요.');
      return;
    }

    if (
      ex.recordType !== Models.RECORD_TYPES.TIME &&
      ((Number(state.form.reps) || 0) <= 0 || (Number(state.form.sets) || 0) <= 0)
    ) {
      alert('1세트당 횟수와 세트 수를 1 이상 입력해 주세요.');
      return;
    }

    const payload = {
      date: state.selectedDate,
      exerciseId: ex.id,
      exerciseName: ex.name,
      exerciseIcon: ex.icon,
      recordType: ex.recordType,
      minutes: Number(state.form.minutes) || 0,
      seconds: Number(state.form.seconds) || 0,
      distanceKm: state.form.distanceKm,
      reps: Number(state.form.reps) || 0,
      sets: Number(state.form.sets) || 0,
      weightKg: state.form.weightKg,
      note: state.form.note,
    };

    if (state.editingLogId && !forceAddNew) {
      const updated = Repo.updateLog(state.editingLogId, payload);
      if (updated) {
        loadLogIntoForm(updated);
      }
      alert(`${ex.name} 기록이 수정되었습니다.`);

      const [y, m] = state.selectedDate.split('-').map(Number);
      state.calendarYear = y;
      state.calendarMonth = m - 1;
      state.calendarSelectedDate = state.selectedDate;

      switchTab('calendar');
      renderAll();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      Repo.addLog(payload);
      applyDefaultFormForExercise(ex.id, false);
      renderAll();
      showToast(`${ex.name} 기록이 등록되었습니다!`);
    }
  }

  /**
   * 날짜 변경 헬퍼
   */
  function shiftSelectedDate(deltaDays) {
    const [y, m, d] = state.selectedDate.split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    dateObj.setDate(dateObj.getDate() + deltaDays);
    state.selectedDate = Models.formatDateKey(dateObj);
    selectExerciseForDate(state.selectedExerciseId);
    renderAll();
  }

  /**
   * 탭 전환 헬퍼 ('calendar' | 'stats'는 모두 '달력 · 통계' 탭의 서브 뷰로 매핑)
   */
  function switchTab(targetTab) {
    let navTab = targetTab;
    if (targetTab === 'stats') {
      navTab = 'calendar';
      state.historyView = 'stats';
    } else if (targetTab === 'calendar') {
      navTab = 'calendar';
      state.historyView = 'calendar';
    }
    state.activeTab = navTab;
    document.querySelectorAll('.nav-item').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === navTab);
    });
    document.querySelectorAll('.tab-panel').forEach((panel) => {
      panel.classList.toggle('active', panel.id === `tab-${navTab}`);
    });
    renderHistorySubView();
  }

  /**
   * 드래그 앤 드롭으로 항목 위치 변경 헬퍼 (마우스 드래그 & 모바일 터치 드래그 모두 지원)
   */
  function bindSortableContainer(containerId, itemSelector, idAttr, onReorder) {
    const container = document.getElementById(containerId);
    if (!container) return;

    let draggedEl = null;

    function finalizeOrder(sourceEl, targetEl) {
      if (!sourceEl || !targetEl || sourceEl === targetEl) return;
      const items = Array.from(container.querySelectorAll(itemSelector));
      const fromIdx = items.indexOf(sourceEl);
      const toIdx = items.indexOf(targetEl);
      if (fromIdx === -1 || toIdx === -1) return;

      if (fromIdx < toIdx) {
        targetEl.after(sourceEl);
      } else {
        targetEl.before(sourceEl);
      }

      const updatedIds = Array.from(container.querySelectorAll(itemSelector))
        .map((el) => el.getAttribute(idAttr))
        .filter(Boolean);
      onReorder(updatedIds);
    }

    // 데스크톱 HTML5 Drag & Drop
    container.addEventListener('dragstart', (e) => {
      const item = e.target.closest(itemSelector);
      if (!item) return;
      draggedEl = item;
      item.classList.add('dragging');
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', item.getAttribute(idAttr) || '');
      }
    });

    container.addEventListener('dragover', (e) => {
      if (!draggedEl) return;
      e.preventDefault();
      const overItem = e.target.closest(itemSelector);
      container.querySelectorAll('.drag-over').forEach((el) => el.classList.remove('drag-over'));
      if (overItem && overItem !== draggedEl) {
        overItem.classList.add('drag-over');
      }
    });

    container.addEventListener('drop', (e) => {
      if (!draggedEl) return;
      e.preventDefault();
      const targetItem = e.target.closest(itemSelector);
      container.querySelectorAll('.drag-over').forEach((el) => el.classList.remove('drag-over'));
      if (targetItem && targetItem !== draggedEl) {
        finalizeOrder(draggedEl, targetItem);
      }
    });

    container.addEventListener('dragend', () => {
      if (draggedEl) {
        draggedEl.classList.remove('dragging');
        draggedEl = null;
      }
      container.querySelectorAll('.drag-over').forEach((el) => el.classList.remove('drag-over'));
    });

    // 모바일 터치 드래그 지원 (드래그 핸들 또는 길게 누르기)
    let touchTarget = null;
    container.addEventListener(
      'touchstart',
      (e) => {
        const handle = e.target.closest('.drag-handle');
        if (!handle) return;
        const item = handle.closest(itemSelector);
        if (!item) return;
        touchTarget = item;
        item.classList.add('dragging');
      },
      { passive: true }
    );

    container.addEventListener(
      'touchmove',
      (e) => {
        if (!touchTarget) return;
        const touch = e.touches[0];
        if (!touch) return;
        const elemBelow = document.elementFromPoint(touch.clientX, touch.clientY);
        const overItem = elemBelow ? elemBelow.closest(itemSelector) : null;
        container.querySelectorAll('.drag-over').forEach((el) => el.classList.remove('drag-over'));
        if (overItem && overItem !== touchTarget && container.contains(overItem)) {
          overItem.classList.add('drag-over');
        }
      },
      { passive: true }
    );

    container.addEventListener('touchend', (e) => {
      if (!touchTarget) return;
      const touch = e.changedTouches[0];
      if (touch) {
        const elemBelow = document.elementFromPoint(touch.clientX, touch.clientY);
        const overItem = elemBelow ? elemBelow.closest(itemSelector) : null;
        if (overItem && overItem !== touchTarget && container.contains(overItem)) {
          finalizeOrder(touchTarget, overItem);
        }
      }
      touchTarget.classList.remove('dragging');
      touchTarget = null;
      container.querySelectorAll('.drag-over').forEach((el) => el.classList.remove('drag-over'));
    });
  }

  /**
   * 로컬 파일 자동저장 / 백업 액션 공통 처리
   */
  async function handleFileSyncAction(act) {
    try {
      if (act === 'goto-backup') {
        switchTab('settings');
        renderAll();
        setTimeout(() => {
          document.getElementById('data-backup-card')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 60);
        return;
      }
      if (act === 'connect-new') {
        const fileName = await Repo.connectNewSyncFile();
        showToast(`'${fileName}' 파일에 실시간 자동저장이 연결되었습니다!`);
        renderAll();
      } else if (act === 'open-existing') {
        const res = await Repo.openExistingSyncFile();
        if (res) {
          selectExerciseForDate(state.selectedExerciseId);
          showToast(`'${res.fileName}' 파일(${res.count}건)을 불러오고 자동저장을 연결했습니다!`);
          renderAll();
        }
      } else if (act === 'reconnect') {
        const ok = await Repo.reconnectRememberedFile();
        if (ok) {
          selectExerciseForDate(state.selectedExerciseId);
          showToast('파일 실시간 자동저장이 다시 활성화되었습니다!');
          renderAll();
        }
      } else if (act === 'disconnect') {
        const info = Repo.getFileSyncStatus();
        const fileLabel = info && info.fileName ? `'${info.fileName}' ` : '';
        if (
          !confirm(
            `${fileLabel}로컬 파일 자동저장 연결을 정말 해제하시겠습니까?\n(해제 후에는 브라우저에만 저장되며, 기존 파일은 삭제되지 않습니다.)`
          )
        ) {
          return;
        }
        await Repo.disconnectSyncFile();
        showToast('파일 자동저장 연결이 해제되었습니다.');
        renderFileSyncBar();
      } else if (act === 'save-backup-as' || act === 'manual-export') {
        const savedName = await Repo.saveBackupCopyAs();
        if (savedName) {
          showToast(`'${savedName}' 이름으로 백업 파일이 저장되었습니다!`);
        }
      } else if (act === 'manual-import') {
        document.getElementById('import-json-input')?.click();
      }
    } catch (err) {
      if (err && err.name !== 'AbortError') {
        alert(err.message || '파일 연결 중 오류가 발생했습니다.');
      }
    }
  }

  /**
   * 이벤트 바인딩
   */
  function bindStaticEvents() {
    // 0. 상단 로컬 파일 상태 바 및 데이터 & 백업 관리 내 파일 연결 이벤트
    const onSyncContainerClick = (e) => {
      const btn = e.target.closest('[data-sync-act]');
      if (!btn) return;
      handleFileSyncAction(btn.dataset.syncAct);
    };
    document.getElementById('file-sync-bar')?.addEventListener('click', onSyncContainerClick);
    document.getElementById('backup-sync-controls')?.addEventListener('click', onSyncContainerClick);

    // 1. 운동 종목 카드 드래그 앤 드롭 순서 변경
    bindSortableContainer('exercise-grid', '.exercise-chip[data-ex-id]', 'data-ex-id', (orderedIds) => {
      Repo.saveExerciseOrder(orderedIds);
      renderExerciseGrid();
      showToast('운동 종목 순서가 변경되었습니다.');
    });

    // 2. 오늘의 완료 운동 목록 드래그 앤 드롭 순서 변경
    bindSortableContainer('daily-log-list', '.log-item[data-row-edit-id]', 'data-row-edit-id', (orderedIds) => {
      Repo.reorderLogsForDate(state.selectedDate, orderedIds);
      renderDailyLogs();
      renderCalendarTab();
      showToast('운동 기록 순서가 변경되었습니다.');
    });

    // 3. 일별 달력 상세 운동 목록 드래그 앤 드롭 순서 변경
    bindSortableContainer('cal-selected-log-list', '.log-item[data-cal-edit-id]', 'data-cal-edit-id', (orderedIds) => {
      Repo.reorderLogsForDate(state.calendarSelectedDate, orderedIds);
      renderCalendarTab();
      renderDailyLogs();
      showToast('운동 기록 순서가 변경되었습니다.');
    });
    // 6종 테마 선택 팝오버 열기/닫기 및 테마 적용
    const themeToggleBtn = document.getElementById('theme-toggle-btn');
    const themePopover = document.getElementById('theme-picker-popover');

    themeToggleBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      themePopover?.classList.toggle('open');
    });

    themePopover?.addEventListener('click', (e) => {
      e.stopPropagation();
      const optBtn = e.target.closest('[data-pick-theme]');
      if (!optBtn) return;
      const chosenId = optBtn.dataset.pickTheme;
      const chosenObj = THEMES.find((t) => t.id === chosenId);
      applyTheme(chosenId);
      themePopover.classList.remove('open');
      if (chosenObj) {
        showToast(`${chosenObj.icon} '${chosenObj.label}' 테마가 적용되었습니다!`);
      }
    });

    document.addEventListener('click', () => {
      themePopover?.classList.remove('open');
    });

    // 하단 탭 전환 ('운동 기록' 선택 시 가장 상단으로 이동, '달력 · 통계'는 직전 서브 뷰 유지)
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetTab = btn.dataset.tab;
        if (targetTab === 'calendar') {
          state.activeTab = 'calendar';
          document.querySelectorAll('.nav-item').forEach((b) => {
            b.classList.toggle('active', b.dataset.tab === 'calendar');
          });
          document.querySelectorAll('.tab-panel').forEach((panel) => {
            panel.classList.toggle('active', panel.id === 'tab-calendar');
          });
        } else {
          switchTab(targetTab);
        }
        renderAll();
        if (targetTab === 'log') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
    });

    // '달력 · 통계' 탭 내 서브 뷰 전환 (안 A)
    document.querySelectorAll('.sub-view-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.historyView = btn.dataset.historyView === 'stats' ? 'stats' : 'calendar';
        renderHistorySubView();
        if (state.historyView === 'stats') {
          renderStatsTab();
        } else {
          renderCalendarTab();
        }
      });
    });

    // 날짜 이동 버튼
    document.getElementById('prev-day-btn')?.addEventListener('click', () => shiftSelectedDate(-1));
    document.getElementById('next-day-btn')?.addEventListener('click', () => shiftSelectedDate(1));
    document.getElementById('go-today-btn')?.addEventListener('click', () => {
      state.selectedDate = Models.formatDateKey(new Date());
      selectExerciseForDate(state.selectedExerciseId);
      renderAll();
    });
    document.getElementById('date-picker-input')?.addEventListener('change', (e) => {
      if (e.target.value) {
        state.selectedDate = e.target.value;
        selectExerciseForDate(state.selectedExerciseId);
        renderAll();
      }
    });

    // 종목 편집 모드 토글 버튼 ('⚙️ 종목 편집' <-> '✓ 편집 완료')
    document.getElementById('toggle-ex-manage-btn')?.addEventListener('click', () => {
      state.isManagingExercises = !state.isManagingExercises;
      renderExerciseGrid();
      if (state.isManagingExercises) {
        showToast('종목 편집 모드: 카드를 눌러 설정을 수정하거나 ✕로 삭제할 수 있습니다.');
      }
    });

    // 운동 종목 선택 & 종목 수정/삭제/순서이동(기본/커스텀 모두 지원) 및 복원 이벤트 위임
    document.getElementById('exercise-grid')?.addEventListener('click', (e) => {
      const moveBtn = e.target.closest('[data-move-ex]');
      if (moveBtn) {
        e.stopPropagation();
        const exId = moveBtn.dataset.moveEx;
        const dir = Number(moveBtn.dataset.moveDir) || 0;
        const ids = Repo.getAllExercises().map((item) => item.id);
        const idx = ids.indexOf(exId);
        const targetIdx = idx + dir;
        if (idx !== -1 && targetIdx >= 0 && targetIdx < ids.length) {
          const temp = ids[idx];
          ids[idx] = ids[targetIdx];
          ids[targetIdx] = temp;
          Repo.saveExerciseOrder(ids);
          renderExerciseGrid();
        }
        return;
      }

      const editBtn = e.target.closest('[data-edit-ex]');
      if (editBtn) {
        e.stopPropagation();
        const exId = editBtn.dataset.editEx;
        const targetEx = Repo.getAllExercises().find((item) => item.id === exId);
        if (targetEx) {
          openExerciseModal(targetEx);
        }
        return;
      }

      const deleteBtn = e.target.closest('[data-delete-ex]');
      if (deleteBtn) {
        e.stopPropagation();
        const allEx = Repo.getAllExercises();
        if (allEx.length <= 1) {
          alert('최소 1개의 운동 종목은 남겨두어야 합니다.\n새 종목을 먼저 추가한 뒤 삭제해 주세요.');
          return;
        }
        const exId = deleteBtn.dataset.deleteEx;
        const targetEx = allEx.find((item) => item.id === exId);
        const exName = targetEx ? targetEx.name : '선택한 운동';
        if (!confirm(`'${exName}' 종목을 목록에서 삭제하시겠습니까?`)) {
          return;
        }

        Repo.deleteExercise(exId);
        const remaining = Repo.getAllExercises();
        if (state.selectedExerciseId === exId && remaining.length > 0) {
          selectExerciseForDate(remaining[0].id);
        }
        showToast(`'${exName}' 종목이 삭제되었습니다.`);
        renderAll();
        return;
      }

      const restoreBtn = e.target.closest('#restore-default-ex-btn');
      if (restoreBtn) {
        Repo.restoreDefaultExercises();
        showToast('삭제/수정했던 기본 운동 종목이 모두 초기 상태로 복원되었습니다.');
        renderAll();
        return;
      }

      const openModalBtn = e.target.closest('#open-custom-ex-modal-btn');
      if (openModalBtn) {
        openExerciseModal(null);
        return;
      }

      const chip = e.target.closest('[data-ex-id]');
      if (chip) {
        if (state.isManagingExercises) {
          const targetEx = Repo.getAllExercises().find((item) => item.id === chip.dataset.exId);
          if (targetEx) {
            openExerciseModal(targetEx);
          }
          return;
        }
        syncFormFromDOM();
        selectExerciseForDate(chip.dataset.exId);
        renderExerciseGrid();
        renderInputForm();
        renderDailyLogs();
        requestAnimationFrame(() => {
          scrollToInputSection();
        });
      }
    });

    // 동적 입력 폼 내부 이벤트 위임
    const inputSection = document.getElementById('dynamic-input-section');
    inputSection?.addEventListener('click', (e) => {
      const stepBtn = e.target.closest('[data-step-field]');
      if (stepBtn) {
        syncFormFromDOM();
        const field = stepBtn.dataset.stepField;
        const delta = Number(stepBtn.dataset.stepDelta) || 0;
        if (field === 'minutes') {
          state.form.minutes = Math.max(0, (Number(state.form.minutes) || 0) + delta);
        } else if (field === 'seconds') {
          let totalSec =
            Math.max(0, Number(state.form.minutes) || 0) * 60 +
            Math.max(0, Number(state.form.seconds) || 0) +
            delta;
          totalSec = Math.max(0, totalSec);
          state.form.minutes = Math.floor(totalSec / 60);
          state.form.seconds = totalSec % 60;
        } else {
          state.form[field] = Math.max(0, (Number(state.form[field]) || 0) + delta);
        }
        updateInputFormValuesInPlace();
        return;
      }

      const resetBtn = e.target.closest('[data-reset-field]');
      if (resetBtn) {
        syncFormFromDOM();
        const field = resetBtn.dataset.resetField;
        if (field === 'time') {
          state.form.minutes = '';
          state.form.seconds = '';
        } else if (field === 'setsAndReps') {
          state.form.reps = '';
          state.form.sets = '';
        } else {
          state.form[field] = '';
        }
        updateInputFormValuesInPlace();
        return;
      }

      const presetBtn = e.target.closest('[data-preset-field]');
      if (presetBtn) {
        syncFormFromDOM();
        const field = presetBtn.dataset.presetField;
        const val = Number(presetBtn.dataset.presetVal) || 0;
        if (field === 'seconds') {
          let totalSec =
            Math.max(0, Number(state.form.minutes) || 0) * 60 +
            Math.max(0, Number(state.form.seconds) || 0) +
            val;
          totalSec = Math.max(0, totalSec);
          state.form.minutes = Math.floor(totalSec / 60);
          state.form.seconds = totalSec % 60;
        } else {
          state.form[field] = Math.max(0, (Number(state.form[field]) || 0) + val);
        }
        updateInputFormValuesInPlace();
        return;
      }

      if (e.target.closest('#open-save-preset-btn')) {
        syncFormFromDOM();
        openPresetModal(null);
        return;
      }

      const applyPresetBtn = e.target.closest('[data-apply-preset-id]');
      if (applyPresetBtn) {
        const presetId = applyPresetBtn.dataset.applyPresetId;
        const preset = Repo.getPresetsForExercise(state.selectedExerciseId).find(
          (p) => p.id === presetId
        );
        if (preset) {
          if (preset.recordType === Models.RECORD_TYPES.TIME) {
            state.form.minutes =
              preset.minutes !== undefined && preset.minutes !== null ? Number(preset.minutes) : 0;
            state.form.seconds = Number(preset.seconds) || 0;
            state.form.distanceKm = preset.distanceKm ?? '';
          } else {
            state.form.reps = preset.reps || '';
            state.form.sets = preset.sets || '';
            state.form.weightKg = preset.weightKg ?? '';
          }
          updateInputFormValuesInPlace();
          const titleLabel = preset.label ? `'${preset.label}'` : '자주 쓰는 기록';
          showToast(`${titleLabel} 수치를 채웠습니다!`);
        }
        return;
      }

      const editPresetBtn = e.target.closest('[data-edit-preset-id]');
      if (editPresetBtn) {
        const presetId = editPresetBtn.dataset.editPresetId;
        const preset = Repo.getPresetsForExercise(state.selectedExerciseId).find(
          (p) => p.id === presetId
        );
        if (preset) {
          openPresetModal(preset);
        }
        return;
      }

      const delPresetBtn = e.target.closest('[data-delete-preset-id]');
      if (delPresetBtn) {
        const presetId = delPresetBtn.dataset.deletePresetId;
        const preset = Repo.getPresetsForExercise(state.selectedExerciseId).find(
          (p) => p.id === presetId
        );
        if (!preset) return;
        const name = preset.label || Models.formatPresetSummary(preset);
        if (!confirm(`'${name}' 프리셋을 삭제하시겠습니까?`)) {
          return;
        }
        Repo.deleteExercisePreset(presetId);
        renderSavedPresetsSection();
        showToast('자주 쓰는 기록이 삭제되었습니다.');
        return;
      }

      if (e.target.closest('#apply-last-log-btn')) {
        const lastLog = Repo.getAllLogs().find((l) => l.exerciseId === state.selectedExerciseId);
        if (lastLog) {
          if (lastLog.recordType === Models.RECORD_TYPES.TIME) {
            state.form.minutes =
              lastLog.minutes !== undefined && lastLog.minutes !== null ? Number(lastLog.minutes) : 0;
            state.form.seconds = Number(lastLog.seconds) || 0;
            state.form.distanceKm = lastLog.distanceKm ?? '';
          } else {
            state.form.reps = lastLog.reps || '';
            state.form.sets = lastLog.sets || '';
            state.form.weightKg = lastLog.weightKg ?? '';
          }
          updateInputFormValuesInPlace();
          showToast('직전 기록 수치를 채웠습니다!');
        }
        return;
      }

      if (e.target.closest('#cancel-edit-workout-btn')) {
        applyDefaultFormForExercise(state.selectedExerciseId, false);
        renderAll();
        showToast('수정을 취소했습니다.');
        return;
      }

      if (e.target.closest('#save-workout-btn')) {
        handleSaveWorkout(false);
        return;
      }

      if (e.target.closest('#add-as-new-workout-btn')) {
        handleSaveWorkout(true);
        return;
      }
    });

    inputSection?.addEventListener('input', (e) => {
      if (e.target.id === 'input-reps' || e.target.id === 'input-sets') {
        syncFormFromDOM();
        const volumeTextEl = document.getElementById('sets-volume-text');
        if (volumeTextEl) {
          const repsVal = Number(state.form.reps) || 0;
          const setsVal = Number(state.form.sets) || 0;
          const total = repsVal * setsVal;
          volumeTextEl.innerHTML = `TOTAL VOLUME · ${repsVal}회 × ${setsVal}세트 = <strong>${total}회</strong>`;
        }
      } else if (e.target.id === 'input-minutes' || e.target.id === 'input-seconds') {
        syncFormFromDOM();
        const durationTextEl = document.getElementById('time-duration-text');
        if (durationTextEl) {
          const durationText = Models.formatDuration(state.form.minutes, state.form.seconds);
          durationTextEl.innerHTML = `TOTAL TIME · 총 운동 시간 = <strong>${durationText}</strong>`;
        }
      }
    });

    // 일별 기록 목록에서 수정 / 삭제 또는 행 클릭
    document.getElementById('daily-log-list')?.addEventListener('click', (e) => {
      const delBtn = e.target.closest('[data-delete-id]');
      if (delBtn) {
        e.stopPropagation();
        const logId = delBtn.dataset.deleteId;
        const targetLog = Repo.getAllLogs().find((l) => l.id === logId);
        const label = targetLog ? `'${targetLog.exerciseName}' 운동 기록을` : '이 운동 기록을';
        if (!confirm(`${label} 정말 삭제하시겠습니까?`)) {
          return;
        }
        Repo.deleteLog(logId);
        if (state.editingLogId === logId) {
          selectExerciseForDate(state.selectedExerciseId);
        }
        showToast('기록이 삭제되었습니다.');
        renderAll();
        return;
      }

      const editTrigger = e.target.closest('[data-edit-id]') || e.target.closest('[data-row-edit-id]');
      if (editTrigger) {
        const logId = editTrigger.dataset.editId || editTrigger.dataset.rowEditId;
        const target = Repo.getAllLogs().find((l) => l.id === logId);
        if (!target) return;

        loadLogIntoForm(target);
        renderAll();
        showToast(`${target.exerciseName} 기록을 수정합니다.`);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });

    // 캘린더 월 이동 및 날짜 클릭
    document.getElementById('cal-prev-month')?.addEventListener('click', () => {
      state.calendarMonth -= 1;
      if (state.calendarMonth < 0) {
        state.calendarMonth = 11;
        state.calendarYear -= 1;
      }
      renderCalendarTab();
    });

    document.getElementById('cal-next-month')?.addEventListener('click', () => {
      state.calendarMonth += 1;
      if (state.calendarMonth > 11) {
        state.calendarMonth = 0;
        state.calendarYear += 1;
      }
      renderCalendarTab();
    });

    document.getElementById('calendar-grid')?.addEventListener('click', (e) => {
      const cell = e.target.closest('[data-cal-date]');
      if (cell) {
        state.calendarSelectedDate = cell.dataset.calDate;
        renderCalendarTab();
      }
    });

    // 캘린더 하단 상세 리스트에서 수정 / 삭제 클릭
    document.getElementById('cal-selected-log-list')?.addEventListener('click', (e) => {
      const delBtn = e.target.closest('[data-cal-delete-id]');
      if (delBtn) {
        e.stopPropagation();
        const logId = delBtn.dataset.calDeleteId;
        const targetLog = Repo.getAllLogs().find((l) => l.id === logId);
        const label = targetLog ? `'${targetLog.exerciseName}' 운동 기록을` : '이 운동 기록을';
        if (!confirm(`${label} 정말 삭제하시겠습니까?`)) {
          return;
        }
        Repo.deleteLog(logId);
        if (state.editingLogId === logId) {
          state.editingLogId = null;
        }
        showToast('기록이 삭제되었습니다.');
        renderAll();
        return;
      }

      const editEl = e.target.closest('[data-cal-edit-id]');
      if (editEl) {
        const logId = editEl.dataset.calEditId;
        const target = Repo.getAllLogs().find((l) => l.id === logId);
        if (!target) return;

        loadLogIntoForm(target);
        switchTab('log');
        renderAll();
        showToast(`${target.exerciseName} 기록을 수정합니다.`);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });

    document.getElementById('cal-jump-to-log-btn')?.addEventListener('click', () => {
      state.selectedDate = state.calendarSelectedDate;
      const dayLogs = Repo.getLogsByDate(state.selectedDate);
      if (dayLogs.length > 0) {
        loadLogIntoForm(dayLogs[0]);
      } else {
        selectExerciseForDate(state.selectedExerciseId);
      }
      switchTab('log');
      renderAll();
    });

    // 통계 기간 필터 버튼
    document.querySelectorAll('.period-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.statsPeriod = btn.dataset.period;
        renderStatsTab();
      });
    });

    // 샘플 데이터 채우기 / 초기화 / 백업 / 복원
    document.getElementById('seed-sample-btn')?.addEventListener('click', () => {
      Repo.seedSampleData();
      selectExerciseForDate(state.selectedExerciseId);
      showToast('최근 2주 샘플 운동 기록이 추가되었습니다!');
      renderAll();
    });

    document.getElementById('clear-data-btn')?.addEventListener('click', () => {
      if (confirm('모든 운동 기록을 초기화하시겠습니까?')) {
        Repo.clearAllData();
        applyDefaultFormForExercise(state.selectedExerciseId, false);
        showToast('모든 기록이 초기화되었습니다.');
        renderAll();
      }
    });

    document.getElementById('import-json-input')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      if (file.size > 10 * 1024 * 1024) {
        alert('백업 파일 크기가 10MB를 초과하여 불러올 수 없습니다.');
        return;
      }
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const parsed = JSON.parse(ev.target.result);
          const count = Repo.importBackupData(parsed);
          selectExerciseForDate(state.selectedExerciseId);
          showToast(`${count}건의 운동 기록을 복원했습니다!`);
          renderAll();
        } catch (err) {
          alert('백업 파일을 읽는 중 오류가 발생했습니다.');
        }
      };
      reader.readAsText(file);
    });

    // 밸런스 그래프 항목 구성 모달 (3~8개 선택)
    document.getElementById('open-balance-config-btn')?.addEventListener('click', () => {
      openBalanceConfigModal();
    });

    document.getElementById('settings-open-balance-config-btn')?.addEventListener('click', () => {
      openBalanceConfigModal();
    });

    document.getElementById('close-balance-config-modal')?.addEventListener('click', () => {
      document.getElementById('balance-config-modal')?.classList.remove('open');
    });

    document.getElementById('balance-config-list')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-toggle-balance-cat]');
      if (!btn) return;
      const key = btn.dataset.toggleBalanceCat;
      const idx = state.draftBalanceKeys.indexOf(key);
      if (idx !== -1) {
        if (state.draftBalanceKeys.length <= Models.BALANCE_MIN_COUNT) {
          showToast(`최소 ${Models.BALANCE_MIN_COUNT}개 이상 선택해야 합니다.`);
          return;
        }
        state.draftBalanceKeys.splice(idx, 1);
      } else {
        if (state.draftBalanceKeys.length >= Models.BALANCE_MAX_COUNT) {
          showToast(`최대 ${Models.BALANCE_MAX_COUNT}개까지만 선택할 수 있습니다.`);
          return;
        }
        state.draftBalanceKeys.push(key);
      }
      renderBalanceConfigModal();
    });

    document.getElementById('reset-balance-config-btn')?.addEventListener('click', () => {
      state.draftBalanceKeys = [...Models.DEFAULT_BALANCE_CATEGORIES];
      renderBalanceConfigModal();
      showToast('기본 5개 항목으로 되돌렸습니다.');
    });

    document.getElementById('save-balance-config-btn')?.addEventListener('click', () => {
      if (state.draftBalanceKeys.length < Models.BALANCE_MIN_COUNT) {
        alert(`최소 ${Models.BALANCE_MIN_COUNT}개 이상 선택해 주세요.`);
        return;
      }
      Repo.saveBalanceCategoryKeys(state.draftBalanceKeys);
      document.getElementById('balance-config-modal')?.classList.remove('open');
      renderCustomCategoryPicker();
      renderStatsTab();
      showToast(`${state.draftBalanceKeys.length}개 항목으로 밸런스 그래프를 구성했습니다!`);
    });

    // 커스텀 운동 종목 추가 모달
    document.getElementById('custom-category-picker')?.addEventListener('click', (e) => {
      const pick = e.target.closest('[data-pick-category]');
      if (!pick) return;
      state.customCategoryKey = pick.dataset.pickCategory;
      const hiddenCatEl = document.getElementById('custom-ex-category');
      if (hiddenCatEl) hiddenCatEl.value = state.customCategoryKey;
      renderCustomCategoryPicker();
    });

    document.getElementById('custom-icon-picker')?.addEventListener('click', (e) => {
      const pick = e.target.closest('[data-pick-icon]');
      if (!pick) return;
      state.customIconKey = pick.dataset.pickIcon;
      const hiddenEl = document.getElementById('custom-ex-icon');
      if (hiddenEl) hiddenEl.value = state.customIconKey;
      renderCustomIconPicker();
    });

    document.querySelectorAll('input[name="custom-ex-type"]').forEach((radio) => {
      radio.addEventListener('change', () => {
        syncCustomExerciseExtraOptions();
      });
    });

    document.getElementById('close-custom-ex-modal')?.addEventListener('click', () => {
      state.editingExerciseId = null;
      document.getElementById('custom-ex-modal')?.classList.remove('open');
    });

    // 모달 배경 클릭 및 ESC 키로 닫기 지원
    document.getElementById('custom-ex-modal')?.addEventListener('click', (e) => {
      if (e.target.id === 'custom-ex-modal') {
        state.editingExerciseId = null;
        e.currentTarget.classList.remove('open');
      }
    });

    document.getElementById('balance-config-modal')?.addEventListener('click', (e) => {
      if (e.target.id === 'balance-config-modal') {
        e.currentTarget.classList.remove('open');
      }
    });

    // 자주 쓰는 기록(프리셋) 모달
    document.getElementById('close-preset-modal')?.addEventListener('click', () => {
      state.editingPresetId = null;
      document.getElementById('preset-modal')?.classList.remove('open');
    });

    document.getElementById('preset-modal')?.addEventListener('click', (e) => {
      if (e.target.id === 'preset-modal') {
        state.editingPresetId = null;
        e.currentTarget.classList.remove('open');
      }
    });

    document.getElementById('save-preset-btn')?.addEventListener('click', () => {
      const exercises = Repo.getAllExercises();
      const ex = exercises.find((e) => e.id === state.selectedExerciseId) || exercises[0];
      if (!ex) return;

      const label = (document.getElementById('preset-label-input')?.value || '').trim();
      const isTimeMode = ex.recordType === Models.RECORD_TYPES.TIME;

      let payload;
      if (isTimeMode) {
        const minVal = Math.max(
          0,
          Math.floor(Number(document.getElementById('preset-minutes-input')?.value) || 0)
        );
        const secVal = Math.max(
          0,
          Math.floor(Number(document.getElementById('preset-seconds-input')?.value) || 0)
        );
        if (minVal <= 0 && secVal <= 0) {
          alert('운동 시간(분 또는 초)을 1초 이상 입력해 주세요.');
          return;
        }
        const distVal = document.getElementById('preset-distance-input')?.value;
        payload = {
          exerciseId: ex.id,
          label,
          recordType: Models.RECORD_TYPES.TIME,
          minutes: minVal,
          seconds: secVal,
          distanceKm: distVal ? Number(distVal) : null,
        };
      } else {
        const repsVal = Math.max(
          0,
          Math.floor(Number(document.getElementById('preset-reps-input')?.value) || 0)
        );
        const setsVal = Math.max(
          0,
          Math.floor(Number(document.getElementById('preset-sets-input')?.value) || 0)
        );
        if (repsVal <= 0 || setsVal <= 0) {
          alert('1세트당 횟수와 세트 수를 1 이상 입력해 주세요.');
          return;
        }
        const weightVal = document.getElementById('preset-weight-input')?.value;
        payload = {
          exerciseId: ex.id,
          label,
          recordType: Models.RECORD_TYPES.SETS,
          reps: repsVal,
          sets: setsVal,
          weightKg: weightVal ? Number(weightVal) : null,
        };
      }

      try {
        if (state.editingPresetId) {
          Repo.updateExercisePreset(state.editingPresetId, payload);
          state.editingPresetId = null;
          showToast('자주 쓰는 기록이 수정되었습니다!');
        } else {
          Repo.addExercisePreset(payload);
          showToast('자주 쓰는 기록이 저장되었습니다!');
        }
        document.getElementById('preset-modal')?.classList.remove('open');
        renderSavedPresetsSection();
      } catch (err) {
        alert(err && err.message ? err.message : '프리셋 저장 중 오류가 발생했습니다.');
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        state.editingExerciseId = null;
        state.editingPresetId = null;
        document.querySelectorAll('.modal-backdrop.open').forEach((m) => m.classList.remove('open'));
        document.getElementById('theme-picker-popover')?.classList.remove('open');
      }
    });

    document.getElementById('save-custom-ex-btn')?.addEventListener('click', () => {
      const nameEl = document.getElementById('custom-ex-name');
      const iconEl = document.getElementById('custom-ex-icon');
      const catEl = document.getElementById('custom-ex-category');
      const typeEl = document.querySelector('input[name="custom-ex-type"]:checked');
      const hasWeightEl = document.getElementById('custom-ex-has-weight');
      const hasDistEl = document.getElementById('custom-ex-has-distance');

      const name = (nameEl?.value || '').trim();
      if (!name) {
        alert('운동 이름을 입력해 주세요.');
        return;
      }

      const recordType = typeEl?.value || Models.RECORD_TYPES.SETS;
      const payload = {
        name,
        icon: iconEl?.value || 'custom_flame',
        categoryKey: catEl?.value || state.customCategoryKey || 'strength',
        recordType,
        hasWeight: recordType === Models.RECORD_TYPES.SETS ? Boolean(hasWeightEl?.checked) : false,
        hasDistance: recordType === Models.RECORD_TYPES.TIME ? Boolean(hasDistEl?.checked) : false,
      };

      if (state.editingExerciseId) {
        const updatedEx = Repo.updateExercise(state.editingExerciseId, payload);
        state.editingExerciseId = null;
        if (nameEl) nameEl.value = '';
        document.getElementById('custom-ex-modal')?.classList.remove('open');
        if (updatedEx) {
          selectExerciseForDate(updatedEx.id);
        }
        showToast(`'${name}' 종목 설정이 수정되었습니다!`);
        renderAll();
      } else {
        const newEx = Repo.addCustomExercise(payload);
        if (nameEl) nameEl.value = '';
        document.getElementById('custom-ex-modal')?.classList.remove('open');
        selectExerciseForDate(newEx.id);
        showToast(`'${newEx.name}' 종목이 추가되었습니다!`);
        renderAll();
      }
    });
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  document.addEventListener('DOMContentLoaded', init);
})();
