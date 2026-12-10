# ⚔️ A Game of Chromes

*“When you play the Game of Chromes, you win or you browse with the mouse.”*

A dark, dramatic medieval-fantasy gamified trainer designed to forge muscle memory for essential **Google Chrome keyboard shortcuts** through high-stakes realm quests, interactive DOM browser simulations, and procedural audio fanfares.

---

## 🛡️ Key Features

1. **Medieval Fantasy Aesthetic & Lore**:
   - High-fantasy dark slate UI (`#0a0c10`), royal crimson accents, antique gold trims, and glowing parchment banners.
   - Parody fantasy lore ("Realm of Tabs", "The Iron Browser", "House of the Redirection", "Scroll of History").
   - Animated ambient ember canvas particle system.

2. **Interactive Mock "Iron Browser"**:
   - Fully interactive and simulated Google Chrome client in HTML/CSS/JS.
   - Dynamic tab strip (opening, closing, switching, and resurrecting tabs).
   - Omnibox focus highlighting with animated gold search rings.
   - Star bookmarking animations and floating notifications.
   - Incognito Shadow Realm dark mode switch.
   - Interactive Find-in-page rune highlighter and History chronicle drawer.

3. **Intelligent Shortcut Interception Engine**:
   - Real-time global `keydown` event handling with selective `event.preventDefault()` to ensure browser actions (like closing your real browser tab) are safely trapped and routed to the game simulation.
   - Dynamic OS detection (macOS `⌘ Cmd` vs Windows/Linux `Ctrl`) with one-click manual switcher.
   - Live visual keycap press feedback and combo streaks.

4. **Feudal Progression & Gamification**:
   - **XP & Leveling System**: Earn $+50\text{ XP}$ per strike, plus combo multipliers and critical hit bonuses for rapid success.
   - **12 Feudal Ranks**: Progress from *Noob of the Cursor* up to *Supreme GigaChad Emperor*.
   - **Fire Streak Tracker**: Persistent daily streak tracking stored in `localStorage`.
   - **2 Game Modes**:
     - *Campaign Mode*: 30 progressive quests across 6 Realms.
     - *Trial by Combat*: 60-second rapid-fire survival speedrun.
   - **The Grand Grimoire & War Room**: Complete interactive shortcut library, per-shortcut mastery tracking, and achievement trophies.

5. **Procedural Web Audio Synthesizer**:
   - Zero external MP3/WAV dependencies! Uses the HTML5 Web Audio API to synthesize metallic sword clashes, shield blocks, trumpet rank fanfares, and magical chimes in real-time.

---

## 📜 Included Shortcut Registry (30 Shortcuts Across 6 Realms)

| Realm | Action | macOS Shortcut | Windows / Linux Shortcut |
| :--- | :--- | :--- | :--- |
| **The Iron Tabs** | Close Tab | `⌘ + W` | `Ctrl + W` |
| **The Iron Tabs** | Open New Tab | `⌘ + T` | `Ctrl + T` |
| **The Iron Tabs** | Reopen Closed Tab | `⌘ + ⇧ + T` | `Ctrl + Shift + T` |
| **The Iron Tabs** | Switch to Next Tab | `⌘ + ⌥ + →` or `Ctrl + Tab` | `Ctrl + Tab` |
| **The Iron Tabs** | Switch to Previous Tab | `⌘ + ⌥ + ←` or `Ctrl + Shift + Tab` | `Ctrl + Shift + Tab` |
| **The Navigator's Guild** | Focus Address Bar | `⌘ + L` | `Ctrl + L` |
| **The Navigator's Guild** | Go Back | `⌘ + [` | `Alt + ←` |
| **The Navigator's Guild** | Go Forward | `⌘ + ]` | `Alt + →` |
| **The Navigator's Guild** | Reload Page | `⌘ + R` / `F5` | `Ctrl + R` / `F5` |
| **The Navigator's Guild** | Hard Reload | `⌘ + ⇧ + R` | `Ctrl + Shift + R` |
| **The Arcane Library** | Find in Page | `⌘ + F` | `Ctrl + F` |
| **The Arcane Library** | Bookmark Page | `⌘ + D` | `Ctrl + D` |
| **The Arcane Library** | Print Page | `⌘ + P` | `Ctrl + P` |
| **The Arcane Library** | Save Page | `⌘ + S` | `Ctrl + S` |
| **The Arcane Library** | View Page Source | `⌘ + ⌥ + U` | `Ctrl + U` |
| **The Shadow Realm** | Open Incognito Window | `⌘ + ⇧ + N` | `Ctrl + Shift + N` |
| **The Shadow Realm** | Open History | `⌘ + Y` / `⌘ + H` | `Ctrl + H` |
| **The Shadow Realm** | Open Downloads | `⌘ + ⇧ + J` | `Ctrl + J` |
| **The Shadow Realm** | Toggle Bookmarks Bar | `⌘ + ⇧ + B` | `Ctrl + Shift + B` |
| **The Shadow Realm** | Clear Browsing Data | `⌘ + ⇧ + Delete` | `Ctrl + Shift + Delete` |
| **The Sorcerer's Lens** | Zoom In | `⌘ + +` | `Ctrl + +` |
| **The Sorcerer's Lens** | Zoom Out | `⌘ + −` | `Ctrl + −` |
| **The Sorcerer's Lens** | Reset Zoom | `⌘ + 0` | `Ctrl + 0` |
| **The Sorcerer's Lens** | Toggle Fullscreen | `F11` | `F11` |
| **The Sorcerer's Lens** | Jump to Tab 1 | `⌘ + 1` | `Ctrl + 1` |
| **The Forge of DevTools** | Open DevTools | `F12` / `⌘ + ⌥ + I` | `F12` / `Ctrl + Shift + I` |
| **The Forge of DevTools** | Open Console | `⌘ + ⌥ + J` | `Ctrl + Shift + J` |
| **The Forge of DevTools** | Inspect Element | `⌘ + ⌥ + C` | `Ctrl + Shift + C` |
| **The Forge of DevTools** | Toggle Device Toolbar | `⌘ + ⇧ + M` | `Ctrl + Shift + M` |
| **The Forge of DevTools** | Open Performance Panel | `⌘ + ⇧ + E` | `Ctrl + Shift + E` |

---

## 🚀 How to Run Locally

**Do not double-click `index.html`.** Chrome opens that as `file://`, which breaks script loading / Keyboard Lock. Enter will not start the game reliably.

### Windows (recommended)
Double-click **`run.bat`** in this folder, then use the browser window it opens at `http://localhost:8080/`.

### Manual static server
```bash
# Using Python 3
python -m http.server 8080

# Or using Node.js npx serve
npx serve .

# Or using VS Code Live Server extension
```

Then open `http://localhost:8080` in Google Chrome.

---

## ⚔️ Architecture & File Structure

```
AGameOfChromes/
├── index.html       # Semantic single-page application structure & UI frames
├── styles.css       # High-fantasy design system, animations, gold trims, responsive layout
├── audio.js         # Procedural Web Audio API sound synthesis engine
├── shortcuts.js     # 30-shortcut registry, OS key mapping & matching algorithms
├── browser-sim.js   # Interactive Mock Iron Browser DOM state controller
├── app.js           # Main game loop, XP/rank state machine, Keyboard Lock & stats manager
├── run.bat          # Windows launcher (starts serve.ps1)
├── serve.ps1        # Local static HTTP server on port 8080
├── serve2.ps1       # Alternate local static HTTP server on port 8090
└── README.md        # Documentation and guide
```
