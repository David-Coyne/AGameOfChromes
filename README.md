# A Game of Chromes — The Chromed Throne

*When you play the Game of Chromes, you win or you browse with the mouse.*

A dark-fantasy **siege game** played with real **Google Chrome keyboard shortcuts**. You are a claimant. The Chromed Throne sits empty in the Iron Keep. Rival houses hang threats on your walls. The only language the Keep still obeys is the Rites of Rule — Chrome’s own keys.

This is not a 30-quest shortcut quiz. It is a campaign with houses, winter, timed threats, crowns, and a throne you can lose.

House names, seats, and words are original homage — not licensed saga names.

---

## How to play

1. Open the game in **Google Chrome** (see Run, below).
2. **Don the Crown** (Enter) — Fullscreen + Keyboard Lock — so reserved keys (`Ctrl+W`, `F11`, `F12`, `Ctrl+J`, DevTools family) go to the Keep, not to Chrome. Esc starts windowed (unsafe for `Ctrl+W`).
3. Pick a house (`1`–`4` or click a banner). Each house changes the war:
   - **Frostbane** — four crowns
   - **Goldmere** — three sellsword contracts
   - **Stormwake** — combos pay extra prestige
   - **Emberwyrm** — enemy timers burn slower
4. Read the raven, press **Enter** to march.
5. **Battle:** several threats can live at once. Cast the matching Chrome shortcut for *any* of them before the timer dies. A wrong rite, or a timer that runs out, costs a **crown**. Three gone (four for Frostbane) and winter keeps the seat.
6. Seven acts. Early waves show the keys. Later waves hide them — remember, or open the **Codex** (timers pause). **Call Sellswords** auto-casts the most urgent threat (limited).
7. Sit the Chromed Throne, or rise again.

Windows Chrome rites are the default keymap. Toggle to macOS in the battle bar if you need it.

---

## The seven acts

| Act | Place | Rites |
| :--- | :--- | :--- |
| The War of Tabs | Battlements | Close / new / restore / next / previous tab |
| The Raven Road | High Gate | Omnibox, back, forward, reload, hard reload |
| The Maester’s Tower | Archive | Find, bookmark, print, save, view source |
| The Night Cloak | Undercroft | Incognito, history, downloads, bookmarks bar, clear data |
| The Far Sight | Crow’s Nest | Zoom, fullscreen, jump to tab 1 |
| The Hidden Forge | Beneath the Throne | DevTools, console, inspect, device mode, performance |
| The Chromed Throne | Great Hall | Every rite, at once, as winter arrives |

---

## Run locally

**Do not double-click `index.html`.** Chrome opens that as `file://`, which breaks Keyboard Lock.

### Windows
Double-click **`run.bat`**, then use the window it opens at `http://localhost:8080/`.

### Any OS
```bash
python -m http.server 8080
```
Open `http://localhost:8080` in Google Chrome.

---

## Architecture

```
AGameOfChromes/
├── index.html       # Scenes: title, house, briefing, battle, ending
├── styles.css       # Night Keep design system
├── audio.js         # Procedural wind, drums, horns, rites
├── shortcuts.js     # Houses, acts, rites, OS key matching
├── keep.js          # Living fortress battlefield
├── app.js           # Campaign loop, Keyboard Lock, siege timers
├── run.bat          # Windows launcher (serve.ps1)
├── serve.ps1        # Local static server, port 8080
├── serve2.ps1       # Alternate server, port 8090
└── README.md
```

Build stamp (DevTools console after a hard refresh): `throne-rewrite-2`.
