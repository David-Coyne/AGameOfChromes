/**
 * A Game of Chromes — Rites of Rule, houses, campaign acts, and key matching.
 * Chrome shortcuts are the player's skill. Names are original homage, not licensed lore.
 */

function detectOS() {
  const nav = window.navigator;
  const userAgent = (nav.userAgent || '').toLowerCase();
  const platform = (nav.platform || '').toLowerCase();
  const uaDataPlatform = nav.userAgentData?.platform?.toLowerCase?.() || '';
  if (
    uaDataPlatform.includes('mac') ||
    platform.includes('mac') ||
    userAgent.includes('macintosh') ||
    userAgent.includes('mac os')
  ) {
    return 'mac';
  }
  return 'windows';
}

const HOUSES = [
  {
    id: 'frostbane',
    name: 'House Frostbane',
    seat: 'Northwatch',
    words: 'Winter Keeps Its Own',
    blurb: 'Wardens of the ice road. You begin with four crowns instead of three.',
    bonus: { hearts: 4, sellswords: 1, threatTime: 1, comboMult: 1 },
    accent: '#9ec5e8',
    ink: '#d7e7f5',
    sigil: 'elk'
  },
  {
    id: 'goldmere',
    name: 'House Goldmere',
    seat: 'Rockvale',
    words: 'Gold Remembers',
    blurb: 'Lenders of the realm. Three sellsword contracts to auto-cast a rite.',
    bonus: { hearts: 3, sellswords: 3, threatTime: 1, comboMult: 1 },
    accent: '#d4af37',
    ink: '#f3e6b0',
    sigil: 'stag'
  },
  {
    id: 'stormwake',
    name: 'House Stormwake',
    seat: 'Tidehall',
    words: 'Ours Is the Gale',
    blurb: 'Raiders of the blackwater. Combos pay extra prestige.',
    bonus: { hearts: 3, sellswords: 1, threatTime: 1, comboMult: 1.5 },
    accent: '#6ec8b8',
    ink: '#c8f0ea',
    sigil: 'kraken'
  },
  {
    id: 'emberwyrm',
    name: 'House Emberwyrm',
    seat: 'Ashlands',
    words: 'Fire Answers Fire',
    blurb: 'Last of the old flame. Enemy rites burn slower — more time to answer.',
    bonus: { hearts: 3, sellswords: 1, threatTime: 1.28, comboMult: 1 },
    accent: '#e25822',
    ink: '#ffd0b0',
    sigil: 'wyrm'
  }
];

const ENEMY_HOUSES = [
  { id: 'vex', name: 'House Vex', tint: '#c23b4a' },
  { id: 'hollow', name: 'House Hollow', tint: '#7a6b8a' },
  { id: 'cinder', name: 'House Cinder', tint: '#c45c26' },
  { id: 'pale', name: 'The Pale Host', tint: '#8aa0b8' },
  { id: 'rook', name: 'House Rook', tint: '#4a5d4a' },
  { id: 'night', name: 'The Night Host', tint: '#6b7cff' }
];

const RITES = [
  {
    id: 'close_tab',
    riteName: 'Banish Tab',
    actionName: 'Close Tab',
    threatTitle: 'Spy Tab Nested',
    threatLore: 'A rival nest has opened inside the Keep. Cut it out before it lays eggs.',
    category: 'Tabs',
    keys: {
      mac: { display: ['⌘', 'W'], meta: true, ctrl: false, shift: false, alt: false, key: 'w' },
      windows: { display: ['Ctrl', 'W'], meta: false, ctrl: true, shift: false, alt: false, key: 'w' }
    },
    hint: 'Ctrl + W (Cmd + W)',
    reserved: true
  },
  {
    id: 'new_tab',
    riteName: 'Open War Tab',
    actionName: 'Open New Tab',
    threatTitle: 'Council Needs a Chamber',
    threatLore: 'The small council has no room to sit. Raise a fresh tab-chamber.',
    category: 'Tabs',
    keys: {
      mac: { display: ['⌘', 'T'], meta: true, ctrl: false, shift: false, alt: false, key: 't' },
      windows: { display: ['Ctrl', 'T'], meta: false, ctrl: true, shift: false, alt: false, key: 't' }
    },
    hint: 'Ctrl + T (Cmd + T)'
  },
  {
    id: 'reopen_closed_tab',
    riteName: 'Resurrect Tab',
    actionName: 'Reopen Closed Tab',
    threatTitle: 'A Banner Was Burned Too Soon',
    threatLore: 'You dismissed an ally. Call the lost tab back from the ash.',
    category: 'Tabs',
    keys: {
      mac: { display: ['⌘', '⇧', 'T'], meta: true, ctrl: false, shift: true, alt: false, key: 't' },
      windows: { display: ['Ctrl', 'Shift', 'T'], meta: false, ctrl: true, shift: true, alt: false, key: 't' }
    },
    hint: 'Ctrl + Shift + T'
  },
  {
    id: 'next_tab',
    riteName: 'Advance Focus',
    actionName: 'Next Tab',
    threatTitle: 'The Watch Must Wheel Right',
    threatLore: 'The next battlement is under-manned. Shift the watch along the wall.',
    category: 'Tabs',
    keys: {
      mac: { display: ['⌘', '⌥', '→'], meta: true, ctrl: false, shift: false, alt: true, key: 'arrowright' },
      windows: { display: ['Ctrl', 'Tab'], meta: false, ctrl: true, shift: false, alt: false, key: 'tab' }
    },
    hint: 'Ctrl + Tab (Mac: Cmd + Option + Right)'
  },
  {
    id: 'prev_tab',
    riteName: 'Fall Back',
    actionName: 'Previous Tab',
    threatTitle: 'Flank on the Left Wall',
    threatLore: 'The previous citadel is screaming. Wheel the watch backward.',
    category: 'Tabs',
    keys: {
      mac: { display: ['⌘', '⌥', '←'], meta: true, ctrl: false, shift: false, alt: true, key: 'arrowleft' },
      windows: { display: ['Ctrl', 'Shift', 'Tab'], meta: false, ctrl: true, shift: true, alt: false, key: 'tab' }
    },
    hint: 'Ctrl + Shift + Tab'
  },
  {
    id: 'focus_address_bar',
    riteName: 'Light the Gate',
    actionName: 'Focus Address Bar',
    threatTitle: 'The Gate Is Dark',
    threatLore: 'No raven can land. Illuminate the omnibox-spire.',
    category: 'Road',
    keys: {
      mac: { display: ['⌘', 'L'], meta: true, ctrl: false, shift: false, alt: false, key: 'l' },
      windows: { display: ['Ctrl', 'L'], meta: false, ctrl: true, shift: false, alt: false, key: 'l' }
    },
    hint: 'Ctrl + L (Cmd + L)'
  },
  {
    id: 'go_back',
    riteName: 'Retreat a Page',
    actionName: 'Go Back',
    threatTitle: 'Ambush Ahead',
    threatLore: 'The road is poisoned. Fall back to the last safe page.',
    category: 'Road',
    keys: {
      mac: { display: ['⌘', '['], meta: true, ctrl: false, shift: false, alt: false, key: '[' },
      windows: { display: ['Alt', '←'], meta: false, ctrl: false, shift: false, alt: true, key: 'arrowleft' }
    },
    hint: 'Alt + Left (Cmd + [)'
  },
  {
    id: 'go_forward',
    riteName: 'Press On',
    actionName: 'Go Forward',
    threatTitle: 'The Host Falters',
    threatLore: 'Cowards would camp. Charge the next page.',
    category: 'Road',
    keys: {
      mac: { display: ['⌘', ']'], meta: true, ctrl: false, shift: false, alt: false, key: ']' },
      windows: { display: ['Alt', '→'], meta: false, ctrl: false, shift: false, alt: true, key: 'arrowright' }
    },
    hint: 'Alt + Right (Cmd + ])'
  },
  {
    id: 'reload_page',
    riteName: 'Rally Reload',
    actionName: 'Reload Page',
    threatTitle: 'The Page Rots',
    threatLore: 'Corruption crawls the stones. Cast the sacred reload.',
    category: 'Road',
    keys: {
      mac: { display: ['⌘', 'R'], meta: true, ctrl: false, shift: false, alt: false, key: 'r' },
      windows: { display: ['Ctrl', 'R'], meta: false, ctrl: true, shift: false, alt: false, key: 'r' }
    },
    hint: 'Ctrl + R or F5'
  },
  {
    id: 'hard_reload',
    riteName: 'Purge Cache',
    actionName: 'Hard Reload',
    threatTitle: 'Poison in the Stores',
    threatLore: 'Even the grain is spoiled. Burn the cache and reload from the source.',
    category: 'Road',
    keys: {
      mac: { display: ['⌘', '⇧', 'R'], meta: true, ctrl: false, shift: true, alt: false, key: 'r' },
      windows: { display: ['Ctrl', 'Shift', 'R'], meta: false, ctrl: true, shift: true, alt: false, key: 'r' }
    },
    hint: 'Ctrl + Shift + R'
  },
  {
    id: 'find_on_page',
    riteName: 'Scry the Page',
    actionName: 'Find in Page',
    threatTitle: 'A Cipher in the Stones',
    threatLore: 'The maesters hid a name. Open the scrying bar and hunt it.',
    category: 'Tower',
    keys: {
      mac: { display: ['⌘', 'F'], meta: true, ctrl: false, shift: false, alt: false, key: 'f' },
      windows: { display: ['Ctrl', 'F'], meta: false, ctrl: true, shift: false, alt: false, key: 'f' }
    },
    hint: 'Ctrl + F (Cmd + F)'
  },
  {
    id: 'bookmark_page',
    riteName: 'Star the Page',
    actionName: 'Bookmark Page',
    threatTitle: 'A Pact Must Be Sealed',
    threatLore: 'Mark this sanctuary with gold before it vanishes.',
    category: 'Tower',
    keys: {
      mac: { display: ['⌘', 'D'], meta: true, ctrl: false, shift: false, alt: false, key: 'd' },
      windows: { display: ['Ctrl', 'D'], meta: false, ctrl: true, shift: false, alt: false, key: 'd' }
    },
    hint: 'Ctrl + D (Cmd + D)'
  },
  {
    id: 'print_page',
    riteName: 'Press to Parchment',
    actionName: 'Print Page',
    threatTitle: 'The Record Must Survive',
    threatLore: 'Ink a physical copy. Memory is a liar; parchment is not.',
    category: 'Tower',
    keys: {
      mac: { display: ['⌘', 'P'], meta: true, ctrl: false, shift: false, alt: false, key: 'p' },
      windows: { display: ['Ctrl', 'P'], meta: false, ctrl: true, shift: false, alt: false, key: 'p' }
    },
    hint: 'Ctrl + P (Cmd + P)'
  },
  {
    id: 'save_page',
    riteName: 'Engrave Locally',
    actionName: 'Save Page',
    threatTitle: 'The Archive Demands Tribute',
    threatLore: 'Carve this page into the local vault.',
    category: 'Tower',
    keys: {
      mac: { display: ['⌘', 'S'], meta: true, ctrl: false, shift: false, alt: false, key: 's' },
      windows: { display: ['Ctrl', 'S'], meta: false, ctrl: true, shift: false, alt: false, key: 's' }
    },
    hint: 'Ctrl + S (Cmd + S)'
  },
  {
    id: 'view_source',
    riteName: 'Peer Behind the Veil',
    actionName: 'View Page Source',
    threatTitle: 'Something Writes Beneath',
    threatLore: 'Look at the raw bones of the page. The traitor is in the markup.',
    category: 'Tower',
    keys: {
      mac: { display: ['⌘', '⌥', 'U'], meta: true, ctrl: false, shift: false, alt: true, key: 'u' },
      windows: { display: ['Ctrl', 'U'], meta: false, ctrl: true, shift: false, alt: false, key: 'u' }
    },
    hint: 'Ctrl + U (Cmd + Option + U)'
  },
  {
    id: 'incognito_realm',
    riteName: 'Don the Night Cloak',
    actionName: 'Open Incognito',
    threatTitle: 'Eyes on the Chronicle',
    threatLore: 'Spies read your history. Open a cloaked window.',
    category: 'Shadow',
    keys: {
      mac: { display: ['⌘', '⇧', 'N'], meta: true, ctrl: false, shift: true, alt: false, key: 'n' },
      windows: { display: ['Ctrl', 'Shift', 'N'], meta: false, ctrl: true, shift: true, alt: false, key: 'n' }
    },
    hint: 'Ctrl + Shift + N'
  },
  {
    id: 'history_scroll',
    riteName: 'Unroll the Chronicle',
    actionName: 'Open History',
    threatTitle: 'A Ghost in Yesterday',
    threatLore: 'Someone walked these halls before. Open the chronicle and name them.',
    category: 'Shadow',
    keys: {
      mac: { display: ['⌘', 'Y'], meta: true, ctrl: false, shift: false, alt: false, key: 'y' },
      windows: { display: ['Ctrl', 'H'], meta: false, ctrl: true, shift: false, alt: false, key: 'h' }
    },
    hint: 'Ctrl + H (Mac: Cmd + Y)'
  },
  {
    id: 'open_downloads',
    riteName: 'Open the Vault',
    actionName: 'Open Downloads',
    threatTitle: 'Plunder Uncounted',
    threatLore: 'The treasure vault is unguarded. Inspect the loot.',
    category: 'Shadow',
    keys: {
      mac: { display: ['⌘', '⇧', 'J'], meta: true, ctrl: false, shift: true, alt: false, key: 'j' },
      windows: { display: ['Ctrl', 'J'], meta: false, ctrl: true, shift: false, alt: false, key: 'j' }
    },
    hint: 'Ctrl + J (Mac: Cmd + Shift + J)',
    reserved: true
  },
  {
    id: 'toggle_bookmarks_bar',
    riteName: 'Raise the Favourites Wall',
    actionName: 'Toggle Bookmarks Bar',
    threatTitle: 'The Wall of Stars Is Down',
    threatLore: 'Show or hide the sacred toolbar of bound realms.',
    category: 'Shadow',
    keys: {
      mac: { display: ['⌘', '⇧', 'B'], meta: true, ctrl: false, shift: true, alt: false, key: 'b' },
      windows: { display: ['Ctrl', 'Shift', 'B'], meta: false, ctrl: true, shift: true, alt: false, key: 'b' }
    },
    hint: 'Ctrl + Shift + B'
  },
  {
    id: 'clear_browsing_data',
    riteName: 'Salt the Chronicle',
    actionName: 'Clear Browsing Data',
    threatTitle: 'Evidence Must Burn',
    threatLore: 'Purge the trail. Let the Pale Host find only snow.',
    category: 'Shadow',
    keys: {
      mac: { display: ['⌘', '⇧', 'Delete'], meta: true, ctrl: false, shift: true, alt: false, key: 'delete' },
      windows: { display: ['Ctrl', 'Shift', 'Delete'], meta: false, ctrl: true, shift: true, alt: false, key: 'delete' }
    },
    hint: 'Ctrl + Shift + Delete'
  },
  {
    id: 'zoom_in',
    riteName: 'Draw the Far Sight In',
    actionName: 'Zoom In',
    threatTitle: 'A Signal on the Ridge',
    threatLore: 'Magnify. There is a banner too far for naked eyes.',
    category: 'Sight',
    keys: {
      mac: { display: ['⌘', '+'], meta: true, ctrl: false, shift: false, alt: false, key: ['+', '='] },
      windows: { display: ['Ctrl', '+'], meta: false, ctrl: true, shift: false, alt: false, key: ['+', '='] }
    },
    hint: 'Ctrl + Plus'
  },
  {
    id: 'zoom_out',
    riteName: 'Widen the Sight',
    actionName: 'Zoom Out',
    threatTitle: 'Tunnel Vision',
    threatLore: 'You are staring at a pebble. Pull back and see the host.',
    category: 'Sight',
    keys: {
      mac: { display: ['⌘', '−'], meta: true, ctrl: false, shift: false, alt: false, key: ['-', '_'] },
      windows: { display: ['Ctrl', '−'], meta: false, ctrl: true, shift: false, alt: false, key: ['-', '_'] }
    },
    hint: 'Ctrl + Minus'
  },
  {
    id: 'reset_zoom',
    riteName: 'Restore Measure',
    actionName: 'Reset Zoom',
    threatTitle: 'The World Is Warped',
    threatLore: 'Return the Keep to true scale.',
    category: 'Sight',
    keys: {
      mac: { display: ['⌘', '0'], meta: true, ctrl: false, shift: false, alt: false, key: '0' },
      windows: { display: ['Ctrl', '0'], meta: false, ctrl: true, shift: false, alt: false, key: '0' }
    },
    hint: 'Ctrl + 0'
  },
  {
    id: 'fullscreen_toggle',
    riteName: 'Fill the Sky',
    actionName: 'Toggle Fullscreen',
    threatTitle: 'The Hall Is Too Small',
    threatLore: 'Expand the realm until the walls forget they exist.',
    category: 'Sight',
    keys: {
      mac: { display: ['F11'], meta: false, ctrl: false, shift: false, alt: false, key: 'f11' },
      windows: { display: ['F11'], meta: false, ctrl: false, shift: false, alt: false, key: 'f11' }
    },
    hint: 'F11 (needs Fullscreen Armor)',
    reserved: true
  },
  {
    id: 'jump_to_tab',
    riteName: 'Teleport to First Citadel',
    actionName: 'Jump to Tab 1',
    threatTitle: 'The First Tower Calls',
    threatLore: 'Skip the long walk. Appear on the first battlement.',
    category: 'Sight',
    keys: {
      mac: { display: ['⌘', '1'], meta: true, ctrl: false, shift: false, alt: false, key: '1' },
      windows: { display: ['Ctrl', '1'], meta: false, ctrl: true, shift: false, alt: false, key: '1' }
    },
    hint: 'Ctrl + 1'
  },
  {
    id: 'open_devtools',
    riteName: 'Open the Hidden Forge',
    actionName: 'Open DevTools',
    threatTitle: 'The Engine Is Silent',
    threatLore: 'Summon the forge. Inspect the fabric of the web.',
    category: 'Forge',
    keys: {
      mac: { display: ['F12'], meta: false, ctrl: false, shift: false, alt: false, key: 'f12' },
      windows: { display: ['F12'], meta: false, ctrl: false, shift: false, alt: false, key: 'f12' }
    },
    hint: 'F12 or Ctrl + Shift + I (needs Armor for F12)',
    reserved: true
  },
  {
    id: 'open_console',
    riteName: 'Speak to the Engine',
    actionName: 'Open Console',
    threatTitle: 'The Keep Will Not Answer',
    threatLore: 'Open the console and address the engine by name.',
    category: 'Forge',
    keys: {
      mac: { display: ['⌘', '⌥', 'J'], meta: true, ctrl: false, shift: false, alt: true, key: 'j' },
      windows: { display: ['Ctrl', 'Shift', 'J'], meta: false, ctrl: true, shift: true, alt: false, key: 'j' }
    },
    hint: 'Ctrl + Shift + J (Mac: Cmd + Option + J)',
    reserved: true
  },
  {
    id: 'inspect_element',
    riteName: 'Point the Inspecting Finger',
    actionName: 'Inspect Element',
    threatTitle: 'A Stone Is False',
    threatLore: 'Reveal the hidden structure. One brick is a lie.',
    category: 'Forge',
    keys: {
      mac: { display: ['⌘', '⌥', 'C'], meta: true, ctrl: false, shift: false, alt: true, key: 'c' },
      windows: { display: ['Ctrl', 'Shift', 'C'], meta: false, ctrl: true, shift: true, alt: false, key: 'c' }
    },
    hint: 'Ctrl + Shift + C (Mac: Cmd + Option + C)',
    reserved: true
  },
  {
    id: 'toggle_device_toolbar',
    riteName: 'Shape-Shift the Viewport',
    actionName: 'Toggle Device Toolbar',
    threatTitle: 'The Host Marches on Phones',
    threatLore: 'War is not only fought on wide screens. Change the shape of sight.',
    category: 'Forge',
    keys: {
      mac: { display: ['⌘', '⇧', 'M'], meta: true, ctrl: false, shift: true, alt: false, key: 'm' },
      windows: { display: ['Ctrl', 'Shift', 'M'], meta: false, ctrl: true, shift: true, alt: false, key: 'm' }
    },
    hint: 'Ctrl + Shift + M'
  },
  {
    id: 'performance_panel',
    riteName: 'Hunt the Leak',
    actionName: 'Open Performance Panel',
    threatTitle: 'The Keep Bleeds RAM',
    threatLore: 'Find the leak before winter eats the last of your memory.',
    category: 'Forge',
    keys: {
      mac: { display: ['⌘', '⇧', 'E'], meta: true, ctrl: false, shift: true, alt: false, key: 'e' },
      windows: { display: ['Ctrl', 'Shift', 'E'], meta: false, ctrl: true, shift: true, alt: false, key: 'e' }
    },
    hint: 'Ctrl + Shift + E'
  }
];

const ACTS = [
  {
    id: 'tabs',
    number: 1,
    title: 'The War of Tabs',
    place: 'The Iron Keep — Battlements',
    kicker: 'Act I',
    letter:
      'Claimant. The Keep has five towers and too many banners. House Vex is nesting spy-tabs in the merlons. The Rites of Tabs are the oldest commands the Chromed Throne still obeys. Strike them before the wall is theirs.',
    riteIds: ['close_tab', 'new_tab', 'reopen_closed_tab', 'next_tab', 'prev_tab'],
    waves: [
      { count: 1, showKeys: true, seconds: 14 },
      { count: 1, showKeys: true, seconds: 11 },
      { count: 2, showKeys: true, seconds: 12 }
    ]
  },
  {
    id: 'road',
    number: 2,
    title: 'The Raven Road',
    place: 'The High Gate',
    kicker: 'Act II',
    letter:
      'Ravens will not land on a dark gate. The road to the Throne is a chain of pages — some rotten, some ambushed. Light the omnibox. Know when to fall back, and when to charge.',
    riteIds: ['focus_address_bar', 'go_back', 'go_forward', 'reload_page', 'hard_reload'],
    waves: [
      { count: 1, showKeys: true, seconds: 12 },
      { count: 2, showKeys: true, seconds: 11 },
      { count: 2, showKeys: false, seconds: 10 }
    ]
  },
  {
    id: 'tower',
    number: 3,
    title: 'The Maester\'s Tower',
    place: 'The Archive',
    kicker: 'Act III',
    letter:
      'The maesters write in margins. Find the cipher, star the sanctuary, press the record to parchment. House Hollow is rewriting the source while you sleep.',
    riteIds: ['find_on_page', 'bookmark_page', 'print_page', 'save_page', 'view_source'],
    waves: [
      { count: 1, showKeys: true, seconds: 11 },
      { count: 2, showKeys: false, seconds: 10 },
      { count: 2, showKeys: false, seconds: 9 }
    ]
  },
  {
    id: 'shadow',
    number: 4,
    title: 'The Night Cloak',
    place: 'The Undercroft',
    kicker: 'Act IV',
    letter:
      'The Pale Host reads chronicles. Don the night cloak. Open the vault. Salt the trail when you must. What is unseen cannot be levied against you.',
    riteIds: ['incognito_realm', 'history_scroll', 'open_downloads', 'toggle_bookmarks_bar', 'clear_browsing_data'],
    waves: [
      { count: 2, showKeys: true, seconds: 11 },
      { count: 2, showKeys: false, seconds: 10 },
      { count: 3, showKeys: false, seconds: 11 }
    ]
  },
  {
    id: 'sight',
    number: 5,
    title: 'The Far Sight',
    place: 'The Crow\'s Nest',
    kicker: 'Act V',
    letter:
      'Winter is a trick of distance. Magnify the ridge. Widen the host. Fill the sky. The first tower still belongs to whoever can reach it first.',
    riteIds: ['zoom_in', 'zoom_out', 'reset_zoom', 'fullscreen_toggle', 'jump_to_tab'],
    waves: [
      { count: 2, showKeys: false, seconds: 10 },
      { count: 2, showKeys: false, seconds: 9 },
      { count: 3, showKeys: false, seconds: 10 }
    ]
  },
  {
    id: 'forge',
    number: 6,
    title: 'The Hidden Forge',
    place: 'Beneath the Throne',
    kicker: 'Act VI',
    letter:
      'Every Keep has a forge the smallfolk never see. Open it. Speak to the engine. Point at the false stone. Hunt the leak. Without the forge, the Throne is only furniture.',
    riteIds: ['open_devtools', 'open_console', 'inspect_element', 'toggle_device_toolbar', 'performance_panel'],
    waves: [
      { count: 2, showKeys: true, seconds: 12 },
      { count: 2, showKeys: false, seconds: 10 },
      { count: 3, showKeys: false, seconds: 11 }
    ]
  },
  {
    id: 'throne',
    number: 7,
    title: 'The Chromed Throne',
    place: 'The Great Hall',
    kicker: 'Final Act',
    letter:
      'The snows have reached the inner yard. Every rite you have learned will be asked of you at once. Sit the Chromed Throne — or let winter keep it.',
    riteIds: null,
    waves: [
      { count: 2, showKeys: false, seconds: 9 },
      { count: 3, showKeys: false, seconds: 10 },
      { count: 3, showKeys: false, seconds: 8 },
      { count: 3, showKeys: false, seconds: 7 }
    ]
  }
];

function getRite(id) {
  return RITES.find((r) => r.id === id) || null;
}

function getHouse(id) {
  return HOUSES.find((h) => h.id === id) || HOUSES[0];
}

function ritesForAct(act) {
  if (!act) return RITES.slice();
  if (!act.riteIds) return RITES.slice();
  return act.riteIds.map(getRite).filter(Boolean);
}

/**
 * Checks if a keyboard event matches the target rite for the selected OS.
 */
function matchesShortcut(event, quest, currentOS) {
  if (!quest || !event) return false;
  const req = quest.keys[currentOS] || quest.keys.windows;
  const isMac = currentOS === 'mac';

  const pressedKey = (event.key || '').toLowerCase();
  const pressedCode = (event.code || '').toLowerCase();

  const checkKey = (keys) => {
    const targetKeys = Array.isArray(keys) ? keys : [keys];
    return targetKeys.some((k) => {
      const target = String(k).toLowerCase();
      if (target === pressedKey || target === pressedCode || `key${target}` === pressedCode) return true;
      if (`digit${target}` === pressedCode) return true;
      if (target === 'delete' && (pressedKey === 'backspace' || pressedCode === 'backspace' || pressedCode === 'delete')) {
        return true;
      }
      if (target.startsWith('arrow') && (pressedKey === target || pressedCode === target)) {
        return true;
      }
      if (/^f\d{1,2}$/.test(target) && (pressedKey === target || pressedCode === target)) {
        return true;
      }
      return false;
    });
  };

  const primaryModPressed = event.ctrlKey || event.metaKey;
  const shiftPressed = event.shiftKey;
  const altPressed = event.altKey;
  const isBareFunctionKey = (code) =>
    (pressedKey === code || pressedCode === code) && !primaryModPressed && !altPressed;

  if (quest.id === 'next_tab' && (pressedKey === 'tab' || pressedCode === 'tab') && primaryModPressed && !shiftPressed && !altPressed) return true;
  if (quest.id === 'prev_tab' && (pressedKey === 'tab' || pressedCode === 'tab') && primaryModPressed && shiftPressed && !altPressed) return true;

  if (quest.id === 'reload_page' && isBareFunctionKey('f5') && !shiftPressed) return true;
  if (quest.id === 'fullscreen_toggle' && isBareFunctionKey('f11')) return true;
  if (quest.id === 'open_devtools' && (pressedKey === 'f12' || pressedCode === 'f12') && !primaryModPressed && !altPressed) return true;
  if (quest.id === 'open_devtools' && checkKey('i') && primaryModPressed && shiftPressed && !altPressed) return true;
  if (isMac && quest.id === 'open_devtools' && checkKey('i') && primaryModPressed && altPressed && !shiftPressed) return true;
  if (isMac && quest.id === 'history_scroll' && checkKey('h') && primaryModPressed && !shiftPressed && !altPressed) return true;
  if (quest.id === 'open_downloads') {
    if (checkKey('j') && primaryModPressed && !altPressed) {
      if (isMac) {
        if (shiftPressed) return true;
      } else if (!shiftPressed) {
        return true;
      }
    }
  }
  if (quest.id === 'open_console') {
    if (checkKey('j') && primaryModPressed && !altPressed && shiftPressed && !isMac) return true;
    if (isMac && checkKey('j') && primaryModPressed && altPressed && !shiftPressed) return true;
  }
  if (quest.id === 'inspect_element') {
    if (checkKey('c') && primaryModPressed && !altPressed && shiftPressed && !isMac) return true;
    if (isMac && checkKey('c') && primaryModPressed && altPressed && !shiftPressed) return true;
  }

  const reqPrimary = isMac ? !!req.meta : !!req.ctrl;
  const reqShift = !!req.shift;
  const reqAlt = !!req.alt;

  if (reqPrimary !== primaryModPressed) return false;
  if (reqAlt !== altPressed) return false;

  if (reqShift !== shiftPressed) {
    const reqKeys = Array.isArray(req.key) ? req.key : [req.key];
    const isPlusReq = reqKeys.includes('+');
    const isMinusReq = reqKeys.includes('-');
    const plusOk = isPlusReq && (pressedKey === '+' || pressedKey === '=' || pressedCode === 'equal');
    const minusOk = isMinusReq && (pressedKey === '-' || pressedKey === '_' || pressedCode === 'minus');
    if (!plusOk && !minusOk) {
      return false;
    }
  }

  return checkKey(req.key);
}

function findMatchingRite(event, currentOS, pool) {
  const list = pool || RITES;
  for (let i = 0; i < list.length; i++) {
    if (matchesShortcut(event, list[i], currentOS)) return list[i];
  }
  return null;
}

window.GoCShortcuts = {
  detectOS,
  HOUSES,
  ENEMY_HOUSES,
  RITES,
  ACTS,
  getRite,
  getHouse,
  ritesForAct,
  matchesShortcut,
  findMatchingRite,
  SHORTCUTS: RITES
};
