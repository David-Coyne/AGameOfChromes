/**
 * A Game of Chromes — The Chromed Throne
 * Siege campaign. Chrome shortcuts are rites. Fullscreen + Keyboard Lock captures reserved keys.
 */
(function () {
  'use strict';

  const S = window.GoCShortcuts || {};
  const {
    detectOS,
    HOUSES,
    ENEMY_HOUSES,
    RITES,
    ACTS,
    getHouse,
    ritesForAct,
    matchesShortcut,
    findMatchingRite
  } = S;
  const ChromedKeep = window.ChromedKeep;

  if (!detectOS || !ChromedKeep || !RITES) {
    console.error('A Game of Chromes: missing GoCShortcuts / ChromedKeep.');
    return;
  }

  const KEYBOARD_LOCK_CODES = [
    'KeyW', 'KeyT', 'KeyN', 'KeyH', 'KeyL', 'KeyD', 'KeyR', 'KeyS', 'KeyP',
    'KeyJ', 'KeyU', 'KeyB', 'KeyF', 'KeyE', 'KeyM', 'KeyC', 'KeyY', 'KeyI',
    'Digit0', 'Digit1',
    'Tab', 'ArrowLeft', 'ArrowRight', 'BracketLeft', 'BracketRight', 'Equal', 'Minus', 'Delete', 'Backspace',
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
  const RESERVED_RITE_IDS = new Set(
    RITES.filter((r) => r.reserved).map((r) => r.id)
  );

  const memoryStorage = new Map();
  function storageGet(key) {
    try { return window.localStorage.getItem(key); } catch {
      return memoryStorage.has(key) ? memoryStorage.get(key) : null;
    }
  }
  function storageSet(key, value) {
    const str = String(value);
    memoryStorage.set(key, str);
    try { window.localStorage.setItem(key, str); } catch { /* ignore */ }
  }
  function safeInt(raw, fallback = 0) {
    const n = parseInt(raw ?? String(fallback), 10);
    return Number.isFinite(n) ? n : fallback;
  }

  function isConfirmKey(event) {
    const key = event.key || '';
    const code = event.code || '';
    return key === 'Enter' || code === 'Enter' || code === 'NumpadEnter';
  }
  function isCancelKey(event) {
    const key = event.key || '';
    const code = event.code || '';
    return key === 'Escape' || code === 'Escape';
  }

  function shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function keycapsHtml(rite, os) {
    const req = rite.keys[os] || rite.keys.windows;
    return req.display.map((k) =>
      `<button type="button" class="keycap interactive-keycap" data-cast="${rite.id}">${k}</button>`
    ).join('<span class="key-plus">+</span>');
  }

  class GameOfChromes {
    constructor() {
      this.currentOS = detectOS();
      this.scene = 'title';
      this.house = null;
      this.actIndex = 0;
      this.waveIndex = 0;
      this.hearts = 3;
      this.maxHearts = 3;
      this.sellswords = 1;
      this.prestige = 0;
      this.combo = 0;
      this.threats = [];
      this.uid = 1;
      this.paused = false;
      this._raf = 0;
      this._lastTick = 0;
      this._welcomeConfirmed = false;
      this._armorToggleInFlight = false;
      this._keyboardLockPromise = null;
      this.keyboardLockActive = false;
      this.keyboardLockSupported = typeof navigator !== 'undefined'
        && !!navigator.keyboard
        && typeof navigator.keyboard.lock === 'function';
      this._beforeUnloadHandler = null;
      this._toastTimer = 0;
      this.debug = /[?&]debug=1/.test(location.search);

      this.dom = {
        titleScene: document.getElementById('titleScene'),
        houseScene: document.getElementById('houseScene'),
        briefingScene: document.getElementById('briefingScene'),
        battleScene: document.getElementById('battleScene'),
        endScene: document.getElementById('endScene'),
        startFullscreenBtn: document.getElementById('startFullscreenBtn'),
        startWindowedBtn: document.getElementById('startWindowedBtn'),
        houseGrid: document.getElementById('houseGrid'),
        letterKicker: document.getElementById('letterKicker'),
        letterTitle: document.getElementById('letterTitle'),
        letterPlace: document.getElementById('letterPlace'),
        letterBody: document.getElementById('letterBody'),
        waxSeal: document.getElementById('waxSeal'),
        marchBtn: document.getElementById('marchBtn'),
        keepStage: document.getElementById('keepStage'),
        threatDock: document.getElementById('threatDock'),
        battleToast: document.getElementById('battleToast'),
        hudSigil: document.getElementById('hudSigil'),
        hudHouseName: document.getElementById('hudHouseName'),
        hudHouseWords: document.getElementById('hudHouseWords'),
        hudActKicker: document.getElementById('hudActKicker'),
        hudActTitle: document.getElementById('hudActTitle'),
        hudWave: document.getElementById('hudWave'),
        hudCrowns: document.getElementById('hudCrowns'),
        hudPrestige: document.getElementById('hudPrestige'),
        hudCombo: document.getElementById('hudCombo'),
        hudComboValue: document.getElementById('hudComboValue'),
        winterFill: document.getElementById('winterFill'),
        armorBtn: document.getElementById('armorBtn'),
        codexBtn: document.getElementById('codexBtn'),
        sellswordBtn: document.getElementById('sellswordBtn'),
        sellswordCount: document.getElementById('sellswordCount'),
        audioBtn: document.getElementById('audioBtn'),
        osBtn: document.getElementById('osBtn'),
        codexModal: document.getElementById('codexModal'),
        closeCodexBtn: document.getElementById('closeCodexBtn'),
        codexList: document.getElementById('codexList'),
        tutorialModal: document.getElementById('tutorialModal'),
        tutorialOkBtn: document.getElementById('tutorialOkBtn'),
        playAgainBtn: document.getElementById('playAgainBtn'),
        endKicker: document.getElementById('endKicker'),
        endTitle: document.getElementById('endTitle'),
        endBody: document.getElementById('endBody'),
        endPrestige: document.getElementById('endPrestige'),
        endCard: document.getElementById('endCard'),
        bestPrestigeLine: document.getElementById('bestPrestigeLine')
      };

      this.keep = new ChromedKeep(this.dom.keepStage);
      this.installBrowserArmor();
      this.initSky();
      this.renderHouses();
      this.renderCodex();
      this.bindEvents();
      this.updateOSUI();
      this.showBestPrestige();

      if (this.dom.titleScene?.classList.contains('show')) {
        document.body.dataset.scene = 'title';
      }

      this.armWelcomeFocus();
      requestAnimationFrame(() => this.armWelcomeFocus());
      window.addEventListener('load', () => this.armWelcomeFocus(), { once: true });
      if (window.__gocStart?.startFocusPulse) window.__gocStart.startFocusPulse();

      if (window.__gocStart?.confirmed && window.__gocStart.pendingFullscreen != null) {
        const wantFs = !!window.__gocStart.pendingFullscreen;
        window.__gocStart.pendingFullscreen = null;
        this._welcomeConfirmed = true;
        this.gotoHouse({ fullscreen: wantFs, alreadyFullscreenRequested: wantFs });
      }

      window.soundEngine?.startScore?.('title');
    }

    armWelcomeFocus() {
      if (this._welcomeConfirmed) return;
      if (window.__gocStart?.armFocus) {
        window.__gocStart.armFocus();
        return;
      }
      const btn = this.dom.startFullscreenBtn;
      if (!btn) return;
      try { window.focus(); } catch (_) { /* ignore */ }
      try { btn.focus({ preventScroll: true }); } catch (_) {
        try { btn.focus(); } catch (__) { /* ignore */ }
      }
    }

    confirmStart({ fullscreen = true } = {}) {
      if (this._welcomeConfirmed) return;
      if (window.__GOC_IS_FILE__ && document.documentElement.classList.contains('goc-file-protocol')) {
        return;
      }
      const modal = this.dom.titleScene;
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
      const hint = document.getElementById('welcomeFocusHint');
      if (hint) hint.hidden = true;
      this.gotoHouse({ fullscreen });
      try { window.soundEngine?.playClick?.(); } catch (_) { /* ignore */ }
    }

    installBrowserArmor() {
      this._beforeUnloadHandler = (e) => {
        if (!this.keyboardLockActive) return;
        e.preventDefault();
        e.returnValue = 'The siege of the Iron Keep is underway.';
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
      if (this._keyboardLockPromise) return this._keyboardLockPromise;

      this._keyboardLockPromise = (async () => {
        try {
          await navigator.keyboard.lock(KEYBOARD_LOCK_CODES);
          this.keyboardLockActive = true;
          return { ok: true };
        } catch (err) {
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
      const btn = this.dom.armorBtn;
      if (!btn) return;
      if (active) {
        btn.textContent = this.keyboardLockActive ? 'Crown Locked' : 'Crown On — Lock Denied';
        btn.classList.add('armor-active');
      } else {
        btn.textContent = 'Don the Crown';
        btn.classList.remove('armor-active');
      }
    }

    async enterFullscreenArmorFromGesture() {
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
          await document.documentElement.requestFullscreen();
          const lockResult = await this.engageKeyboardLock();
          this.updateArmorButtonUI(true);
          if (lockResult.ok) {
            this.toast('The Crown holds. Reserved keys answer the Keep.', 'ok');
          } else if (lockResult.reason === 'unsupported') {
            this.toast('Fullscreen on, but this browser has no Keyboard Lock.', 'error');
          } else {
            this.toast('Fullscreen on, but Keyboard Lock was denied.', 'error');
          }
        } else {
          this.releaseKeyboardLock();
          await document.exitFullscreen();
          this.updateArmorButtonUI(false);
        }
      } catch (err) {
        console.warn('Fullscreen/KeyboardLock error:', err);
        this.releaseKeyboardLock();
        this.updateArmorButtonUI(!!document.fullscreenElement);
        this.toast('Click Don the Crown (user gesture, https or localhost) to capture Ctrl+W / F11 / F12.', 'error');
      } finally {
        this._armorToggleInFlight = false;
      }
    }

    bindEvents() {
      this.dom.startFullscreenBtn?.addEventListener('click', (e) => {
        e.preventDefault();
        if (typeof window.gocConfirmWelcome === 'function') window.gocConfirmWelcome(true);
        else this.confirmStart({ fullscreen: true });
      });
      this.dom.startWindowedBtn?.addEventListener('click', (e) => {
        e.preventDefault();
        if (typeof window.gocConfirmWelcome === 'function') window.gocConfirmWelcome(false);
        else this.confirmStart({ fullscreen: false });
      });

      this.dom.marchBtn?.addEventListener('click', () => this.beginActBattle());
      this.dom.playAgainBtn?.addEventListener('click', () => this.restart());
      this.dom.armorBtn?.addEventListener('click', () => this.toggleFullscreenArmor());
      this.dom.codexBtn?.addEventListener('click', () => this.openCodex());
      this.dom.closeCodexBtn?.addEventListener('click', () => this.closeCodex());
      this.dom.sellswordBtn?.addEventListener('click', () => this.callSellswords());
      this.dom.tutorialOkBtn?.addEventListener('click', () => this.closeTutorial());
      this.dom.audioBtn?.addEventListener('click', () => {
        const muted = window.soundEngine.toggleMute();
        this.dom.audioBtn.textContent = muted ? 'Audio Muted' : 'Audio';
        window.soundEngine.playClick();
      });
      this.dom.osBtn?.addEventListener('click', () => {
        this.currentOS = this.currentOS === 'mac' ? 'windows' : 'mac';
        this.updateOSUI();
        this.renderCodex();
        this.renderThreats();
        window.soundEngine.playClick();
      });

      document.addEventListener('fullscreenchange', async () => {
        if (!document.fullscreenElement) {
          this.releaseKeyboardLock();
          this.updateArmorButtonUI(false);
        } else {
          if (!this.keyboardLockActive && !this._armorToggleInFlight) {
            await this.engageKeyboardLock();
          } else if (this._keyboardLockPromise) {
            await this._keyboardLockPromise;
          }
          this.updateArmorButtonUI(true);
        }
      });

      window.addEventListener('keydown', (e) => this.handleKeyDown(e), { capture: true, passive: false });
      window.addEventListener('keyup', (e) => this.handleKeyUp(e), { capture: true });
      document.addEventListener('visibilitychange', () => {
        if (document.hidden && this.scene === 'battle') this.paused = true;
      });
    }

    updateOSUI() {
      if (this.dom.osBtn) {
        this.dom.osBtn.textContent = this.currentOS === 'mac' ? 'macOS ⌘' : 'Windows';
      }
    }

    showBestPrestige() {
      const best = safeInt(storageGet('goc2_best_prestige'), 0);
      if (this.dom.bestPrestigeLine) {
        this.dom.bestPrestigeLine.textContent = best > 0
          ? `Highest prestige remembered: ${best}`
          : 'The Keep remembers nothing yet.';
      }
    }

    setScene(name) {
      this.scene = name;
      document.body.dataset.scene = name;
      const map = {
        title: this.dom.titleScene,
        house: this.dom.houseScene,
        briefing: this.dom.briefingScene,
        battle: this.dom.battleScene,
        ending: this.dom.endScene
      };
      Object.entries(map).forEach(([key, el]) => {
        if (!el) return;
        const show = key === name;
        el.classList.toggle('show', show);
        el.hidden = !show;
      });
    }

    async gotoHouse({ fullscreen = false, alreadyFullscreenRequested = false } = {}) {
      this.setScene('house');
      window.soundEngine?.startScore?.('title');
      if (fullscreen && !alreadyFullscreenRequested) {
        await this.enterFullscreenArmorFromGesture();
      } else if (fullscreen && document.fullscreenElement) {
        await this.engageKeyboardLock();
        this.updateArmorButtonUI(true);
      }
    }

    renderHouses() {
      const grid = this.dom.houseGrid;
      if (!grid) return;
      grid.innerHTML = HOUSES.map((h, i) => `
        <button type="button" class="house-card" data-house="${h.id}" style="--accent:${h.accent}">
          <span class="pick-key">${i + 1}</span>
          <svg class="house-sigil" viewBox="0 0 64 80" aria-hidden="true">${this.sigilSvg(h)}</svg>
          <span class="seat">${h.seat}</span>
          <strong>${h.name}</strong>
          <span class="words">“${h.words}”</span>
          <span class="blurb">${h.blurb}</span>
        </button>
      `).join('');
      grid.querySelectorAll('.house-card').forEach((btn) => {
        btn.addEventListener('click', () => this.selectHouse(btn.dataset.house));
      });
    }

    sigilSvg(house) {
      const c = house.accent;
      if (house.sigil === 'elk') {
        return `<g fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round">
          <path d="M18 18 L26 30 L20 12 M46 18 L38 30 L44 12"/>
          <path d="M22 22 L16 8 M42 22 L48 8"/>
        </g>
        <ellipse cx="32" cy="42" rx="10" ry="12" fill="${c}"/>
        <path d="M24 52 L20 72 M40 52 L44 72 M28 58 L36 58" stroke="${c}" stroke-width="3" fill="none"/>`;
      }
      if (house.sigil === 'stag') {
        return `<path d="M32 28 L38 40 H50 L42 48 L48 72 H16 L22 48 L14 40 H26 Z" fill="${c}"/>
        <path d="M20 14 L28 32 M44 14 L36 32 M16 8 L22 22 M48 8 L42 22" stroke="${c}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
      }
      if (house.sigil === 'kraken') {
        return `<ellipse cx="32" cy="20" rx="13" ry="9" fill="${c}"/>
        <path d="M20 26 C10 38 8 64 18 72 M26 28 C20 46 16 74 24 76 M32 30 C32 50 32 76 32 76 M38 28 C44 46 48 74 40 76 M44 26 C54 38 56 64 46 72" stroke="${c}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
      }
      return `<path d="M10 58 C14 36 28 30 38 42 C48 28 60 36 54 52 C50 64 36 74 24 66 C14 72 8 66 10 58Z" fill="${c}"/>
        <path d="M50 34 C60 18 70 28 62 40" stroke="${c}" stroke-width="3" fill="none" stroke-linecap="round"/>
        <circle cx="24" cy="48" r="2" fill="#1a0a04"/>`;
    }

    selectHouse(id) {
      this.house = getHouse(id);
      document.body.dataset.house = this.house.id;
      this.maxHearts = this.house.bonus.hearts;
      this.hearts = this.maxHearts;
      this.sellswords = this.house.bonus.sellswords;
      this.prestige = 0;
      this.combo = 0;
      this.actIndex = 0;
      this.keep.setHouse(this.house);
      this.keep.restore();
      window.soundEngine?.playHorn?.();
      this.openBriefing();
    }

    openBriefing() {
      const act = ACTS[this.actIndex];
      if (!act) {
        this.endGame(true);
        return;
      }
      this.setScene('briefing');
      this.dom.letterKicker.textContent = act.kicker;
      this.dom.letterTitle.textContent = act.title;
      this.dom.letterPlace.textContent = act.place;
      this.dom.letterBody.textContent = act.letter;
      if (this.dom.waxSeal) this.dom.waxSeal.style.background = this.house?.accent || '#c23b4a';
      window.soundEngine?.startScore?.('briefing');
      window.soundEngine?.playClick?.();
    }

    beginActBattle() {
      const first = this.actIndex === 0 && this.waveIndex === 0 && !storageGet('goc2_tutorial_seen');
      this.setScene('battle');
      this.waveIndex = 0;
      this.keep.setAct(this.actIndex);
      this.keep.clearThreats();
      this.updateHud();
      window.soundEngine?.startScore?.(this.actIndex >= 6 ? 'boss' : 'battle');
      window.soundEngine?.playHorn?.();
      if (first) {
        this.openTutorial();
      } else {
        this.startWave();
      }
    }

    openTutorial() {
      this.paused = true;
      this.dom.tutorialModal.hidden = false;
      this.dom.tutorialModal.classList.add('show');
    }

    closeTutorial() {
      storageSet('goc2_tutorial_seen', '1');
      this.dom.tutorialModal.classList.remove('show');
      this.dom.tutorialModal.hidden = true;
      this.paused = false;
      window.soundEngine?.playClick?.();
      this.startWave();
    }

    startWave() {
      const act = ACTS[this.actIndex];
      const wave = act.waves[this.waveIndex];
      if (!wave) {
        this.completeAct();
        return;
      }
      this.clearThreats();
      const pool = shuffle(ritesForAct(act));
      const n = Math.min(wave.count, pool.length);
      const timeMul = this.house?.bonus.threatTime || 1;
      for (let i = 0; i < n; i++) {
        this.spawnThreat(pool[i], wave, timeMul);
      }
      this.updateHud();
      this.renderThreats();
      this.toast(`${act.title} — wave ${this.waveIndex + 1} of ${act.waves.length}`, 'ok');
      this._lastTick = performance.now();
      this.stopLoop();
      this._raf = requestAnimationFrame((t) => this.loop(t));
    }

    spawnThreat(rite, wave, timeMul) {
      const enemy = ENEMY_HOUSES[(this.uid + this.actIndex) % ENEMY_HOUSES.length];
      const seconds = (wave.seconds || 10) * timeMul;
      const threat = {
        uid: 't' + this.uid++,
        rite,
        enemy,
        showKeys: !!wave.showKeys,
        duration: seconds * 1000,
        remaining: seconds * 1000,
        tower: this.threats.length % 5
      };
      this.threats.push(threat);
      this.keep.attachThreat(threat);
    }

    clearThreats() {
      this.threats = [];
      this.keep.clearThreats();
      if (this.dom.threatDock) this.dom.threatDock.replaceChildren();
    }

    loop(now) {
      this._raf = requestAnimationFrame((t) => this.loop(t));
      const dt = Math.min(100, now - (this._lastTick || now));
      this._lastTick = now;
      if (this.scene !== 'battle' || this.paused || this.dom.codexModal.classList.contains('show')) return;
      if (this.dom.tutorialModal.classList.contains('show')) return;

      let breached = [];
      this.threats.forEach((th) => {
        th.remaining -= dt;
        if (th.remaining <= 0) breached.push(th);
      });
      this.updateTimers();
      breached.forEach((th) => this.breachThreat(th));
    }

    stopLoop() {
      if (this._raf) cancelAnimationFrame(this._raf);
      this._raf = 0;
    }

    updateTimers() {
      this.threats.forEach((th) => {
        const card = this.dom.threatDock?.querySelector(`[data-uid="${th.uid}"]`);
        if (!card) return;
        const bar = card.querySelector('.timer-track i');
        const pct = Math.max(0, th.remaining / th.duration);
        if (bar) bar.style.transform = `scaleX(${pct})`;
        card.classList.toggle('is-urgent', pct < 0.28);
      });
    }

    renderThreats() {
      const dock = this.dom.threatDock;
      if (!dock) return;
      dock.innerHTML = this.threats.map((th) => {
        const keys = th.showKeys
          ? `<div class="keycaps">${keycapsHtml(th.rite, this.currentOS)}</div>`
          : `<div class="keycaps"><span class="keycap">${th.rite.riteName}</span></div>`;
        return `
          <article class="threat-card" data-uid="${th.uid}" style="--banner:${th.enemy.tint}">
            <header>
              <span>${th.enemy.name}</span>
              <span>${th.rite.actionName}</span>
            </header>
            <h3>${th.rite.threatTitle}</h3>
            <p>${th.rite.threatLore}</p>
            <div class="timer-track"><i></i></div>
            ${keys}
          </article>
        `;
      }).join('');
      dock.querySelectorAll('.interactive-keycap').forEach((cap) => {
        cap.addEventListener('click', () => {
          const id = cap.dataset.cast;
          const rite = RITES.find((r) => r.id === id);
          if (rite) this.castRite(rite, { fromClick: true });
        });
      });
    }

    updateHud() {
      const act = ACTS[this.actIndex];
      if (this.dom.hudHouseName) this.dom.hudHouseName.textContent = this.house?.name || '';
      if (this.dom.hudHouseWords) this.dom.hudHouseWords.textContent = this.house?.words || '';
      if (this.dom.hudSigil) this.dom.hudSigil.style.background = this.house?.accent || 'var(--gold)';
      if (this.dom.hudActKicker) this.dom.hudActKicker.textContent = act?.kicker || '';
      if (this.dom.hudActTitle) this.dom.hudActTitle.textContent = act?.title || '';
      if (this.dom.hudWave) this.dom.hudWave.textContent = `Wave ${this.waveIndex + 1} / ${act?.waves.length || 1}`;
      if (this.dom.hudPrestige) this.dom.hudPrestige.textContent = String(this.prestige);
      if (this.dom.hudComboValue) this.dom.hudComboValue.textContent = `${this.combo}×`;
      if (this.dom.hudCombo) this.dom.hudCombo.dataset.combo = String(Math.min(5, this.combo));
      if (this.dom.sellswordCount) this.dom.sellswordCount.textContent = String(this.sellswords);
      if (this.dom.winterFill) {
        const pct = ((this.actIndex + (this.waveIndex / Math.max(1, act?.waves.length || 1))) / ACTS.length) * 100;
        this.dom.winterFill.style.width = `${Math.min(100, pct)}%`;
      }
      if (this.dom.hudCrowns) {
        this.dom.hudCrowns.innerHTML = Array.from({ length: this.maxHearts }, (_, i) =>
          `<span class="crown ${i < this.hearts ? 'lit' : ''}" title="Crown"></span>`
        ).join('');
      }
      this.keep.setHearts(this.hearts, this.maxHearts);
    }

    toast(text, kind) {
      const el = this.dom.battleToast;
      if (!el) return;
      el.hidden = false;
      el.textContent = text;
      el.className = 'battle-toast' + (kind ? ` is-${kind}` : '');
      clearTimeout(this._toastTimer);
      this._toastTimer = setTimeout(() => { el.hidden = true; }, 2800);
    }

    handleKeyDown(event) {
      const key = event.key || '';
      const code = event.code || '';

      if (this.dom.titleScene?.classList.contains('show') && !this._welcomeConfirmed) {
        if (isConfirmKey(event)) {
          event.preventDefault();
          event.stopPropagation();
          this.confirmStart({ fullscreen: true });
          return;
        }
        if (isCancelKey(event)) {
          event.preventDefault();
          this.confirmStart({ fullscreen: false });
          return;
        }
        return;
      }

      if (this.dom.tutorialModal.classList.contains('show')) {
        if (isConfirmKey(event) || isCancelKey(event)) {
          event.preventDefault();
          this.closeTutorial();
        }
        return;
      }

      if (this.dom.codexModal.classList.contains('show')) {
        if (isCancelKey(event)) {
          event.preventDefault();
          this.closeCodex();
        }
        return;
      }

      if (this.scene === 'house') {
        const n = Number(key);
        if (n >= 1 && n <= HOUSES.length) {
          event.preventDefault();
          this.selectHouse(HOUSES[n - 1].id);
        }
        return;
      }

      if (this.scene === 'briefing') {
        if (isConfirmKey(event)) {
          event.preventDefault();
          this.beginActBattle();
        }
        return;
      }

      if (this.scene === 'ending') {
        if (isConfirmKey(event)) {
          event.preventDefault();
          this.restart();
        }
        return;
      }

      if (this.scene !== 'battle') return;

      const isModifierPressed = event.ctrlKey || event.metaKey || event.altKey;
      const isTrainerFunctionKey =
        ['F5', 'F11', 'F12'].includes(key) || ['F5', 'F11', 'F12'].includes(code);
      const keyLower = key.toLowerCase();

      if (isModifierPressed && (RESTRICTED_SHORTCUT_KEYS.has(keyLower) || RESTRICTED_SHORTCUT_CODES.has(code))) {
        try {
          event.preventDefault();
          event.stopPropagation();
          event.stopImmediatePropagation();
        } catch (_) { /* ignore */ }
        if ((keyLower === 'w' || code === 'KeyW') && !this.keyboardLockActive) {
          this.toast('Don the Crown before Ctrl+W — Chrome may close this real tab.', 'error');
        }
      }
      if (isTrainerFunctionKey) {
        try {
          event.preventDefault();
          event.stopPropagation();
          if (this.keyboardLockActive) event.stopImmediatePropagation();
        } catch (_) { /* ignore */ }
      }

      this.highlightKeycaps(event, true);

      const matched = findMatchingRite(event, this.currentOS, RITES);
      if (matched) {
        try {
          event.preventDefault();
          event.stopPropagation();
          event.stopImmediatePropagation();
        } catch (_) { /* ignore */ }
        this.castRite(matched);
        return;
      }

      if (
        (isModifierPressed || isTrainerFunctionKey) &&
        key !== 'Control' && key !== 'Meta' && key !== 'Shift' && key !== 'Alt'
      ) {
        this.miss('That rite is not hanging on the wall.');
      }
    }

    handleKeyUp(event) {
      this.highlightKeycaps(event, false);
    }

    highlightKeycaps(event, isDown) {
      const keycaps = this.dom.threatDock?.querySelectorAll('.keycap') || [];
      keycaps.forEach((cap) => {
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
        if (match) cap.classList.toggle('active-press', isDown);
        else if (!isDown) cap.classList.remove('active-press');
      });
    }

    castRite(rite, { fromClick = false } = {}) {
      if (this.scene !== 'battle' || this.paused) return;
      if (RESERVED_RITE_IDS.has(rite.id) && !this.keyboardLockActive && !fromClick) {
        this.toast('Don the Crown (Fullscreen Armor) to cast this reserved rite — or click the keys / Call Sellswords.', 'error');
      }
      const idx = this.threats.findIndex((th) => th.rite.id === rite.id);
      if (idx < 0) {
        this.miss(`No ${rite.riteName} hangs on the Keep.`);
        return;
      }
      const threat = this.threats[idx];
      this.threats.splice(idx, 1);
      this.keep.resolveThreat(threat.uid, 'cast');
      const card = this.dom.threatDock?.querySelector(`[data-uid="${threat.uid}"]`);
      if (card) {
        card.classList.add('is-gone');
        setTimeout(() => card.remove(), 280);
      }

      this.combo += 1;
      const timeBonus = Math.round((threat.remaining / threat.duration) * 40);
      const comboMult = this.house?.bonus.comboMult || 1;
      const gained = Math.round((80 + timeBonus + (this.combo - 1) * 12) * comboMult);
      this.prestige += gained;
      if (this.combo >= 3 && typeof window.soundEngine.playComboStrike === 'function') {
        window.soundEngine.playComboStrike(this.combo);
      } else {
        window.soundEngine.playSwordClash();
      }
      this.toast(`${rite.riteName} — +${gained} prestige${this.combo > 1 ? ` · ${this.combo}× council` : ''}`, 'ok');
      this.updateHud();

      if (this.threats.length === 0) {
        this.waveIndex += 1;
        setTimeout(() => {
          if (this.scene === 'battle') this.startWave();
        }, 650);
      }
    }

    miss(reason) {
      this.combo = 0;
      window.soundEngine?.playShieldThud?.();
      this.keep.flashBlood();
      this.toast(reason || 'The rite fails.', 'error');
      this.updateHud();
    }

    breachThreat(threat) {
      this.threats = this.threats.filter((t) => t.uid !== threat.uid);
      this.keep.resolveThreat(threat.uid, 'breach');
      const card = this.dom.threatDock?.querySelector(`[data-uid="${threat.uid}"]`);
      if (card) {
        card.classList.add('is-gone');
        setTimeout(() => card.remove(), 280);
      }
      this.combo = 0;
      this.hearts -= 1;
      window.soundEngine?.playStreakWarning?.();
      this.keep.flashBlood();
      this.toast(`${threat.rite.threatTitle} — the wall is breached. A crown falls.`, 'error');
      this.updateHud();
      if (this.hearts <= 0) {
        this.endGame(false);
        return;
      }
      if (this.threats.length === 0) {
        this.waveIndex += 1;
        setTimeout(() => {
          if (this.scene === 'battle') this.startWave();
        }, 700);
      }
    }

    callSellswords() {
      if (this.scene !== 'battle') return;
      if (this.sellswords <= 0) {
        this.toast('No contracts left. Goldmere would have brought more.', 'error');
        return;
      }
      if (!this.threats.length) return;
      this.sellswords -= 1;
      const oldest = this.threats.slice().sort((a, b) => a.remaining - b.remaining)[0];
      window.soundEngine?.playMagicChime?.();
      this.toast('Sellswords take the wall.', 'ok');
      this.castRite(oldest.rite, { fromClick: true });
      this.updateHud();
    }

    completeAct() {
      this.stopLoop();
      this.clearThreats();
      this.prestige += 200;
      this.actIndex += 1;
      this.updateHud();
      window.soundEngine?.playRankUpFanfare?.();
      if (this.actIndex >= ACTS.length) {
        this.endGame(true);
        return;
      }
      this.toast('The realm holds. A raven for the next march.', 'ok');
      setTimeout(() => this.openBriefing(), 700);
    }

    endGame(won) {
      this.stopLoop();
      this.clearThreats();
      this.setScene('ending');
      const best = safeInt(storageGet('goc2_best_prestige'), 0);
      if (this.prestige > best) storageSet('goc2_best_prestige', String(this.prestige));
      this.dom.endScene.classList.toggle('win', won);
      this.dom.endScene.classList.toggle('lose', !won);
      this.dom.endPrestige.textContent = String(this.prestige);
      if (won) {
        this.keep.setClaimed(true);
        window.soundEngine?.startScore?.('victory');
        window.soundEngine?.playRankUpFanfare?.();
        this.dom.endKicker.textContent = 'The Chromed Throne';
        this.dom.endTitle.textContent = 'The Keep is yours';
        this.dom.endBody.textContent =
          `${this.house.name} sits the living crown. Winter still gathers beyond the wall, but the Rites of Rule answered you. When you play the Game of Chromes, you win or you browse with the mouse.`;
      } else {
        this.keep.smash();
        window.soundEngine?.startScore?.('defeat');
        window.soundEngine?.playDeathKnell?.();
        this.dom.endKicker.textContent = 'Winter keeps the seat';
        this.dom.endTitle.textContent = 'Your house is extinguished';
        this.dom.endBody.textContent =
          'The banners burn. The small council scatters. The Chromed Throne sits empty, and the long night walks the battlements. Rise, if you still have a name.';
      }
    }

    restart() {
      this._welcomeConfirmed = true;
      this.house = null;
      this.actIndex = 0;
      this.waveIndex = 0;
      this.prestige = 0;
      this.combo = 0;
      this.keep.restore();
      document.body.dataset.house = '';
      this.setScene('house');
      window.soundEngine?.startScore?.('title');
      this.showBestPrestige();
    }

    openCodex() {
      this.renderCodex();
      this.paused = true;
      this.dom.codexModal.hidden = false;
      this.dom.codexModal.classList.add('show');
      window.soundEngine?.playClick?.();
    }

    closeCodex() {
      this.dom.codexModal.classList.remove('show');
      this.dom.codexModal.hidden = true;
      this.paused = false;
      this._lastTick = performance.now();
    }

    renderCodex() {
      if (!this.dom.codexList) return;
      const act = ACTS[this.actIndex] || ACTS[0];
      const focus = new Set(ritesForAct(act).map((r) => r.id));
      this.dom.codexList.innerHTML = RITES.map((r) => {
        const req = r.keys[this.currentOS] || r.keys.windows;
        const dim = focus.size && !focus.has(r.id) ? 'style="opacity:0.45"' : '';
        return `<div class="codex-item" ${dim}><div><strong>${r.riteName}</strong><div class="mist">${r.actionName}</div></div><span class="keys">${req.display.join(' + ')}</span></div>`;
      }).join('');
    }

    initSky() {
      const canvas = document.getElementById('skyCanvas');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      let w = canvas.width = window.innerWidth;
      let h = canvas.height = window.innerHeight;
      window.addEventListener('resize', () => {
        w = canvas.width = window.innerWidth;
        h = canvas.height = window.innerHeight;
      });
      const flakes = Array.from({ length: 70 }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 1.8 + 0.4,
        vy: Math.random() * 0.7 + 0.2,
        vx: Math.random() * 0.4 - 0.2,
        a: Math.random() * 0.5 + 0.2
      }));
      const embers = Array.from({ length: 18 }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 2 + 0.6,
        vy: -(Math.random() * 0.8 + 0.2),
        vx: Math.random() * 0.4 - 0.2,
        a: Math.random() * 0.6 + 0.2
      }));
      const tick = () => {
        ctx.clearRect(0, 0, w, h);
        const winter = this.actIndex / 6;
        flakes.forEach((p) => {
          p.y += p.vy;
          p.x += p.vx;
          if (p.y > h) { p.y = -4; p.x = Math.random() * w; }
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(230,238,248,${p.a * (0.35 + winter * 0.65)})`;
          ctx.fill();
        });
        embers.forEach((p) => {
          p.y += p.vy;
          p.x += p.vx;
          p.a -= 0.002;
          if (p.y < 0 || p.a <= 0) {
            p.y = h + 4;
            p.x = Math.random() * w;
            p.a = Math.random() * 0.6 + 0.2;
          }
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(226, 88, 34, ${p.a * (1 - winter * 0.6)})`;
          ctx.fill();
        });
        requestAnimationFrame(tick);
      };
      tick();
    }
  }

  function boot() {
    if (window.app) return;
    try {
      window.app = new GameOfChromes();
      window.app.debugSkipToBoss = function () {
        this.house = this.house || getHouse('emberwyrm');
        document.body.dataset.house = this.house.id;
        this.maxHearts = this.house.bonus.hearts;
        this.hearts = this.maxHearts;
        this.sellswords = 3;
        this.actIndex = ACTS.length - 1;
        this.waveIndex = 0;
        this.keep.setHouse(this.house);
        this.openBriefing();
      }.bind(window.app);
      window.app.debugWin = function () { this.endGame(true); }.bind(window.app);
      window.app.debugLose = function () { this.hearts = 0; this.endGame(false); }.bind(window.app);
      console.info('[A Game of Chromes] app booted', window.__GOC_BUILD__, location.protocol);
    } catch (err) {
      console.error('A Game of Chromes failed to boot:', err);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
