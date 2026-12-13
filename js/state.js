var ADMIN_PEER_ID = 'riacast-99';
var ADMIN_PASSWORD_HASH = 'b470d5cb985518c4a89005d7aa5bd1407394955c6a6ca27bcdf5066e3a5b859b';
var ADMIN_FLAG_KEY = 'riacast-admin';
var SETTINGS_KEY = 'riacast-settings';
var VIEWER_ID_KEY = 'riacast-viewer-id';
var THEME_KEY = 'riacast-theme';

// Default selalu penonton. Mode penyiar hanya aktif setelah login admin di sesi ini.
try { localStorage.removeItem(ADMIN_FLAG_KEY); } catch {}

var $ = (id) => document.getElementById(id);
var qs = (sel, root = document) => root.querySelector(sel);
var qsa = (sel, root = document) => [...root.querySelectorAll(sel)];
var cssEsc = (s) => (window.CSS && typeof CSS.escape === 'function') ? CSS.escape(String(s)) : String(s).replace(/[^a-zA-Z0-9_-]/g, (ch) => '\\' + ch);

var els = {
  roleBadge: $('role-badge'),
  stageTitle: $('stage-title'),
  statusPill: $('status-pill'),
  statusDot: $('status-dot'),
  statusText: $('status-text'),
  mainVideo: $('main-video'),
  viewerPanel: $('viewer-panel'),
  viewerStrip: $('viewer-strip'),
  viewerList: $('viewer-list'),
  viewerScrollLeft: $('viewer-scroll-left'),
  viewerScrollRight: $('viewer-scroll-right'),
  videoOverlay: $('video-overlay'),
  overlayTitle: $('overlay-title'),
  overlaySub: $('overlay-sub'),
  localVideo: $('local-video'),
  localPip: $('local-pip'),
  localLabel: $('local-label'),
  myId: $('my-id'),
  targetId: $('target-id'),
  connCount: $('conn-count'),
  infoMode: $('info-mode'),
  infoPeer: $('info-peer'),
  infoAdmin: $('info-admin'),
  infoMedia: $('info-media'),
  logList: $('log-list'),
  btnSettings: $('btn-settings'),
  btnAdmin: $('btn-admin'),
  btnFullscreen: $('btn-fullscreen'),
  btnPlay: $('btn-play'),
  btnMute: $('btn-mute'),
  btnSharePause: $('btn-share-pause'),
  btnShareStop: $('btn-share-stop'),
  btnCamToggle: $('btn-cam-toggle'),
  btnMicToggle: $('btn-mic-toggle'),
  iconSharePause: $('icon-share-pause'),
  iconShareResume: $('icon-share-resume'),
  iconCamOn: $('icon-cam-on'),
  iconCamOff: $('icon-cam-off'),
  iconMicOn: $('icon-mic-on'),
  iconMicOff: $('icon-mic-off'),
  volRange: $('vol-range'),
  timeDisplay: $('time-display'),
  iconPlay: $('icon-play'),
  iconPause: $('icon-pause'),
  iconVol: $('icon-vol'),
  iconMuted: $('icon-muted'),
  videoStage: $('video-stage'),
  chatMessages: $('chat-messages'),
  chatForm: $('chat-form'),
  chatInput: $('chat-input'),
  settingsOverlay: $('settings-overlay'),
  adminOverlay: $('admin-overlay'),
  displayName: $('display-name'),
  btnScreenShare: $('btn-screen-share'),
  studioSource: $('studio-source'),
  studioOpenPlaylist: $('studio-open-playlist'),
  adminPassword: $('admin-password'),
  adminLogin: $('admin-login'),
  adminError: $('admin-error'),
  toggleAdminPassword: $('toggle-admin-password'),
};

var _isAdminMode = sessionStorage.getItem(ADMIN_FLAG_KEY) === '1';
var state = {
  mode: _isAdminMode ? 'admin' : 'viewer',
  peer: null,
  peerOpen: false,
  localStream: null,
  displayName: '',
  settings: loadSettings(),
  viewerId: '',
  adminConn: null,
  adminCall: null,
  adminCallConnected: false,
  adminDetected: false,
  viewers: new Map(), // peerId -> { conn, call, thumb, video, name, stream }
  spotlightId: null, // admin: null=self, else viewer peerId
  detectTimer: null,
  reconnectTimer: null,
  onlineSince: Date.now(),
  screenSharing: false,
  screenPaused: false,
  chatMessages: [],
  viewerPresence: [],
  // Viewer default: off (hanya terima siaran). Admin default: on.
  camEnabled: _isAdminMode,
  micEnabled: _isAdminMode,
  destroyed: false,
  intervals: [],
  localStreamPromise: null,
  playlist: [],
  playlistIndex: -1,
  playlistLoop: false,
  playlistPlaying: false,
  playlistVolume: 1,
  micVolume: 100,
  micEcho: 0,
  micReverb: 0,
  mediaBass: 0,
  mediaTreble: 0,
  playlistEl: null,
  playlistStream: null,
  camDeviceStream: null,
  micDeviceStream: null,
  screenCaptureStream: null,
  mainSource: 'camera',
  mixCanvas: null,
  mixVideoTrack: null,
  mixAudioCtx: null,
  mixAudioDest: null,
  mixMicSource: null,
  mixMainAudioSource: null,
  mixPlaylistGain: null,
  mixMicGain: null,
  mixMicEchoGain: null,
  mixMicReverbGain: null,
  mixMediaBassFilter: null,
  mixMediaTrebleFilter: null,
  mixLoop: null,
  mixOutputStream: null,
  sidebarPanel: 'viewers',
};

function loadSettings() {
  try {
    const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
    return {
      displayName: typeof raw.displayName === 'string' ? raw.displayName.slice(0, 32) : '',
    };
  } catch {
    return { displayName: '' };
  }
}

function saveSettings() {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings));
}

function applyTheme(theme) {
  const t = ['dark', 'senja', 'elegan'].includes(theme) ? theme : 'dark';
  document.documentElement.setAttribute('data-theme', t);
  localStorage.setItem(THEME_KEY, t);
  qsa('.theme-btn[data-theme]').forEach((btn) => btn.classList.toggle('active', btn.dataset.theme === t));
}

function isAdmin() { return state.mode === 'admin'; }


