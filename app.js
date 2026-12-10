/**
 * A Game of Chromes - Main Application Logic & Game Loop
 * Integrates procedural audio, Iron Browser simulation, shortcut interception,
 * Keyboard Lock API (Fullscreen Armor), welcome modal, daily streak tracking,
 * fantasy rank progression, per-shortcut mastery, achievements, and performance stats.
 *
 * Loaded as a classic script (not type=module) so file:// double-click works.
 * Depends on shortcuts.js + browser-sim.js globals attached to window.
 */

(function () {
  'use strict';

  const {
    detectOS,
    RANKS,
    getRankForXP,
    SHORTCUTS,
    REALMS,
    getShortcutsForRealm,
    matchesShortcut
  } = window.GoCShortcuts || {};
  const BrowserSimulator = window.BrowserSimulator;

  if (!detectOS || !BrowserSimulator || !SHORTCUTS) {
    console.error('A Game of Chromes: missing GoCShortcuts / BrowserSimulator. Load shortcuts.js and browser-sim.js before app.js.');
    return;
  }

// ==========================================
// ACHIEVEMENT DEFINITIONS
// ==========================================
const ACHIEVEMENTS = [
  { id: 'first_blood', name: 'First Blood', icon: '🩸', desc: 'Complete your first quest', condition: (s) => s.totalCorrect >= 1 },
  { id: 'iron_fingers', name: 'Iron Fingers', icon: '🤌', desc: '5-streak without a miss', condition: (s) => s.bestStreak >= 5 },
  { id: 'untouchable', name: 'Untouchable', icon: '💎', desc: '15-streak without a miss', condition: (s) => s.bestStreak >= 15 },
  { id: 'speed_demon', name: 'Speed Demon', icon: '⚡', desc: '5 strikes in under 8 seconds', condition: (s) => s.speedDemonTriggered },
  { id: 'tab_sorcerer', name: 'Tab Sorcerer', icon: '🧙', desc: 'Master all Iron Tabs shortcuts', condition: (s) => s.realmMastery.iron_tabs },
  { id: 'navigator_rogue', name: 'Navigator Rogue', icon: '🗺️', desc: "Master all Navigator's Guild shortcuts", condition: (s) => s.realmMastery.navigator_guild },
  { id: 'arcane_librarian', name: 'Arcane Librarian', icon: '📚', desc: 'Master all Arcane Library shortcuts', condition: (s) => s.realmMastery.arcane_library },
  { id: 'shadow_walker', name: 'Shadow Walker', icon: '🌑', desc: 'Master all Shadow Realm shortcuts', condition: (s) => s.realmMastery.shadow_realm },
  { id: 'lens_crafter', name: 'Lens Crafter', icon: '🔮', desc: "Master all Sorcerer's Lens shortcuts", condition: (s) => s.realmMastery.sorcerers_lens },
  { id: 'devtools_master', name: 'DevTools Forgemaster', icon: '⚒️', desc: 'Master all DevTools Forge shortcuts', condition: (s) => s.realmMastery.devtools_forge },
  { id: 'completionist', name: 'Completionist', icon: '👑', desc: 'Master all 30 shortcuts', condition: (s) => s.totalMastered >= 30 },
  { id: 'combat_veteran', name: 'Combat Veteran', icon: '⚔️', desc: 'Score 500+ in 60s Combat', condition: (s) => s.combatBest >= 500 },
  { id: 'marathon', name: 'Marathon Runner', icon: '🔥', desc: '7-day daily streak', condition: (s) => s.dailyStreak >= 7 },
  { id: 'perfectionist', name: 'Perfectionist', icon: '🎯', desc: '100% accuracy in a Campaign run (10+ quests)', condition: (s) => s.perfectRun },
  { id: 'gigachad', name: 'GigaChad Emperor', icon: '🏆', desc: 'Reach Supreme GigaChad Emperor rank', condition: (s) => s.currentRankNum >= 12 }
];

// Mastery level thresholds
const MASTERY_LEVELS = [
  { name: 'Untrained', minSuccesses: 0 },
  { name: 'Apprentice', minSuccesses: 3 },
  { name: 'Journeyman', minSuccesses: 8 },
  { name: 'Master', minSuccesses: 15 },
  { name: 'Legendary', minSuccesses: 25 }
];

function getMasteryLevel(successes) {
  for (let i = MASTERY_LEVELS.length - 1; i >= 0; i--) {
    if (successes >= MASTERY_LEVELS[i].minSuccesses) return i;
  }
  return 0;
}

function safeParseJSON(raw, fallback) {
  try {
    if (raw == null || raw === '') return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function safeInt(raw, fallback = 0) {
  const n = parseInt(raw ?? String(fallback), 10);
  return Number.isFinite(n) ? n : fallback;
}

const memoryStorage = new Map();

function storageGet(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return memoryStorage.has(key) ? memoryStorage.get(key) : null;
  }
}

function storageSet(key, value) {
  const str = String(value);
  memoryStorage.set(key, str);
  try {
    window.localStorage.setItem(key, str);
  } catch {
    // Ignore SecurityError / QuotaExceededError in restricted contexts
  }
}

function localDateString(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// Keys Chrome/OS normally steals — must be listed for Keyboard Lock (code values)
const KEYBOARD_LOCK_CODES = [
  // Letter/digit accelerators (Ctrl+W family, etc.)
  'KeyW', 'KeyT', 'KeyN', 'KeyH', 'KeyL', 'KeyD', 'KeyR', 'KeyS', 'KeyP',
  'KeyJ', 'KeyU', 'KeyB', 'KeyF', 'KeyE', 'KeyM', 'KeyC', 'KeyY', 'KeyI',
  'Digit0', 'Digit1',
  'Tab', 'ArrowLeft', 'ArrowRight', 'BracketLeft', 'BracketRight', 'Equal', 'Minus', 'Delete', 'Backspace',
  // Function keys Chrome owns in windowed mode (F11 fullscreen, F12 DevTools, F5 reload)
  'F5', 'F11', 'F12'
];

const RESTRICTED_SHORTCUT_KEYS = new Set([
  'w', 't', 'l', 'd', 'h', 'j', 'f', 'r', 'n', 's', 'p', 'u', 'b', 'e', 'm', 'c', 'i', 'y',
  'tab', 'arrowright', 'arrowleft', '+', '-', '_', '=', '0', '1', 'delete', 'backspace', '[', ']'
]);

const RESTRICTED_SHORTCUT_CODES = new Set([
  'KeyW', 'KeyT', 'KeyL', 'KeyD', 'KeyH', 'KeyJ', 'KeyF', 'KeyR', 'KeyN', 'KeyS', 'KeyP',
  'KeyU', 'KeyB', 'KeyE', 'KeyM', 'KeyC', 'KeyI', 'KeyY',
  'Tab', 'ArrowRight', 'ArrowLeft', 'Equal', 'Minus', 'Digit0', 'Digit1',
  'Delete', 'Backspace', 'BracketLeft', 'BracketRight'
]);

// Quests whose primary key Chrome intercepts without Keyboard Lock
const KEYBOARD_LOCK_QUEST_IDS = new Set([
  'close_tab', // Ctrl/Cmd+W closes the real browser tab without lock
  'fullscreen_toggle',
  'open_devtools',
  'open_downloads',
  'open_console',
  'inspect_element'
]);

function isConfirmKey(event) {
  const key = event.key || '';
  const code = event.code || '';
  return key === 'Enter' || key === ' ' || code === 'Enter' || code === 'NumpadEnter' || code === 'Space';
}

function isCancelKey(event) {
  const key = event.key || '';
  const code = event.code || '';
  return key === 'Escape' || code === 'Escape';
}

class GameOfChromesApp {
  constructor() {
    this.currentOS = detectOS();
    this.xp = safeInt(storageGet('goc_xp'), 0);
    this.currentRank = getRankForXP(this.xp);
    this.currentQuestIndex = 0;
    this.combo = 0;
    this.streak = this.initStreak();
    this.gameMode = 'campaign'; // 'campaign' | 'combat'
    this.combatTimer = null;
    this.combatTimeLeft = 60;
    this.combatScore = 0;
    this.isFullscreenArmor = false;
    this.keyboardLockActive = false;
    this.keyboardLockSupported = typeof navigator !== 'undefined'
      && !!navigator.keyboard
      && typeof navigator.keyboard.lock === 'function';
    this.isTransitioning = false; // Guard against rapid-mash exploit
    this._transitionTimer = null;
    this._armorToggleInFlight = false; // Prevent Enter keydown+button click double-toggle
    this._keyboardLockPromise = null; // Single-flight navigator.keyboard.lock()
    this._welcomeConfirmed = false; // Single-flight guard for welcome start
    this._beforeUnloadHandler = null;
    this.pendingAchievementToasts = [];

    // Performance Stats
    this.sessionCorrect = 0;
    this.sessionIncorrect = 0;
    this.lifetimeCorrect = safeInt(storageGet('goc_total_correct'), 0);
    this.lifetimeIncorrect = safeInt(storageGet('goc_total_incorrect'), 0);
    this.sessionCampaignCorrect = 0; // For perfect run tracking
    this.sessionCampaignTotal = 0;
    this.questStartTime = Date.now();
    this.reactionTimes = [];
    this.speedDemonTimestamps = []; // Track last 5 timestamps for speed demon
    this.bestStreak = safeInt(storageGet('goc_best_streak'), 0);
    this.combatHighScores = safeParseJSON(storageGet('goc_combat_scores'), []);
    if (!Array.isArray(this.combatHighScores)) this.combatHighScores = [];

    // Per-shortcut mastery data
    this.masteryData = safeParseJSON(storageGet('goc_mastery'), {});
    if (!this.masteryData || typeof this.masteryData !== 'object') this.masteryData = {};
    // Initialize missing shortcuts
    SHORTCUTS.forEach(s => {
      if (!this.masteryData[s.id]) {
        this.masteryData[s.id] = { successes: 0, attempts: 0, totalReactionMs: 0 };
      }
    });

    // Unlocked achievements
    const savedAchievements = safeParseJSON(storageGet('goc_achievements'), []);
    this.unlockedAchievements = new Set(Array.isArray(savedAchievements) ? savedAchievements : []);

    // DOM Elements
    this.dom = {
      osToggleBtn: document.getElementById('osToggleBtn'),
      audioToggleBtn: document.getElementById('audioToggleBtn'),
      armorToggleBtn: document.getElementById('armorToggleBtn'),
      popupWindowBtn: document.getElementById('popupWindowBtn'),
      xpFraction: document.getElementById('xpFraction'),
      xpFill: document.getElementById('xpFill'),
      currentRankName: document.getElementById('currentRankName'),
      streakValue: document.getElementById('streakValue'),
      streakBox: document.getElementById('streakBox'),
      questTitle: document.getElementById('questTitle'),
      questLore: document.getElementById('questLore'),
      questBadge: document.getElementById('questBadge'),
      questCounter: document.getElementById('questCounter'),
      keycapsDisplay: document.getElementById('keycapsDisplay'),
      questFeedback: document.getElementById('questFeedback'),
      grimoireList: document.getElementById('grimoireList'),
      simContainer: document.getElementById('browserSimContainer'),
      modeBtnCampaign: document.getElementById('modeBtnCampaign'),
      modeBtnCombat: document.getElementById('modeBtnCombat'),
      modalBackdrop: document.getElementById('modalBackdrop'),
      modalTitle: document.getElementById('modalTitle'),
      modalDesc: document.getElementById('modalDesc'),
      modalCrest: document.getElementById('modalCrest'),
      modalCloseBtn: document.getElementById('modalCloseBtn'),
      welcomeModal: document.getElementById('welcomeModal'),
      welcomeFullscreenBtn: document.getElementById('welcomeFullscreenBtn'),
      welcomeWindowedBtn: document.getElementById('welcomeWindowedBtn'), // BUG FIX: was missing
      skipQuestBtn: document.getElementById('skipQuestBtn'),
      strikeBtn: document.getElementById('strikeBtn'),
      combatHud: document.getElementById('combatHud'),
      combatTimerDisplay: document.getElementById('combatTimerDisplay'), // BUG FIX: was missing
      targetKeysLabel: document.getElementById('targetKeysLabel'),
      questCommandDeck: document.getElementById('questCommandDeck'),
      openGrimoireBtn: document.getElementById('openGrimoireBtn'),
      grimoireModal: document.getElementById('grimoireModal'),
      closeGrimoireBtn: document.getElementById('closeGrimoireBtn'),
      // New UI elements
      comboIndicator: document.getElementById('comboIndicator'),
      comboValue: document.getElementById('comboValue'),
      statsBtn: document.getElementById('statsBtn'),
      statsModal: document.getElementById('statsModal'),
      closeStatsBtn: document.getElementById('closeStatsBtn'),
      closeStatsBtn2: document.getElementById('closeStatsBtn2'),
      achievementToastContainer: document.getElementById('achievementToastContainer'),
      // Stats display elements
      statTotalXP: document.getElementById('statTotalXP'),
      statAccuracy: document.getElementById('statAccuracy'),
      statAvgReaction: document.getElementById('statAvgReaction'),
      statBestStreak: document.getElementById('statBestStreak'),
      statMastered: document.getElementById('statMastered'),
      statCombatBest: document.getElementById('statCombatBest'),
      realmProgressList: document.getElementById('realmProgressList'),
      trophyGrid: document.getElementById('trophyGrid'),
      highscoresList: document.getElementById('highscoresList')
    };

    // Prevent accidental tab closure
    this.installBrowserArmor();

    // Initialize Simulator
    this.simulator = new BrowserSimulator(this.dom.simContainer);

    // Initialize Canvas Embers
    this.initEmberCanvas();

    // Bind UI & Keyboard Events
    this.bindEvents();

    // Render Initial State
    this.updateOSUI();
    this.renderQuest();
    this.renderGrimoire();
    this.updateStatsUI();
    this.updateComboUI();
    // Campaign is the default mode — reflect that in the mode buttons
    this.dom.modeBtnCampaign?.classList.add('btn-primary');
    this.dom.modeBtnCombat?.classList.remove('btn-primary');

    // Welcome modal starts open in HTML — keep toast layer paused until dismissed
    if (this.dom.welcomeModal?.classList.contains('show')) {
      document.body.classList.add('goc-modal-open');
    }

    // After reload, Chrome often leaves focus in the omnibox — page never sees Enter.
    this.armWelcomeFocus();
    requestAnimationFrame(() => this.armWelcomeFocus());
    window.addEventListener('load', () => this.armWelcomeFocus(), { once: true });
    if (window.__gocStart?.startFocusPulse) window.__gocStart.startFocusPulse();

    // Classic-script fallback may have confirmed before app finished booting
    if (window.__gocStart?.confirmed && window.__gocStart.pendingFullscreen != null) {
      const wantFs = !!window.__gocStart.pendingFullscreen;
      window.__gocStart.pendingFullscreen = null;
      this._welcomeConfirmed = true;
      if (this.dom.welcomeModal?.classList.contains('show')) {
        this.closeGameModal(this.dom.welcomeModal);
      }
      if (wantFs) this.enterFullscreenArmorFromGesture();
    }
  }

  /** Move keyboard focus into the page so Enter is not swallowed by the browser chrome. */
  armWelcomeFocus() {
    if (this._welcomeConfirmed) return;
    if (window.__gocStart?.armFocus) {
      window.__gocStart.armFocus();
      return;
    }
    if (!this.dom.welcomeModal?.classList.contains('show')) return;
    const btn = this.dom.welcomeFullscreenBtn;
    if (!btn) return;
    try { window.focus(); } catch (_) { /* ignore */ }
    try {
      btn.focus({ preventScroll: true });
    } catch (_) {
      try { btn.focus(); } catch (__) { /* ignore */ }
    }
  }

  /**
   * Single confirm path for welcome modal — used by Enter keydown and both start buttons.
   * Guarantees a visible result: modal dismisses and game is playable.
   */
  confirmStartModal({ fullscreen = true } = {}) {
    if (this._welcomeConfirmed) return;
    // Prefer run.bat / localhost — block start while the file:// instruction banner is visible
    if (window.__GOC_IS_FILE__ && document.documentElement.classList.contains('goc-file-protocol')) {
      return;
    }
    const modal = this.dom.welcomeModal || document.getElementById('welcomeModal');
    if (!modal || !modal.classList.contains('show')) return;

    this._welcomeConfirmed = true;
    if (window.__gocStart) {
      window.__gocStart.confirmed = true;
      window.__gocStart.pendingFullscreen = null;
      if (window.__gocStart._focusTimer) {
        clearInterval(window.__gocStart._focusTimer);
        window.__gocStart._focusTimer = null;
      }
    }

    this.closeGameModal(modal);
    this.blurActiveControl();

    const hint = document.getElementById('welcomeFocusHint');
    if (hint) hint.hidden = true;

    if (fullscreen) {
      this.enterFullscreenArmorFromGesture();
    } else {
      // Windowed start — Quest 1 (Ctrl+W) is unsafe without lock; guide immediately
      const quest = this.getCurrentQuest();
      if (quest && KEYBOARD_LOCK_QUEST_IDS.has(quest.id) && !this.keyboardLockActive) {
        this.promptFullscreenArmor(
          '🛡️ Windowed mode: Enter Fullscreen Armor before Ctrl+W, or train with Strike Blade / keycaps.'
        );
      }
    }
    try { window.soundEngine?.playClick?.(); } catch (_) { /* ignore */ }
  }

  // --- Browser Armor & Tab Close Prevention ---
  installBrowserArmor() {
    // Only arm beforeunload while Keyboard Lock is active. A permanent handler
    // turns failed Ctrl+W capture (windowed / lock denied) into Chrome's
    // scary "Leave site?" dialog — prefer guiding the user to Fullscreen Armor.
    this._beforeUnloadHandler = (e) => {
      if (!this.keyboardLockActive) return;
      e.preventDefault();
      e.returnValue = 'A Game of Chromes battle is currently in progress!';
      return e.returnValue;
    };
    window.addEventListener('beforeunload', this._beforeUnloadHandler);
  }

  supportsKeyboardLock() {
    return this.keyboardLockSupported;
  }

  async engageKeyboardLock() {
    if (!this.supportsKeyboardLock()) {
      this.keyboardLockActive = false;
      return { ok: false, reason: 'unsupported' };
    }
    if (!document.fullscreenElement) {
      this.keyboardLockActive = false;
      return { ok: false, reason: 'not-fullscreen' };
    }
    // Single-flight: toggleFullscreenArmor + fullscreenchange both call lock()
    if (this._keyboardLockPromise) {
      return this._keyboardLockPromise;
    }

    this._keyboardLockPromise = (async () => {
      try {
        await navigator.keyboard.lock(KEYBOARD_LOCK_CODES);
        this.keyboardLockActive = true;
        return { ok: true };
      } catch (err) {
        // AbortError = superseded by a later lock() — ignore noise; winner owns state
        if (err && err.name === 'AbortError') {
          return { ok: this.keyboardLockActive, reason: 'superseded' };
        }
        console.warn('Keyboard Lock failed:', err);
        this.keyboardLockActive = false;
        return { ok: false, reason: 'denied', error: err };
      } finally {
        this._keyboardLockPromise = null;
      }
    })();

    return this._keyboardLockPromise;
  }

  releaseKeyboardLock() {
    this._keyboardLockPromise = null;
    try {
      if (navigator.keyboard && typeof navigator.keyboard.unlock === 'function') {
        navigator.keyboard.unlock();
      }
    } catch (err) {
      console.warn('Keyboard unlock failed:', err);
    }
    this.keyboardLockActive = false;
  }

  updateArmorButtonUI(active) {
    if (!this.dom.armorToggleBtn) return;
    if (active) {
      this.dom.armorToggleBtn.innerHTML = this.keyboardLockActive
        ? '🛡️ Armor Locked'
        : '🛡️ Fullscreen Active';
      this.dom.armorToggleBtn.classList.add('armor-active');
      this.dom.armorToggleBtn.title = this.keyboardLockActive
        ? 'Keyboard Lock active — F11, F12, Ctrl+W and other reserved keys go to the game. Click to exit.'
        : 'Fullscreen active, but Keyboard Lock is unavailable — F11/F12 may still be stolen by Chrome. Click to exit.';
    } else {
      this.dom.armorToggleBtn.innerHTML = '🛡️ Fullscreen Mode';
      this.dom.armorToggleBtn.classList.remove('armor-active');
      this.dom.armorToggleBtn.title = 'Enter Fullscreen Armor to capture F11, F12, Ctrl+W and other reserved Chrome keys';
    }
  }

  getReservedKeyHint(quest) {
    if (!quest || !KEYBOARD_LOCK_QUEST_IDS.has(quest.id)) return null;
    if (this.keyboardLockActive) {
      if (quest.id === 'close_tab') {
        return 'Keyboard Lock armed — press Ctrl+W now (slays the simulated tab only).';
      }
      if (quest.id === 'fullscreen_toggle') {
        return 'Keyboard Lock armed — press F11 now (sim fullscreen only; game armor stays on).';
      }
      if (quest.id === 'open_downloads') {
        return 'Keyboard Lock armed — press Ctrl+J (or Cmd+Shift+J) to open Downloads.';
      }
      if (quest.id === 'open_console') {
        return 'Keyboard Lock armed — press Ctrl+Shift+J (Mac: Cmd+Option+J) for Console.';
      }
      if (quest.id === 'inspect_element') {
        return 'Keyboard Lock armed — press Ctrl+Shift+C (Mac: Cmd+Option+C) to Inspect.';
      }
      return 'Keyboard Lock armed — press F12 now (or Ctrl+Shift+I).';
    }
    if (quest.id === 'close_tab') {
      return 'Enter Fullscreen Armor BEFORE Ctrl+W — without lock, Chrome may close this real tab. Or use Strike Blade / keycaps.';
    }
    if (quest.id === 'fullscreen_toggle') {
      return 'Enter Fullscreen Mode to capture F11 (Chrome steals F11 for browser fullscreen otherwise).';
    }
    if (quest.id === 'open_downloads') {
      return 'Enter Fullscreen Mode to capture Ctrl+J (Chrome steals it for chrome://downloads otherwise). Or click Strike Blade / keycaps.';
    }
    if (quest.id === 'open_console') {
      return 'Enter Fullscreen Mode to capture Ctrl+Shift+J (Chrome steals it for Console otherwise). Or click Strike Blade.';
    }
    if (quest.id === 'inspect_element') {
      return 'Enter Fullscreen Mode to capture Ctrl+Shift+C (Chrome steals it for Inspect otherwise). Or click Strike Blade.';
    }
    return 'Enter Fullscreen Mode to capture F12 (Chrome steals F12 for DevTools otherwise). Or use Ctrl+Shift+I.';
  }

  applyQuestFeedbackHint(quest) {
    const reservedHint = this.getReservedKeyHint(quest);
    if (reservedHint && !this.keyboardLockActive) {
      this.dom.questFeedback.textContent = `🛡️ ${reservedHint}`;
      this.dom.questFeedback.className = 'quest-feedback';
    } else {
      this.dom.questFeedback.textContent = quest.hint;
      this.dom.questFeedback.className = 'quest-feedback';
    }
  }

  blurActiveControl() {
    const el = document.activeElement;
    if (el && el !== document.body && typeof el.blur === 'function') {
      el.blur();
    }
  }

  isAnyGameModalOpen() {
    return [
      this.dom.statsModal,
      this.dom.grimoireModal,
      this.dom.modalBackdrop,
      this.dom.welcomeModal
    ].some((m) => m?.classList.contains('show'));
  }

  dismissTransientOverlays() {
    this.dom.achievementToastContainer?.replaceChildren();
    document.querySelectorAll('.xp-toast').forEach((el) => el.remove());
    this.simulator?.clearCinematicOverlays?.();
  }

  openGameModal(modalEl) {
    if (!modalEl) return;
    [
      this.dom.statsModal,
      this.dom.grimoireModal,
      this.dom.modalBackdrop,
      this.dom.welcomeModal
    ].forEach((m) => {
      if (m && m !== modalEl) m.classList.remove('show');
    });
    this.dismissTransientOverlays();
    document.body.classList.add('goc-modal-open');
    modalEl.classList.add('show');
  }

  closeGameModal(modalEl) {
    if (!modalEl) return;
    modalEl.classList.remove('show');
    if (!this.isAnyGameModalOpen()) {
      document.body.classList.remove('goc-modal-open');
      this.flushPendingAchievementToasts();
    }
  }

  promptFullscreenArmor(message) {
    const text = message || '🛡️ Enter Fullscreen Armor before Ctrl+W — Chrome may close this real tab without Keyboard Lock.';
    if (this.dom.questFeedback) {
      this.dom.questFeedback.textContent = text;
      this.dom.questFeedback.className = 'quest-feedback error';
    }
  }

  async enterFullscreenArmorFromGesture() {
    // Used by welcome Enter / Fullscreen button — never toggle OFF if already fullscreen
    if (document.fullscreenElement) {
      if (!this.keyboardLockActive) {
        await this.engageKeyboardLock();
        this.updateArmorButtonUI(true);
      }
      return;
    }
    await this.toggleFullscreenArmor();
  }

  async toggleFullscreenArmor() {
    if (this._armorToggleInFlight) return;
    this._armorToggleInFlight = true;
    try {
      if (!document.fullscreenElement) {
        // Must be JS-initiated fullscreen — user F11 fullscreen cannot use Keyboard Lock
        await document.documentElement.requestFullscreen();
        this.isFullscreenArmor = true;
        const lockResult = await this.engageKeyboardLock();
        this.updateArmorButtonUI(true);

        if (lockResult.ok) {
          this.dom.questFeedback.textContent = '🛡️ Fullscreen Armor locked! F11, F12, Ctrl+W and other reserved keys are captured by the game.';
          this.dom.questFeedback.className = 'quest-feedback success';
        } else if (lockResult.reason === 'unsupported') {
          this.dom.questFeedback.textContent = '🛡️ Fullscreen on, but this browser has no Keyboard Lock — F11/F12 may still open Chrome UI. Use Chrome on https/localhost.';
          this.dom.questFeedback.className = 'quest-feedback error';
        } else {
          this.dom.questFeedback.textContent = '🛡️ Fullscreen on, but Keyboard Lock was denied — allow keyboard lock / retry the Fullscreen button to capture F11/F12.';
          this.dom.questFeedback.className = 'quest-feedback error';
        }
        // Refresh hint if current quest needs lock
        const quest = this.getCurrentQuest();
        if (KEYBOARD_LOCK_QUEST_IDS.has(quest?.id) && lockResult.ok) {
          this.applyQuestFeedbackHint(quest);
        }
      } else {
        this.releaseKeyboardLock();
        await document.exitFullscreen();
        this.isFullscreenArmor = false;
        this.updateArmorButtonUI(false);
        const quest = this.getCurrentQuest();
        if (quest) this.applyQuestFeedbackHint(quest);
      }
    } catch (err) {
      console.warn('Fullscreen/KeyboardLock error:', err);
      this.releaseKeyboardLock();
      this.isFullscreenArmor = !!document.fullscreenElement;
      this.updateArmorButtonUI(this.isFullscreenArmor);
      this.dom.questFeedback.textContent = '🛡️ Tip: Click Fullscreen Mode (user gesture + secure context) to capture F11, F12, and Ctrl+W.';
      this.dom.questFeedback.className = 'quest-feedback error';
    } finally {
      this._armorToggleInFlight = false;
    }
  }

  // --- Streak Tracker ---
  initStreak() {
    // Use local calendar dates — UTC (toISOString) breaks streaks near midnight
    const today = localDateString();
    const lastDate = storageGet('goc_last_date');
    let streak = safeInt(storageGet('goc_streak'), 1);
    if (streak < 1) streak = 1;

    if (!lastDate) {
      storageSet('goc_last_date', today);
      storageSet('goc_streak', '1');
      return 1;
    }

    if (lastDate === today) {
      return streak;
    }

    const yesterdayDate = new Date();
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterday = localDateString(yesterdayDate);
    if (lastDate === yesterday) {
      streak += 1;
      storageSet('goc_streak', streak.toString());
      storageSet('goc_last_date', today);
    } else {
      streak = 1;
      storageSet('goc_streak', '1');
      storageSet('goc_last_date', today);
    }
    return streak;
  }

  // --- UI Binding ---
  bindEvents() {
    // OS Toggle Button
    this.dom.osToggleBtn?.addEventListener('click', () => {
      this.currentOS = this.currentOS === 'mac' ? 'windows' : 'mac';
      this.updateOSUI();
      this.renderQuest();
      this.renderGrimoire();
      window.soundEngine.playClick();
    });

    // Audio Toggle
    this.dom.audioToggleBtn?.addEventListener('click', () => {
      const isMuted = window.soundEngine.toggleMute();
      this.dom.audioToggleBtn.innerHTML = isMuted ? '🔇 Audio Muted' : '🔊 Audio';
      window.soundEngine.playClick();
    });

    // Fullscreen Armor Toggle Button
    this.dom.armorToggleBtn?.addEventListener('click', () => {
      this.toggleFullscreenArmor();
      window.soundEngine.playClick();
    });

    // Welcome Modal Buttons — same confirm path as Enter / Escape / inline onclick
    this.dom.welcomeFullscreenBtn?.addEventListener('click', (e) => {
      e.preventDefault();
      if (typeof window.gocConfirmWelcome === 'function') {
        window.gocConfirmWelcome(true);
      } else {
        this.confirmStartModal({ fullscreen: true });
      }
    });

    // BUG FIX: welcomeWindowedBtn was missing from this.dom
    this.dom.welcomeWindowedBtn?.addEventListener('click', (e) => {
      e.preventDefault();
      if (typeof window.gocConfirmWelcome === 'function') {
        window.gocConfirmWelcome(false);
      } else {
        this.confirmStartModal({ fullscreen: false });
      }
    });

    // Dedicated Popup App Window Launcher
    this.dom.popupWindowBtn?.addEventListener('click', () => {
      window.open(window.location.href, '_blank', 'popup=yes,width=1340,height=880');
      window.soundEngine.playClick();
    });

    document.addEventListener('fullscreenchange', async () => {
      if (!document.fullscreenElement) {
        // Esc / browser exit — always release lock so keys return to Chrome
        this.releaseKeyboardLock();
        this.isFullscreenArmor = false;
        this.updateArmorButtonUI(false);
        const quest = this.getCurrentQuest();
        if (quest) this.applyQuestFeedbackHint(quest);
      } else {
        this.isFullscreenArmor = true;
        // toggleFullscreenArmor owns lock after requestFullscreen — avoid dual lock() race
        if (!this.keyboardLockActive && !this._armorToggleInFlight) {
          await this.engageKeyboardLock();
        } else if (this._keyboardLockPromise) {
          await this._keyboardLockPromise;
        }
        this.updateArmorButtonUI(true);
        const quest = this.getCurrentQuest();
        if (quest) this.applyQuestFeedbackHint(quest);
      }
    });

    // Skip Quest Button
    this.dom.skipQuestBtn?.addEventListener('click', () => {
      this.cancelQuestTransition();
      this.nextQuest();
      window.soundEngine.playClick();
    });

    // Strike Shortcut Button
    this.dom.strikeBtn?.addEventListener('click', () => {
      this.handleSuccessStrike(this.getCurrentQuest());
    });

    // Mode Buttons
    this.dom.modeBtnCampaign?.addEventListener('click', () => {
      this.setMode('campaign');
      window.soundEngine.playClick();
    });

    this.dom.modeBtnCombat?.addEventListener('click', () => {
      this.setMode('combat');
      window.soundEngine.playClick();
    });

    // Modal Close Button
    this.dom.modalCloseBtn?.addEventListener('click', () => {
      this.closeGameModal(this.dom.modalBackdrop);
      this.blurActiveControl();
      window.soundEngine.playClick();
    });

    // Open/Close Grimoire Modal
    this.dom.openGrimoireBtn?.addEventListener('click', () => {
      this.renderGrimoire();
      this.openGameModal(this.dom.grimoireModal);
      window.soundEngine?.playClick();
    });
    this.dom.closeGrimoireBtn?.addEventListener('click', () => {
      this.closeGameModal(this.dom.grimoireModal);
      window.soundEngine?.playClick();
    });

    // Stats Dashboard Modal
    this.dom.statsBtn?.addEventListener('click', () => {
      this.renderStatsModal();
      this.openGameModal(this.dom.statsModal);
      window.soundEngine?.playClick();
    });
    this.dom.closeStatsBtn?.addEventListener('click', () => {
      this.closeGameModal(this.dom.statsModal);
      window.soundEngine?.playClick();
    });
    this.dom.closeStatsBtn2?.addEventListener('click', () => {
      this.closeGameModal(this.dom.statsModal);
      window.soundEngine?.playClick();
    });

    // Dedicated capture-phase welcome Enter (backup if head listener missed)
    window.addEventListener('keydown', (e) => {
      if (!this.dom.welcomeModal?.classList.contains('show') || this._welcomeConfirmed) return;
      const key = e.key || '';
      const code = e.code || '';
      const isEnter = key === 'Enter' || code === 'Enter' || code === 'NumpadEnter';
      const isEsc = key === 'Escape' || code === 'Escape';
      if (!isEnter && !isEsc) return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      if (typeof window.gocConfirmWelcome === 'function') {
        window.gocConfirmWelcome(isEnter);
      } else {
        this.confirmStartModal({ fullscreen: isEnter });
      }
    }, { capture: true, passive: false });

    window.addEventListener('keydown', (e) => this.handleKeyDown(e), { capture: true, passive: false });
    window.addEventListener('keyup', (e) => this.handleKeyUp(e), { capture: true });
  }

  updateOSUI() {
    if (this.dom.osToggleBtn) {
      this.dom.osToggleBtn.innerHTML = this.currentOS === 'mac' 
        ? '🍎 macOS (⌘)' 
        : '🪟 Windows (Ctrl)';
    }
  }

  cancelQuestTransition() {
    if (this._transitionTimer) {
      clearTimeout(this._transitionTimer);
      this._transitionTimer = null;
    }
    this.isTransitioning = false;
  }

  getCurrentQuest() {
    return SHORTCUTS[this.currentQuestIndex] || SHORTCUTS[0];
  }

  // --- Render Quest ---
  renderQuest() {
    const quest = this.getCurrentQuest();
    if (!quest) return;

    // Prevent simulator inputs (Omnibox / Find bar) from swallowing next quest's keyboard shortcuts
    this.simulator?.cancelPendingFocus?.();
    this.blurActiveControl();

    this.questStartTime = Date.now(); // Track reaction time

    this.dom.questTitle.textContent = quest.title;
    this.dom.questLore.textContent = `"${quest.lore}"`;
    this.dom.questBadge.textContent = `${quest.category} • ${quest.difficulty}`;
    this.dom.questCounter.textContent = `Quest ${this.currentQuestIndex + 1} of ${SHORTCUTS.length}`;
    if (this.dom.targetKeysLabel) {
      this.dom.targetKeysLabel.textContent = `Action: ${quest.actionName}`;
    }
    this.applyQuestFeedbackHint(quest);

    // Render interactive keycaps
    const req = quest.keys[this.currentOS] || quest.keys.windows;
    const keysHtml = req.display.map(k => `
      <button class="keycap interactive-keycap" data-key="${k.toLowerCase()}" title="Click to trigger ${k}">
        ${k}
      </button>
    `).join('<span class="key-plus">+</span>');
    this.dom.keycapsDisplay.innerHTML = keysHtml;

    // Attach click listeners to keycaps
    this.dom.keycapsDisplay.querySelectorAll('.interactive-keycap').forEach(cap => {
      cap.addEventListener('click', () => {
        cap.classList.add('active-press');
        setTimeout(() => cap.classList.remove('active-press'), 200);
        this.handleSuccessStrike(quest);
      });
    });

    // Highlight active item in Grimoire
    document.querySelectorAll('.grimoire-item').forEach(item => {
      item.classList.toggle('active-quest', item.dataset.id === quest.id);
    });
  }

  // --- Render Grimoire List (Organized by Realm) ---
  renderGrimoire() {
    if (!this.dom.grimoireList) return;

    let html = '';
    REALMS.forEach(realm => {
      const realmShortcuts = getShortcutsForRealm(realm.id);
      html += `
        <div class="grimoire-realm-header">
          <span class="grimoire-realm-icon">${realm.icon}</span>
          <span class="grimoire-realm-name">${realm.name}</span>
          <span class="grimoire-realm-count">${realmShortcuts.length} shortcuts</span>
        </div>
      `;

      realmShortcuts.forEach(quest => {
        const globalIdx = SHORTCUTS.indexOf(quest);
        const req = quest.keys[this.currentOS] || quest.keys.windows;
        const keyStr = req.display.join(' + ');
        const mastery = this.masteryData[quest.id] || { successes: 0 };
        const masteryLvl = getMasteryLevel(mastery.successes);
        const totalPips = MASTERY_LEVELS.length - 1;
        const masteryLabel = MASTERY_LEVELS[masteryLvl]?.name || 'Untrained';
        const masteryPips = Array.from({ length: totalPips }, (_, i) =>
          `<div class="mastery-pip ${i < masteryLvl ? 'filled' : ''}"></div>`
        ).join('');

        html += `
          <div class="grimoire-item ${globalIdx === this.currentQuestIndex ? 'active-quest' : ''}" data-id="${quest.id}" data-idx="${globalIdx}">
            <span><strong>${quest.actionName}</strong> <small style="color:#64748b">(${quest.difficulty})</small></span>
            <div style="display:flex;align-items:center;gap:0.5rem;">
              <div class="grimoire-mastery" title="${masteryLabel} (${mastery.successes} strikes)">${masteryPips}</div>
              <span class="grimoire-keys">${keyStr}</span>
            </div>
          </div>
        `;
      });
    });

    this.dom.grimoireList.innerHTML = html;

    // Clicking a grimoire item selects that quest
    this.dom.grimoireList.querySelectorAll('.grimoire-item').forEach(item => {
      item.addEventListener('click', () => {
        this.cancelQuestTransition();
        this.currentQuestIndex = parseInt(item.dataset.idx, 10);
        this.renderQuest();
        this.closeGameModal(this.dom.grimoireModal);
        window.soundEngine.playClick();
      });
    });
  }

  // --- Keyboard Event Interceptor ---
  handleKeyDown(event) {
    const key = event.key || '';
    const code = event.code || '';

    // Check if Welcome Modal is active
    if (this.dom.welcomeModal && this.dom.welcomeModal.classList.contains('show')) {
      // Enter / NumpadEnter → same path as "Enter Fullscreen Mode" button (not Space —
      // Space should activate the focused button via click, which also calls confirmStartModal).
      const isEnter =
        key === 'Enter' || code === 'Enter' || code === 'NumpadEnter';
      if (isEnter) {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        this.confirmStartModal({ fullscreen: true });
        return;
      }
      if (isCancelKey(event)) {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        this.confirmStartModal({ fullscreen: false });
        return;
      }
      return;
    }

    // Check if Prize / Rank Promotion Modal is active (Claim Honor)
    if (this.dom.modalBackdrop && this.dom.modalBackdrop.classList.contains('show')) {
      if (isConfirmKey(event) || isCancelKey(event)) {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        this.closeGameModal(this.dom.modalBackdrop);
        this.blurActiveControl();
        window.soundEngine.playClick();
        return;
      }
      return;
    }

    // Check if Stats Modal is active
    if (this.dom.statsModal && this.dom.statsModal.classList.contains('show')) {
      if (isCancelKey(event) || isConfirmKey(event)) {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        this.closeGameModal(this.dom.statsModal);
        this.blurActiveControl();
        window.soundEngine.playClick();
        return;
      }
      return;
    }

    // Check if Grimoire Modal is active
    if (this.dom.grimoireModal && this.dom.grimoireModal.classList.contains('show')) {
      if (isCancelKey(event)) {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        this.closeGameModal(this.dom.grimoireModal);
        this.blurActiveControl();
        window.soundEngine.playClick();
      }
      // Block quest input while browsing the Grimoire (match other modals)
      return;
    }

    // Don't steal keystrokes or count misses while typing in simulator inputs
    const activeEl = document.activeElement;
    const tag = activeEl?.tagName;
    if (
      activeEl &&
      (tag === 'INPUT' || tag === 'TEXTAREA' || activeEl.isContentEditable)
    ) {
      // Still block dangerous browser accelerators inside inputs
      const isModifierPressed = event.ctrlKey || event.metaKey || event.altKey;
      const keyLower = key.toLowerCase();
      if (isModifierPressed && (['w', 't', 'n'].includes(keyLower) || ['KeyW', 'KeyT', 'KeyN'].includes(code))) {
        try {
          event.preventDefault();
          event.stopPropagation();
        } catch (err) {}
      }
      return;
    }

    // Ignore further scoring while the quest is animating to the next one
    if (this.isTransitioning) {
      if (
        event.ctrlKey || event.metaKey || event.altKey ||
        ['F5', 'F11', 'F12', 'Tab'].includes(key) ||
        ['F5', 'F11', 'F12', 'Tab'].includes(code)
      ) {
        try {
          event.preventDefault();
          event.stopPropagation();
        } catch (err) {}
      }
      return;
    }

    const isModifierPressed = event.ctrlKey || event.metaKey || event.altKey;
    const activeQuest = this.getCurrentQuest();
    const isTargetMatch = matchesShortcut(event, activeQuest, this.currentOS);
    const isTrainerFunctionKey =
      ['F5', 'F11', 'F12'].includes(key) || ['F5', 'F11', 'F12'].includes(code);

    const keyLower = key.toLowerCase();
    let armorHintShown = false;

    // Prevent default browser accelerator actions (check both event.key and event.code for macOS Option combos)
    if (isModifierPressed && (RESTRICTED_SHORTCUT_KEYS.has(keyLower) || RESTRICTED_SHORTCUT_CODES.has(code))) {
      try {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
      } catch (err) {
        // Safe fallback
      }

      // Ctrl/Cmd+W without Keyboard Lock: if the page saw the event, keep the tab
      // and guide to Fullscreen Armor (do not rely on beforeunload Leave-site dialog).
      if ((keyLower === 'w' || code === 'KeyW') && !this.keyboardLockActive && !isTargetMatch) {
        this.promptFullscreenArmor();
        armorHintShown = true;
      }
    }

    // Function keys Chrome owns unless Keyboard Lock is armed in JS fullscreen
    if (isTrainerFunctionKey) {
      try {
        event.preventDefault();
        event.stopPropagation();
        if (this.keyboardLockActive) {
          event.stopImmediatePropagation();
        }
      } catch (err) {}

      // Without lock: if F12/F11 never "matches" due to odd event shapes, still hint
      if (!this.keyboardLockActive && KEYBOARD_LOCK_QUEST_IDS.has(activeQuest?.id) && !isTargetMatch) {
        const hint = this.getReservedKeyHint(activeQuest);
        if (hint) {
          this.dom.questFeedback.textContent = `🛡️ ${hint}`;
          this.dom.questFeedback.className = 'quest-feedback error';
          armorHintShown = true;
        }
      }
    }

    // Highlight keycaps visually in real-time
    this.highlightActiveKeycaps(event, true);

    if (isTargetMatch) {
      try {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
      } catch (e) {}
      this.handleSuccessStrike(activeQuest);
    } else if (
      (isModifierPressed || isTrainerFunctionKey) &&
      key !== 'Control' && key !== 'Meta' && key !== 'Shift' && key !== 'Alt'
    ) {
      this.handleFailedStrike(activeQuest, { preserveFeedback: armorHintShown });
    }
  }

  handleKeyUp(event) {
    this.highlightActiveKeycaps(event, false);
  }

  highlightActiveKeycaps(event, isDown) {
    const keycaps = this.dom.keycapsDisplay?.querySelectorAll('.keycap');
    if (!keycaps) return;

    keycaps.forEach(cap => {
      const text = cap.textContent.trim().toLowerCase();
      let match = false;

      if ((text === 'cmd' || text === '⌘') && (event.metaKey || event.ctrlKey)) match = true;
      if (text === 'ctrl' && (event.ctrlKey || event.metaKey)) match = true;
      if ((text === 'shift' || text === '⇧') && event.shiftKey) match = true;
      if ((text === 'alt' || text === '⌥') && event.altKey) match = true;
      if (text === (event.key || '').toLowerCase()) match = true;
      if (text === '→' && event.key === 'ArrowRight') match = true;
      if (text === '←' && event.key === 'ArrowLeft') match = true;
      if (text === 'tab' && event.key === 'Tab') match = true;
      if (text === '+' && (event.key === '+' || event.key === '=')) match = true;
      if (text === '−' && (event.key === '-' || event.key === '_')) match = true;
      if ((text === 'delete' || text === 'backspace') && (event.key === 'Delete' || event.key === 'Backspace')) match = true;
      if (text === 'f5' && (event.key === 'F5' || event.code === 'F5')) match = true;
      if (text === 'f11' && (event.key === 'F11' || event.code === 'F11')) match = true;
      if (text === 'f12' && (event.key === 'F12' || event.code === 'F12')) match = true;

      if (match) {
        cap.classList.toggle('active-press', isDown);
      } else if (!isDown) {
        cap.classList.remove('active-press');
      }
    });
  }

  // --- Success Handler ---
  handleSuccessStrike(quest) {
    // BUG FIX: Prevent rapid-mash during quest transition
    if (this.isTransitioning) return;
    this.isTransitioning = true;

    // Track reaction time
    const reactionMs = Date.now() - this.questStartTime;
    this.reactionTimes.push(reactionMs);
    if (this.reactionTimes.length > 100) this.reactionTimes.shift();

    // Track speed demon (5 strikes in 8 seconds)
    const now = Date.now();
    this.speedDemonTimestamps.push(now);
    if (this.speedDemonTimestamps.length > 5) this.speedDemonTimestamps.shift();

    // 1. Audio Fanfare (combo escalation)
    // Note: optional-call returns undefined, so never chain with || (that double-plays)
    if (this.combo >= 3 && typeof window.soundEngine.playComboStrike === 'function') {
      window.soundEngine.playComboStrike(this.combo);
    } else {
      window.soundEngine.playSwordClash();
    }

    // 2. Combo & Score
    this.combo += 1;
    this.sessionCorrect += 1;
    this.lifetimeCorrect += 1;
    storageSet('goc_total_correct', this.lifetimeCorrect.toString());
    if (this.gameMode === 'campaign') {
      this.sessionCampaignCorrect += 1;
      this.sessionCampaignTotal += 1;
    }

    // Track best streak
    if (this.combo > this.bestStreak) {
      this.bestStreak = this.combo;
      storageSet('goc_best_streak', this.bestStreak.toString());
    }

    // Critical Hit! (~15% chance for 2x bonus XP)
    const isCriticalHit = Math.random() < 0.15;
    const baseXP = 50 + (this.combo > 1 ? (this.combo - 1) * 10 : 0);
    const gainedXP = isCriticalHit ? baseXP * 2 : baseXP;

    this.addXP(gainedXP);

    if (this.gameMode === 'combat') {
      this.combatScore += gainedXP;
    }

    // 3. Update mastery data
    const masteryEntry = this.masteryData[quest.id] || { successes: 0, attempts: 0, totalReactionMs: 0 };
    masteryEntry.successes += 1;
    masteryEntry.attempts += 1;
    masteryEntry.totalReactionMs += reactionMs;
    this.masteryData[quest.id] = masteryEntry;
    this.saveMastery();

    // 4. Trigger Mock Iron Browser Simulation Action
    const feedbackLore = this.simulator.executeSimAction(quest.simAction);

    // 5. Visual Feedback
    const critText = isCriticalHit ? ' ⚡ CRITICAL HIT!' : '';
    this.dom.questFeedback.textContent = `⚔️ STRIKE! ${feedbackLore || quest.actionName + ' executed!'}${critText}`;
    this.dom.questFeedback.className = 'quest-feedback success';
    this.spawnSwordClash();

    if (isCriticalHit) {
      window.soundEngine.playCriticalHit?.();
      this.spawnFloatingToast(`⚡ CRITICAL! +${gainedXP} XP`, true);
    } else {
      this.spawnFloatingToast(`+${gainedXP} XP ${this.combo > 1 ? `(${this.combo}x Combo!)` : ''}`);
    }

    // 6. Update combo UI
    this.updateComboUI();

    // Pulse action deck with success gold
    if (this.dom.questCommandDeck) {
      this.dom.questCommandDeck.classList.add('deck-strike-glow');
      setTimeout(() => {
        this.dom.questCommandDeck?.classList.remove('deck-strike-glow');
      }, 700);
    }

    // 7. Check achievements
    this.checkAchievements();

    // 8. Advance Quest after animation showcase
    clearTimeout(this._transitionTimer);
    this._transitionTimer = setTimeout(() => {
      this._transitionTimer = null;
      this.isTransitioning = false; // Allow next input
      this.nextQuest();
    }, 850);
  }

  // --- Failure / Hint Handler ---
  handleFailedStrike(quest, { preserveFeedback = false } = {}) {
    if (this.isTransitioning) return;

    window.soundEngine.playShieldThud();
    this.combo = 0;
    this.sessionIncorrect += 1;
    this.lifetimeIncorrect += 1;
    storageSet('goc_total_incorrect', this.lifetimeIncorrect.toString());
    if (this.gameMode === 'campaign') {
      this.sessionCampaignTotal += 1;
    }

    // Count failed attempts toward mastery tracking
    if (quest?.id) {
      const masteryEntry = this.masteryData[quest.id] || { successes: 0, attempts: 0, totalReactionMs: 0 };
      masteryEntry.attempts += 1;
      this.masteryData[quest.id] = masteryEntry;
      this.saveMastery();
    }

    this.updateComboUI();

    // Shake Command Deck
    const deck = this.dom.questCommandDeck;
    if (deck) {
      deck.classList.remove('shake-screen');
      void deck.offsetWidth; // trigger reflow
      deck.classList.add('shake-screen');
    }

    if (!preserveFeedback) {
      this.dom.questFeedback.textContent = `🛡️ BLOCKED! Incorrect key combination. Hint: ${quest.hint}`;
      this.dom.questFeedback.className = 'quest-feedback error';
    }
  }

  nextQuest() {
    if (this.gameMode === 'combat') {
      this.currentQuestIndex = Math.floor(Math.random() * SHORTCUTS.length);
    } else {
      this.currentQuestIndex = (this.currentQuestIndex + 1) % SHORTCUTS.length;
    }
    this.renderQuest();
  }

  // --- Combo UI ---
  updateComboUI() {
    if (this.dom.comboIndicator) {
      const level = Math.min(5, this.combo);
      this.dom.comboIndicator.setAttribute('data-combo', level.toString());
    }
    if (this.dom.comboValue) {
      this.dom.comboValue.textContent = `${this.combo}x`;
    }
  }

  // --- XP & Rank Progression ---
  addXP(amount) {
    const oldRank = this.currentRank;
    if (!Number.isFinite(this.xp)) this.xp = 0;
    this.xp += amount;
    storageSet('goc_xp', this.xp.toString());

    this.currentRank = getRankForXP(this.xp);
    this.updateStatsUI();

    // Check for Rank Promotion!
    if (this.currentRank.rank > oldRank.rank) {
      this.showRankUpPromotion(this.currentRank);
    }
  }

  updateStatsUI() {
    this.dom.currentRankName.textContent = `${this.currentRank.icon} ${this.currentRank.title}`;
    this.dom.streakValue.textContent = `${this.streak} Day${this.streak > 1 ? 's' : ''}`;

    // XP Bar
    const currentTierMin = this.currentRank.minXP;
    const currentTierMax = this.currentRank.maxXP === Infinity ? this.currentRank.minXP + 1500 : this.currentRank.maxXP;
    const tierProgress = this.xp - currentTierMin;
    const tierTotal = currentTierMax - currentTierMin;
    const pct = Math.min(100, Math.max(0, (tierProgress / tierTotal) * 100));

    this.dom.xpFill.style.width = `${pct}%`;
    this.dom.xpFraction.textContent = `${this.xp} / ${this.currentRank.maxXP === Infinity ? 'MAX' : currentTierMax} XP`;
  }

  showRankUpPromotion(newRank) {
    window.soundEngine.playRankUpFanfare();
    this.dom.modalCrest.textContent = newRank.icon;
    this.dom.modalTitle.textContent = `PROMOTED: ${newRank.title}!`;
    this.dom.modalDesc.textContent = `By Royal Decree, your mastery of the Iron Browser has granted thee the rank of ${newRank.title} (${newRank.badge})! Keep defending the realm!`;
    this.openGameModal(this.dom.modalBackdrop);
  }

  // --- Achievement System ---
  checkAchievements() {
    const totalMastered = Object.values(this.masteryData).filter(m => getMasteryLevel(m.successes) >= 3).length;

    // Check speed demon (5 strikes in 8 seconds)
    let speedDemonTriggered = false;
    if (this.speedDemonTimestamps.length >= 5) {
      const diff = this.speedDemonTimestamps[4] - this.speedDemonTimestamps[0];
      if (diff <= 8000) speedDemonTriggered = true;
    }

    // Check perfect campaign run
    const perfectRun = this.sessionCampaignTotal >= 10 && this.sessionCampaignCorrect === this.sessionCampaignTotal;

    // Build realm mastery status
    const realmMastery = {};
    REALMS.forEach(realm => {
      const realmShortcuts = getShortcutsForRealm(realm.id);
      const allMastered = realmShortcuts.every(s => {
        const m = this.masteryData[s.id];
        return m && getMasteryLevel(m.successes) >= 3;
      });
      realmMastery[realm.id] = allMastered;
    });

    const state = {
      totalCorrect: this.lifetimeCorrect,
      bestStreak: this.bestStreak,
      speedDemonTriggered,
      realmMastery,
      totalMastered,
      combatBest: this.combatHighScores.length > 0 ? Math.max(...this.combatHighScores.map(s => s.score)) : 0,
      dailyStreak: this.streak,
      perfectRun,
      currentRankNum: this.currentRank.rank
    };

    ACHIEVEMENTS.forEach(ach => {
      if (!this.unlockedAchievements.has(ach.id) && ach.condition(state)) {
        this.unlockAchievement(ach);
      }
    });
  }

  unlockAchievement(achievement) {
    this.unlockedAchievements.add(achievement.id);
    storageSet('goc_achievements', JSON.stringify([...this.unlockedAchievements]));

    // Play achievement chime (avoid || fallback double-play when method returns undefined)
    if (typeof window.soundEngine.playAchievementChime === 'function') {
      window.soundEngine.playAchievementChime();
    } else {
      window.soundEngine.playMagicChime();
    }

    // Show toast notification (or queue until open modal closes)
    this.showAchievementToast(achievement);
  }

  showAchievementToast(achievement) {
    const container = this.dom.achievementToastContainer;
    if (!container) return;
    // Queue while a modal is open so achievement toasts are never silently dropped
    if (document.body.classList.contains('goc-modal-open')) {
      if (!this.pendingAchievementToasts.some((a) => a.id === achievement.id)) {
        this.pendingAchievementToasts.push(achievement);
      }
      return;
    }

    const toast = document.createElement('div');
    toast.className = 'achievement-toast';
    toast.innerHTML = `
      <span class="achievement-toast-icon">${achievement.icon}</span>
      <div class="achievement-toast-content">
        <span class="achievement-toast-label">Achievement Unlocked</span>
        <span class="achievement-toast-title">${achievement.name}</span>
        <span class="achievement-toast-desc">${achievement.desc}</span>
      </div>
    `;
    container.appendChild(toast);

    // Remove after animation completes
    setTimeout(() => {
      if (toast.parentNode) toast.remove();
    }, 4200);
  }

  flushPendingAchievementToasts() {
    if (!this.pendingAchievementToasts.length) return;
    const queued = this.pendingAchievementToasts.splice(0);
    queued.forEach((ach, idx) => {
      setTimeout(() => {
        this.showAchievementToast(ach);
      }, idx * 250);
    });
  }

  // --- Mastery Persistence ---
  saveMastery() {
    storageSet('goc_mastery', JSON.stringify(this.masteryData));
  }

  // --- Stats Dashboard Rendering ---
  renderStatsModal() {
    // Total stats (lifetime counters — never re-add session totals on top of storage)
    const totalCorrect = this.lifetimeCorrect;
    const totalAttempts = this.lifetimeCorrect + this.lifetimeIncorrect;
    const accuracy = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;

    let lifetimeReactionSum = 0;
    let lifetimeReactionCount = 0;
    Object.values(this.masteryData).forEach((m) => {
      if (m && Number.isFinite(m.totalReactionMs) && m.successes > 0) {
        lifetimeReactionSum += m.totalReactionMs;
        lifetimeReactionCount += m.successes;
      }
    });
    const avgReaction = lifetimeReactionCount > 0
      ? Math.round(lifetimeReactionSum / lifetimeReactionCount)
      : (this.reactionTimes.length > 0
        ? Math.round(this.reactionTimes.reduce((a, b) => a + b, 0) / this.reactionTimes.length)
        : null);
    const totalMastered = Object.values(this.masteryData).filter(m => getMasteryLevel(m.successes) >= 3).length;
    const combatBest = this.combatHighScores.length > 0 ? Math.max(...this.combatHighScores.map(s => s.score)) : 0;

    // Update metric values
    if (this.dom.statTotalXP) this.dom.statTotalXP.textContent = this.xp.toLocaleString();
    if (this.dom.statAccuracy) this.dom.statAccuracy.textContent = `${accuracy}%`;
    if (this.dom.statAvgReaction) this.dom.statAvgReaction.textContent = avgReaction !== null ? `${avgReaction}ms` : '—';
    if (this.dom.statBestStreak) this.dom.statBestStreak.textContent = this.bestStreak.toString();
    if (this.dom.statMastered) this.dom.statMastered.textContent = `${totalMastered}/30`;
    if (this.dom.statCombatBest) this.dom.statCombatBest.textContent = combatBest.toString();

    // Realm progress
    if (this.dom.realmProgressList) {
      this.dom.realmProgressList.innerHTML = REALMS.map(realm => {
        const realmShortcuts = getShortcutsForRealm(realm.id);
        const masteredCount = realmShortcuts.filter(s => {
          const m = this.masteryData[s.id];
          return m && getMasteryLevel(m.successes) >= 3;
        }).length;
        const pct = Math.round((masteredCount / realmShortcuts.length) * 100);

        return `
          <div class="realm-progress-item">
            <span class="realm-progress-icon">${realm.icon}</span>
            <div class="realm-progress-info">
              <span class="realm-progress-name">${realm.name}</span>
              <div class="realm-progress-bar-track">
                <div class="realm-progress-bar-fill" style="width: ${pct}%"></div>
              </div>
            </div>
            <span class="realm-progress-pct">${pct}%</span>
          </div>
        `;
      }).join('');
    }

    // Trophies
    if (this.dom.trophyGrid) {
      this.dom.trophyGrid.innerHTML = ACHIEVEMENTS.map(ach => {
        const unlocked = this.unlockedAchievements.has(ach.id);
        return `
          <div class="trophy-item ${unlocked ? 'unlocked' : 'locked'}" title="${ach.desc}">
            <span class="trophy-item-icon">${ach.icon}</span>
            <span class="trophy-item-name">${ach.name}</span>
          </div>
        `;
      }).join('');
    }

    // High scores
    if (this.dom.highscoresList) {
      if (this.combatHighScores.length === 0) {
        this.dom.highscoresList.innerHTML = '<div class="highscore-item" style="color: #64748b; justify-content: center;">No scores yet — enter Trial by Combat!</div>';
      } else {
        this.dom.highscoresList.innerHTML = this.combatHighScores
          .sort((a, b) => b.score - a.score)
          .slice(0, 5)
          .map((s, i) => `
            <div class="highscore-item">
              <span class="highscore-rank">#${i + 1}</span>
              <span class="highscore-score">${s.score} XP</span>
              <span class="highscore-date">${s.date}</span>
            </div>
          `).join('');
      }
    }
  }

  // --- Visual Effects & Floating Toasts ---
  spawnFloatingToast(text, isCritical = false) {
    if (document.body.classList.contains('goc-modal-open')) return;
    const toast = document.createElement('div');
    toast.className = `xp-toast ${isCritical ? 'critical-hit' : ''}`;
    toast.textContent = text;
    toast.style.left = '50%';
    toast.style.top = '45%';
    document.body.appendChild(toast);

    setTimeout(() => {
      toast.remove();
    }, isCritical ? 2200 : 2000);
  }

  spawnSwordClash() {
    const clash = document.createElement('div');
    clash.className = 'sword-clash-effect';
    clash.textContent = '⚔️';
    document.body.appendChild(clash);

    setTimeout(() => {
      clash.remove();
    }, 500);
  }

  // --- Game Modes (Campaign vs Trial by Combat) ---
  setMode(mode) {
    this.cancelQuestTransition();
    this.gameMode = mode;
    this.combo = 0;
    this.updateComboUI();

    if (mode === 'combat') {
      this.dom.modeBtnCombat.classList.add('btn-primary');
      this.dom.modeBtnCampaign.classList.remove('btn-primary');
      this.startCombatTrial();
    } else {
      this.dom.modeBtnCampaign.classList.add('btn-primary');
      this.dom.modeBtnCombat.classList.remove('btn-primary');
      this.stopCombatTrial();
      this.currentQuestIndex = 0;
      this.renderQuest();
    }
  }

  startCombatTrial() {
    this.combatTimeLeft = 60;
    this.combatScore = 0;
    // Do NOT reset sessionCampaign* here — that wiped perfect-run progress mid-session

    if (this.dom.combatHud) this.dom.combatHud.style.display = 'flex';
    if (this.dom.combatTimerDisplay) this.dom.combatTimerDisplay.textContent = `${this.combatTimeLeft}s`;

    clearInterval(this.combatTimer);
    this.combatTimer = setInterval(() => {
      if (this.isAnyGameModalOpen()) return;
      this.combatTimeLeft -= 1;
      if (this.dom.combatTimerDisplay) {
        this.dom.combatTimerDisplay.textContent = `${this.combatTimeLeft}s`;
      }

      if (this.combatTimeLeft <= 0) {
        clearInterval(this.combatTimer);
        this.combatTimer = null;
        this.endCombatTrial();
      }
    }, 1000);

    this.nextQuest();
  }

  stopCombatTrial() {
    clearInterval(this.combatTimer);
    this.combatTimer = null;
    if (this.dom.combatHud) this.dom.combatHud.style.display = 'none';
  }

  endCombatTrial() {
    // Save high score
    this.combatHighScores.push({
      score: this.combatScore,
      date: new Date().toLocaleDateString()
    });
    // Keep top 10
    this.combatHighScores.sort((a, b) => b.score - a.score);
    this.combatHighScores = this.combatHighScores.slice(0, 10);
    storageSet('goc_combat_scores', JSON.stringify(this.combatHighScores));

    const finalCombo = this.combo;
    window.soundEngine.playRankUpFanfare();
    this.dom.modalCrest.textContent = '🏆';
    this.dom.modalTitle.textContent = `TRIAL BY COMBAT ENDED!`;
    this.dom.modalDesc.textContent = `Thou hast scored ${this.combatScore} XP in 60 seconds of glorious keyboard combat! ${finalCombo > 3 ? `Final combo: ${finalCombo}x!` : ''} Glory to House of Chrome!`;
    this.openGameModal(this.dom.modalBackdrop);
    // Check achievements after opening modal so newly unlocked toasts queue and display on dismiss
    this.checkAchievements();
    this.setMode('campaign');
  }

  // --- Ambient Ember Canvas ---
  initEmberCanvas() {
    const canvas = document.getElementById('emberCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let width = canvas.width = window.innerWidth;
    let height = canvas.height = window.innerHeight;

    window.addEventListener('resize', () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    });

    const particles = [];
    for (let i = 0; i < 40; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 2.5 + 1,
        vx: (Math.random() - 0.5) * 0.8,
        vy: -(Math.random() * 1.2 + 0.3),
        alpha: Math.random() * 0.7 + 0.2,
        color: Math.random() > 0.4 ? '#ff7b00' : '#ffd700'
      });
    }

    function animate() {
      ctx.clearRect(0, 0, width, height);
      particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= 0.002;

        if (p.y < 0 || p.alpha <= 0) {
          p.x = Math.random() * width;
          p.y = height + 10;
          p.alpha = Math.random() * 0.7 + 0.3;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.shadowBlur = 8;
        ctx.shadowColor = p.color;
        ctx.fill();
      });

      requestAnimationFrame(animate);
    }
    animate();
  }
}

// Boot application when DOM is ready (modules can race DOMContentLoaded on some restores)
function bootGameOfChromes() {
  if (window.app) return;
  try {
    window.app = new GameOfChromesApp();
    try {
      console.info('[A Game of Chromes] app booted', window.__GOC_BUILD__ || '(no build stamp)', location.protocol);
    } catch (_) {}
  } catch (err) {
    console.error('A Game of Chromes failed to boot:', err);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootGameOfChromes);
} else {
  bootGameOfChromes();
}

})();
