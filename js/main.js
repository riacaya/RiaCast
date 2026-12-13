function bindUI() {
  qsa('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-close');
      if (id === 'viewers-overlay') moveViewerListBack();
      closeOverlay(id);
    });
  });
  window.addEventListener('resize', syncSidebarHeight);
  window.addEventListener('resize', () => {
    if (window.innerWidth > 1024) $('side-card')?.classList.remove('mobile-open');
  });
  document.addEventListener('click', (e) => {
    const side = $('side-card');
    if (!side || !side.classList.contains('mobile-open')) return;
    if (side.contains(e.target)) return;
    if (e.target.closest('#btn-header-viewers, #btn-header-device, #btn-header-playlist')) return;
    side.classList.remove('mobile-open');
  });
  if (window.ResizeObserver) {
    const ro = new ResizeObserver(() => { requestAnimationFrame(syncSidebarHeight); });
    const stageCard = document.querySelector('.stage-card');
    const stage = document.querySelector('.video-stage');
    if (stageCard) ro.observe(stageCard);
    if (stage) ro.observe(stage);
  }
  els.viewerScrollLeft?.addEventListener('click', () => {
    els.viewerStrip.scrollBy({ left: -240, behavior: 'smooth' });
  });
  els.viewerScrollRight?.addEventListener('click', () => {
    els.viewerStrip.scrollBy({ left: 240, behavior: 'smooth' });
  });
  const moveViewerListToOverlay = () => {
    const list = $('viewer-list');
    const body = $('viewers-overlay-body');
    if (list && body && list.parentElement !== body) body.appendChild(list);
  };
  const moveViewerListBack = () => {
    const list = $('viewer-list');
    const section = $('viewer-list-section');
    if (list && section && list.parentElement !== section) section.appendChild(list);
  };

  ['settings-overlay', 'admin-overlay', 'status-overlay', 'about-overlay', 'chat-overlay', 'viewers-overlay', 'audio-overlay'].forEach((id) => {
    const ov = $(id);
    ov?.addEventListener('click', (e) => { if (e.target === ov) { if (id === 'viewers-overlay') moveViewerListBack(); ov.classList.add('hidden'); } });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!$('viewers-overlay')?.classList.contains('hidden')) moveViewerListBack();
      closeOverlay('settings-overlay');
      closeOverlay('admin-overlay');
      closeOverlay('status-overlay');
      closeOverlay('about-overlay');
      closeOverlay('chat-overlay');
      closeOverlay('viewers-overlay');
      closeOverlay('audio-overlay');
    }
  });
  els.btnFullscreen?.addEventListener('click', toggleFullscreen);
  document.addEventListener('fullscreenchange', syncFullscreenUI);
  document.addEventListener('webkitfullscreenchange', syncFullscreenUI);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      updateOnlineTime();
      syncPlaylistProgress();
      if (typeof refreshViewerConnTypes === 'function') refreshViewerConnTypes();
    }
  });

  els.btnPlay?.addEventListener('click', () => {
    const v = els.mainVideo; if (!v) return;
    if (v.paused) v.play().catch(() => {}); else v.pause();
  });
  els.btnMute?.addEventListener('click', () => {
    const v = els.mainVideo; if (!v) return;
    v.muted = !v.muted;
    if (!v.muted && v.volume === 0) v.volume = 1;
    syncVolumeUI();
  });
  els.volRange?.addEventListener('input', (e) => {
    const v = els.mainVideo; if (!v) return;
    const val = Math.max(0, Math.min(100, Number(e.target.value || 0)));
    v.volume = val / 100;
    v.muted = val === 0;
    if (!v.muted && v.paused) v.play().catch(() => {});
    syncVolumeUI();
  });
  els.mainVideo?.addEventListener('play', () => {
    syncPlayUI();
    if (typeof viewerEq !== 'undefined' && viewerEq?.ready && viewerEq.ac?.state === 'suspended') viewerEq.ac.resume().catch(() => {});
  });
  els.mainVideo?.addEventListener('pause', syncPlayUI);
  els.mainVideo?.addEventListener('volumechange', syncVolumeUI);

  els.btnSharePause?.addEventListener('click', () => {
    const s = state.localStream; if (!s) return;
    const videoTracks = s.getVideoTracks();
    if (!videoTracks.length) return;
    state.screenPaused = !state.screenPaused;
    videoTracks.forEach((t) => { t.enabled = !state.screenPaused; });
    syncShareUI();
    log(state.screenPaused ? 'Screen share dijeda.' : 'Screen share dilanjutkan.');
  });
  els.btnShareStop?.addEventListener('click', async () => {
    if (typeof stopScreenCapture === 'function') await stopScreenCapture();
    else { stopLocalStream(); try { await ensureLocalStream(); } catch {} }
  });

  els.btnCamToggle?.addEventListener('click', async () => {
    state.camEnabled = !state.camEnabled;
    await ensureLocalStream().catch(() => {});
    syncCamUI();
    log(state.camEnabled ? 'Kamera aktif.' : 'Kamera nonaktif.');
  });

  els.btnMicToggle?.addEventListener('click', async () => {
    state.micEnabled = !state.micEnabled;
    await ensureLocalStream().catch(() => {});
    syncMicUI();
    log(state.micEnabled ? 'Mic aktif.' : 'Mic nonaktif.');
  });

  els.chatForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    sendChatFromUI();
    $('chat-emoji-picker')?.classList.add('hidden');
  });

  const emojiPicker = $('chat-emoji-picker');
  const emojiBtn = $('chat-emoji-btn');
  const emojis = ['😀','😃','😄','😁','😅','😂','🤣','😊','😍','😘','😎','🤔','😮','😢','😭','😡','👍','👎','👏','🙏','💪','🔥','❤️','🎉','✅','❌','⭐','💡','📌','👀','💬','🚀','🙂','😉','😴','🤝','👌','✨','🎶','☕'];
  if (emojiPicker) {
    emojiPicker.innerHTML = emojis.map((e) => `<button type="button" class="chat-emoji">${e}</button>`).join('');
    emojiPicker.addEventListener('click', (ev) => {
      const btn = ev.target.closest('.chat-emoji');
      if (!btn || !els.chatInput) return;
      const start = els.chatInput.selectionStart ?? els.chatInput.value.length;
      const end = els.chatInput.selectionEnd ?? els.chatInput.value.length;
      const v = els.chatInput.value;
      const next = (v.slice(0, start) + btn.textContent + v.slice(end)).slice(0, 500);
      els.chatInput.value = next;
      const pos = Math.min(start + btn.textContent.length, next.length);
      els.chatInput.focus();
      els.chatInput.setSelectionRange(pos, pos);
    });
  }
  emojiBtn?.addEventListener('click', () => {
    emojiPicker?.classList.toggle('hidden');
  });

  els.btnSettings.addEventListener('click', () => {
    openOverlay('settings-overlay');
  });
  $('btn-header-viewers')?.addEventListener('click', () => { if (!isAdmin()) return; setSidebarPanel('viewers'); });
  $('btn-header-device')?.addEventListener('click', () => { if (!isAdmin()) return; setSidebarPanel('device'); });
  $('btn-header-playlist')?.addEventListener('click', () => { if (!isAdmin()) return; setSidebarPanel('playlist'); });
  $('open-status-panel')?.addEventListener('click', () => {
    if (els.displayName) els.displayName.value = state.settings.displayName || '';
    closeOverlay('settings-overlay');
    openOverlay('status-overlay');
  });
  $('playlist-file-input')?.addEventListener('change', handlePlaylistFiles);
  $('playlist-clear')?.addEventListener('click', clearPlaylist);
  $('playlist-prev')?.addEventListener('click', playPrevPlaylist);
  $('playlist-play')?.addEventListener('click', togglePlaylistPlayback);
  $('playlist-next')?.addEventListener('click', playNextPlaylist);
  $('playlist-loop')?.addEventListener('click', togglePlaylistLoop);
  $('playlist-volume')?.addEventListener('input', (e) => {
    const v = Math.max(0, Math.min(100, Number(e.target.value || 0))) / 100;
    state.playlistVolume = v;
    if (state.playlistEl) {
      try { state.playlistEl.volume = v; } catch {}
    }
    if (state.mixPlaylistGain && state.mixAudioCtx) {
      try { state.mixPlaylistGain.gain.value = v; } catch {}
    }
  });
  $('playlist-save')?.addEventListener('click', savePlaylist);
  $('playlist-progress')?.addEventListener('input', (e) => {
    const el = state.playlistEl;
    if (!el || !Number.isFinite(el.duration) || el.duration <= 0) return;
    const ratio = Math.max(0, Math.min(1000, Number(e.target.value || 0))) / 1000;
    el.currentTime = ratio * el.duration;
    syncPlaylistProgress();
  });
  $('btn-copy-log')?.addEventListener('click', async () => {
    const text = els.logList?.value || '';
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
      else {
        const ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select(); document.execCommand('copy');
        document.body.removeChild(ta);
      }
      log('Log disalin.');
    } catch (e) {
      log('Gagal menyalin log: ' + (e?.message || e));
    }
  });
  const fmtSigned = (v) => (v > 0 ? '+' : '') + v;
  const syncAudioPanelUI = () => {
    const mv = $('mic-volume'); const mvV = $('mic-volume-val'); if (mv) mv.value = String(state.micVolume ?? 100); if (mvV) mvV.textContent = `${state.micVolume ?? 100}%`;
    const me = $('mic-echo'); const meV = $('mic-echo-val'); if (me) me.value = String(state.micEcho ?? 0); if (meV) meV.textContent = `${state.micEcho ?? 0}%`;
    const mr = $('mic-reverb'); const mrV = $('mic-reverb-val'); if (mr) mr.value = String(state.micReverb ?? 0); if (mrV) mrV.textContent = `${state.micReverb ?? 0}%`;
    const mb = $('media-bass'); const mbV = $('media-bass-val'); if (mb) mb.value = String(state.mediaBass ?? 0); if (mbV) mbV.textContent = fmtSigned(Number(state.mediaBass ?? 0));
    const mt = $('media-treble'); const mtV = $('media-treble-val'); if (mt) mt.value = String(state.mediaTreble ?? 0); if (mtV) mtV.textContent = fmtSigned(Number(state.mediaTreble ?? 0));
  };
  const placeAudioPanel = () => {
    const body = document.querySelector('#sidebar-panel-audio .audio-panel-body');
    const sideHost = document.querySelector('#sidebar-panel-audio .side-section');
    const overlayHost = $('audio-overlay-body');
    if (!body || !sideHost || !overlayHost) return;
    const isMobile = window.innerWidth <= 1024;
    if (isMobile) {
      if (body.parentElement !== overlayHost) overlayHost.appendChild(body);
    } else {
      if (body.parentElement !== sideHost) sideHost.appendChild(body);
      closeOverlay('audio-overlay');
    }
  };
  const openAudioPanel = () => {
    syncAudioPanelUI();
    placeAudioPanel();
    if (window.innerWidth <= 1024) {
      openOverlay('audio-overlay');
    } else {
      if (typeof setSidebarPanel === 'function') setSidebarPanel('audio');
    }
    // Init/apply EQ playback viewer pada gesture klik (aman untuk resume AudioContext).
    if (!isAdmin() && typeof applyViewerPlaybackEQ === 'function') applyViewerPlaybackEQ();
  };
  $('btn-header-audio')?.addEventListener('click', openAudioPanel);
  $('open-audio-panel')?.addEventListener('click', () => { closeOverlay('settings-overlay'); openAudioPanel(); });
  window.addEventListener('resize', () => {
    if (window.innerWidth > 1024 && !$('audio-overlay')?.classList.contains('hidden')) {
      placeAudioPanel();
      if (typeof setSidebarPanel === 'function') setSidebarPanel('audio');
    }
  });

  $('mic-volume')?.addEventListener('input', (e) => {
    state.micVolume = Math.max(0, Math.min(150, Number(e.target.value || 0)));
    const v = $('mic-volume-val'); if (v) v.textContent = `${state.micVolume}%`;
    if (state.mixMicGain) try { state.mixMicGain.gain.value = state.micVolume / 100; } catch {}
  });
  $('mic-echo')?.addEventListener('input', (e) => {
    state.micEcho = Math.max(0, Math.min(100, Number(e.target.value || 0)));
    const v = $('mic-echo-val'); if (v) v.textContent = `${state.micEcho}%`;
    if (state.mixMicEchoGain) try { state.mixMicEchoGain.gain.value = (state.micEcho / 100) * 0.6; } catch {}
  });
  $('mic-reverb')?.addEventListener('input', (e) => {
    state.micReverb = Math.max(0, Math.min(100, Number(e.target.value || 0)));
    const v = $('mic-reverb-val'); if (v) v.textContent = `${state.micReverb}%`;
    if (state.mixMicReverbGain) try { state.mixMicReverbGain.gain.value = (state.micReverb / 100) * 0.5; } catch {}
  });
  const applyMediaEq = () => {
    const bass = Math.max(-12, Math.min(12, (Number(state.mediaBass ?? 0) / 100) * 12));
    const treble = Math.max(-12, Math.min(12, (Number(state.mediaTreble ?? 0) / 100) * 12));
    if (state.mixMediaBassFilter) try { state.mixMediaBassFilter.gain.value = bass; } catch {}
    if (state.mixMediaTrebleFilter) try { state.mixMediaTrebleFilter.gain.value = treble; } catch {}
    if (typeof applyViewerPlaybackEQ === 'function') applyViewerPlaybackEQ();
  };
  $('media-bass')?.addEventListener('input', (e) => {
    state.mediaBass = Math.max(-100, Math.min(100, Number(e.target.value || 0)));
    const v = $('media-bass-val'); if (v) v.textContent = fmtSigned(state.mediaBass);
    applyMediaEq();
  });
  $('media-treble')?.addEventListener('input', (e) => {
    state.mediaTreble = Math.max(-100, Math.min(100, Number(e.target.value || 0)));
    const v = $('media-treble-val'); if (v) v.textContent = fmtSigned(state.mediaTreble);
    applyMediaEq();
  });

  $('open-about-panel')?.addEventListener('click', () => openOverlay('about-overlay'));
  $('open-chat-panel')?.addEventListener('click', () => {
    closeOverlay('settings-overlay');
    openOverlay('chat-overlay');
    setTimeout(() => els.chatInput?.focus(), 50);
  });
  $('open-viewers-panel')?.addEventListener('click', () => {
    closeOverlay('settings-overlay');
    moveViewerListToOverlay();
    openOverlay('viewers-overlay');
  });
  qsa('.theme-btn[data-theme]').forEach((btn) => btn.addEventListener('click', () => applyTheme(btn.dataset.theme)));

  els.btnScreenShare?.addEventListener('click', async () => {
    if (typeof toggleScreenCapture === 'function') await toggleScreenCapture();
    if (typeof syncStudioUI === 'function') syncStudioUI();
  });

  els.studioSource?.addEventListener('change', async () => {
    if (!isAdmin()) return;
    const val = els.studioSource.value;
    if (val === 'camera') {
      state.mainSource = 'camera';
      await ensureLocalStream().catch(() => {});
    } else if (val === 'screen') {
      if (state.screenCaptureStream) {
        state.mainSource = 'screen';
        await ensureLocalStream().catch(() => {});
      } else if (typeof toggleScreenCapture === 'function') {
        await toggleScreenCapture();
      }
    } else if (val === 'playlist') {
      state.mainSource = 'playlist';
      if (state.playlistStream && state.playlistEl) {
        await ensureLocalStream().catch(() => {});
      } else {
        setSidebarPanel('playlist');
        await ensureLocalStream().catch(() => {});
      }
    }
    if (typeof syncStudioUI === 'function') syncStudioUI();
  });

  els.studioOpenPlaylist?.addEventListener('click', () => { if (isAdmin()) setSidebarPanel('playlist'); });

  $('save-name')?.addEventListener('click', () => {
    if (!els.displayName) return;
    state.settings.displayName = els.displayName.value.trim().slice(0, 32);
    saveSettings();
    log('Nama tampilan disimpan.');
    if (typeof renderViewerPanel === 'function') renderViewerPanel();
  });

  $('open-admin-panel')?.addEventListener('click', () => {
    els.adminPassword.value = '';
    els.adminError.textContent = '';
    els.adminError.style.color = '';
    closeOverlay('settings-overlay');
    openOverlay('admin-overlay');
    if (isAdmin()) {
      els.adminError.style.color = '#8fd19e';
      els.adminError.textContent = 'Anda sudah masuk sebagai penyiar (admin).';
      els.adminPassword.disabled = true;
      els.adminLogin.disabled = true;
      return;
    }
    els.adminPassword.disabled = false;
    els.adminLogin.disabled = false;
    setTimeout(() => els.adminPassword.focus(), 50);
  });

  els.toggleAdminPassword.addEventListener('click', () => {
    const show = els.adminPassword.type === 'password';
    els.adminPassword.type = show ? 'text' : 'password';
    els.toggleAdminPassword.textContent = show ? '🙈' : '👁';
  });

  els.adminLogin.addEventListener('click', handleAdminLogin);
  els.adminPassword.addEventListener('keydown', (e) => { if (e.key === 'Enter') handleAdminLogin(); });
}

async function handleAdminLogin() {
  const password = els.adminPassword.value || '';
  if (!password) { els.adminError.textContent = 'Password wajib diisi.'; return; }
  els.adminLogin.disabled = true;
  els.adminError.textContent = '';
  try {
    const hash = await sha256Hex(password);
    if (hash !== ADMIN_PASSWORD_HASH) {
      els.adminError.textContent = 'Password salah.';
      return;
    }
    log('Password admin benar. Beralih ke mode penyiar...');
    sessionStorage.setItem(ADMIN_FLAG_KEY, '1');
    sessionStorage.removeItem(VIEWER_ID_KEY);
    destroyPeer();
    stopLocalStream();
    // Refresh then enter as broadcaster (ADMIN) as specified
    location.reload();
  } catch (e) {
    els.adminError.textContent = 'Gagal memverifikasi password.';
  } finally {
    els.adminLogin.disabled = false;
  }
}

// ---------------- BOOT ----------------
async function boot() {
  applyTheme(localStorage.getItem(THEME_KEY) || 'dark');
  setModeUI();
  bindUI();
  state.intervals.push(setInterval(updateOnlineTime, 1000));
  // Interval khusus admin: tidak perlu jalan di mode penonton.
  if (isAdmin()) {
    state.intervals.push(setInterval(updateViewerStatusUI, 1000));
    state.intervals.push(setInterval(refreshViewerConnTypes, 15000));
    state.intervals.push(setInterval(cleanupStaleViewers, 10000));
    state.intervals.push(setInterval(() => { if (!document.hidden) syncPlaylistProgress(); }, 1000));
  }
  updateOnlineTime();
  syncPlayUI();
  syncVolumeUI();
  syncShareUI();
  syncCamUI();
  syncMicUI();
  if (typeof setSidebarPanel === 'function') setSidebarPanel(state.sidebarPanel || 'viewers', { openDrawer: false });
  els.displayName.value = state.settings.displayName || '';

  if (!window.Peer) {
    setStatus('PeerJS tidak tersedia', 'err');
    setOverlay('PeerJS gagal dimuat', 'File vendor/peerjs.min.js tidak ditemukan.', true);
    return;
  }

  if (isAdmin()) {
    state.viewerId = '';
    setInfo('myId', ADMIN_PEER_ID);
    log('Memulai mode penyiar (ADMIN).');
  } else {
    state.viewerId = getViewerId();
    setInfo('myId', state.viewerId);
    log(`Memulai mode penonton: ${state.viewerId}`);
  }

  bootPeer();
  // Penonton hanya menerima siaran: jangan inisialisasi kamera/mic/stream lokal saat boot.
  if (isAdmin()) {
    ensureLocalStream().catch((e) => log('Media init error: ' + (e?.message || e)));
  }
  syncSidebarHeight();
  setTimeout(syncSidebarHeight, 150);
  setTimeout(syncSidebarHeight, 600);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
