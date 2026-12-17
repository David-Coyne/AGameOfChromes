/**
 * The Chromed Keep — living battlefield. Towers are tabs, the hall is the throne room.
 * Not a mock Chrome window: a fortress that answers rites.
 */
(function () {
  'use strict';

  const TOWER_COUNT = 5;

  function svgEl(html) {
    const wrap = document.createElement('div');
    wrap.innerHTML = html.trim();
    return wrap.firstElementChild;
  }

  class ChromedKeep {
    constructor(container) {
      this.container = container;
      this.house = null;
      this.actIndex = 0;
      this.hearts = 3;
      this.maxHearts = 3;
      this.winter = 0;
      this.threats = [];
      this.claimed = false;
      this.cracks = 0;
      this._id = 0;
      this.mount();
    }

    mount() {
      this.container.innerHTML = '';
      this.container.classList.add('keep-root');
      this.stage = document.createElement('div');
      this.stage.className = 'keep-stage';
      this.stage.innerHTML = this._markup();
      this.container.appendChild(this.stage);
      this.bannerLayer = this.stage.querySelector('#keepBanners');
      this.fxLayer = this.stage.querySelector('#keepFx');
    }

    _markup() {
      return `
        <div class="keep-sky" aria-hidden="true">
          <div class="keep-aurora"></div>
          <div class="keep-moon"></div>
          <div class="keep-range keep-range-far"></div>
          <div class="keep-range keep-range-near"></div>
        </div>
        <svg class="keep-svg" viewBox="0 0 1200 640" role="img" aria-label="The Chromed Keep">
          <defs>
            <linearGradient id="stoneGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#3a414c"/>
              <stop offset="55%" stop-color="#1c222b"/>
              <stop offset="100%" stop-color="#0c1016"/>
            </linearGradient>
            <linearGradient id="hallGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#2a1a12"/>
              <stop offset="100%" stop-color="#120c08"/>
            </linearGradient>
            <linearGradient id="goldGlow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#ffe7a0"/>
              <stop offset="100%" stop-color="#c9a227"/>
            </linearGradient>
            <linearGradient id="snowCap" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#f4f7fb" stop-opacity="0.95"/>
              <stop offset="100%" stop-color="#f4f7fb" stop-opacity="0"/>
            </linearGradient>
            <filter id="keepShadow" x="-10%" y="-10%" width="120%" height="130%">
              <feDropShadow dx="0" dy="12" stdDeviation="14" flood-color="#000" flood-opacity="0.55"/>
            </filter>
          </defs>
          <g filter="url(#keepShadow)">
            <!-- curtain wall -->
            <path d="M80 430 L80 520 L1120 520 L1120 430 L1040 400 L160 400 Z" fill="url(#stoneGrad)"/>
            <g class="keep-merlons" fill="#252b34">
              ${Array.from({ length: 18 }, (_, i) => {
                const x = 90 + i * 58;
                return `<rect x="${x}" y="388" width="28" height="22" rx="1"/>`;
              }).join('')}
            </g>
            <!-- five towers -->
            ${this._towers()}
            <!-- great hall -->
            <rect x="390" y="250" width="420" height="250" fill="url(#hallGrad)"/>
            <polygon points="390,250 600,160 810,250" fill="#2e2420"/>
            <rect x="560" y="400" width="80" height="100" fill="#0a0c10"/>
            <path d="M560 400 Q600 360 640 400" fill="#1a140f"/>
            <!-- stained window + throne -->
            <g class="keep-hall-window">
              <path d="M520 300 L520 390 L680 390 L680 300 Q600 250 520 300 Z" fill="#1a2740" id="hallGlass"/>
              <g id="throneGlow" opacity="0.35">
                <rect x="575" y="330" width="50" height="58" rx="4" fill="url(#goldGlow)"/>
                <rect x="585" y="318" width="30" height="18" rx="3" fill="#e8c547"/>
              </g>
            </g>
            <!-- gate house -->
            <rect x="540" y="455" width="120" height="65" fill="#161b22"/>
            <path d="M555 520 L555 475 Q600 445 645 475 L645 520" fill="#07080c"/>
            <text x="600" y="448" text-anchor="middle" fill="#c9a227" font-size="11" font-family="Cinzel, Georgia, serif" letter-spacing="3">THE IRON KEEP</text>
          </g>
          <g id="keepSnowCaps" opacity="0">
            <rect x="80" y="398" width="1040" height="18" fill="url(#snowCap)"/>
          </g>
          <g id="keepCracks" fill="none" stroke="#0a0c10" stroke-width="3" opacity="0"></g>
        </svg>
        <div class="keep-ground">
          <div class="keep-host" id="keepHost"></div>
        </div>
        <div class="keep-banners" id="keepBanners"></div>
        <div class="keep-fx" id="keepFx"></div>
        <div class="keep-vignette"></div>
      `;
    }

    _towers() {
      const xs = [140, 300, 540, 820, 980];
      return xs.map((x, i) => `
        <g class="keep-tower" data-tower="${i}">
          <rect x="${x}" y="210" width="80" height="240" fill="url(#stoneGrad)"/>
          <polygon points="${x-12},210 ${x+40},150 ${x+92},210" fill="#2a313c"/>
          <rect x="${x + 28}" y="250" width="24" height="36" fill="#0d1520"/>
          <rect x="${x + 20}" y="320" width="18" height="28" fill="#0d1520"/>
          <rect x="${x + 44}" y="320" width="18" height="28" fill="#0d1520"/>
          <circle cx="${x + 40}" cy="168" r="6" fill="#c9a227" class="tower-lamp"/>
        </g>
      `).join('');
    }

    setHouse(house) {
      this.house = house;
      this.container.style.setProperty('--house-accent', house?.accent || '#c9a227');
      this.container.style.setProperty('--house-ink', house?.ink || '#f3e6b0');
      this.container.dataset.house = house?.id || '';
    }

    setAct(actIndex) {
      this.actIndex = actIndex;
      this.winter = Math.min(1, actIndex / 6);
      this.container.dataset.act = String(actIndex);
      const snow = this.stage.querySelector('#keepSnowCaps');
      if (snow) snow.setAttribute('opacity', String(this.winter * 0.9));
      this.stage.style.setProperty('--winter', String(this.winter));
    }

    setHearts(hearts, maxHearts) {
      this.hearts = hearts;
      this.maxHearts = maxHearts;
    }

    setClaimed(claimed) {
      this.claimed = claimed;
      const glow = this.stage.querySelector('#throneGlow');
      if (glow) glow.setAttribute('opacity', claimed ? '1' : '0.35');
      this.container.classList.toggle('keep-claimed', !!claimed);
    }

    clearThreats() {
      this.threats = [];
      if (this.bannerLayer) this.bannerLayer.replaceChildren();
      this.stage.querySelectorAll('.keep-tower.is-threatened').forEach((el) => el.classList.remove('is-threatened'));
    }

    attachThreat(threat) {
      const tower = threat.tower ?? (this._id++ % TOWER_COUNT);
      threat.tower = tower;
      this.threats.push(threat);
      const xs = [140, 300, 540, 820, 980];
      const el = document.createElement('div');
      el.className = 'keep-banner';
      el.dataset.threatId = threat.uid;
      el.style.left = `calc(${(xs[tower] + 40) / 1200 * 100}% )`;
      el.style.setProperty('--banner', threat.enemy?.tint || '#c23b4a');
      el.innerHTML = `
        <div class="keep-banner-cloth">
          <span class="keep-banner-house">${this._esc(threat.enemy?.name || 'Rival')}</span>
          <span class="keep-banner-rite">${this._esc(threat.rite.riteName)}</span>
        </div>
        <div class="keep-banner-pole"></div>
      `;
      this.bannerLayer.appendChild(el);
      const towerEl = this.stage.querySelector(`.keep-tower[data-tower="${tower}"]`);
      towerEl?.classList.add('is-threatened');
      return tower;
    }

    resolveThreat(uid, kind = 'cast') {
      const idx = this.threats.findIndex((t) => t.uid === uid);
      if (idx >= 0) this.threats.splice(idx, 1);
      const el = this.bannerLayer?.querySelector(`[data-threat-id="${uid}"]`);
      if (el) {
        el.classList.add(kind === 'breach' ? 'is-breach' : 'is-burn');
        setTimeout(() => el.remove(), 700);
      }
      this.stage.querySelectorAll('.keep-tower').forEach((towerEl) => {
        const t = Number(towerEl.dataset.tower);
        const still = this.threats.some((th) => th.tower === t);
        towerEl.classList.toggle('is-threatened', still);
      });
      if (kind === 'cast') this.flashGold();
      if (kind === 'breach') this.addCrack();
    }

    flashGold() {
      this.container.classList.remove('keep-flash');
      void this.container.offsetWidth;
      this.container.classList.add('keep-flash');
    }

    flashBlood() {
      this.container.classList.remove('keep-wound');
      void this.container.offsetWidth;
      this.container.classList.add('keep-wound');
    }

    addCrack() {
      this.cracks = Math.min(8, this.cracks + 1);
      const g = this.stage.querySelector('#keepCracks');
      if (!g) return;
      g.setAttribute('opacity', '0.85');
      const x = 420 + Math.random() * 360;
      const y = 280 + Math.random() * 160;
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', `M${x} ${y} l${12 + Math.random() * 20} ${30 + Math.random() * 40} l${-8} ${20} l${18} ${24}`);
      g.appendChild(path);
    }

    smash() {
      this.container.classList.add('keep-fallen');
    }

    restore() {
      this.cracks = 0;
      this.claimed = false;
      this.container.classList.remove('keep-fallen', 'keep-claimed', 'keep-wound', 'keep-flash');
      const g = this.stage.querySelector('#keepCracks');
      if (g) {
        g.replaceChildren();
        g.setAttribute('opacity', '0');
      }
      this.clearThreats();
      this.setClaimed(false);
    }

    _esc(s) {
      return String(s).replace(/[&<>"']/g, (c) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
      }[c]));
    }
  }

  window.ChromedKeep = ChromedKeep;
})();
