(() => {
  const DEFAULTS = {
    hideShorts: true,
    hideWatched: true,
    watchedThreshold: 80,   // hide when the red bar is at least this % full
    rememberWatched: true,  // also hide videos you opened for 30s+, even with no red bar
    blockedChannels: '',    // one channel per line: "@handle | Channel Name"
    useCommunityList: true, // also block channels on the shared GitHub list
    communityList: ''       // downloaded by background.js
  };
  const HISTORY_KEY = 'watchedHistory';
  const HISTORY_MAX = 5000;
  const REMEMBER_AFTER_MS = 30000;
  const HIDDEN = 'unslop-hidden';

  // Every kind of video "card" YouTube uses (home, search, sidebar, subscriptions)
  const CARD_SELECTORS = [
    'ytd-rich-item-renderer',
    'ytd-video-renderer',
    'ytd-compact-video-renderer',
    'ytd-grid-video-renderer',
    'yt-lockup-view-model',
    'ytm-shorts-lockup-view-model',
    'ytm-shorts-lockup-view-model-v2'
  ].join(',');

  let settings = { ...DEFAULTS };
  let blockKeys = new Set();
  let history = [];
  let historySet = new Set();
  const stats = { shorts: 0, watched: 0, blocked: 0 };

  // Hide Shorts shelves straight away, before settings finish loading
  document.documentElement.classList.add('unslop-noshorts');

  // ---------- helpers ----------

  const text = (el) => (el ? el.textContent.trim() : null);

  function parseBlocklist(raw) {
    const keys = new Set();
    for (const line of (raw || '').split('\n')) {
      if (line.trim().startsWith('#')) continue; // comment line
      for (const part of line.split('|')) {
        const k = part.trim().toLowerCase();
        if (k) keys.add(k);
      }
    }
    return keys;
  }

  function videoIdOf(card) {
    const a = card.querySelector('a[href*="/watch?"], a[href^="/shorts/"]');
    if (!a) return null;
    const url = new URL(a.getAttribute('href'), location.origin);
    if (url.pathname.startsWith('/shorts/')) return url.pathname.split('/')[2] || null;
    return url.searchParams.get('v');
  }

  function isShort(card) {
    return (
      card.matches('ytm-shorts-lockup-view-model, ytm-shorts-lockup-view-model-v2') ||
      !!card.querySelector('a[href^="/shorts/"]')
    );
  }

  function watchedPercent(card) {
    const bar = card.querySelector(
      'ytd-thumbnail-overlay-resume-playback-renderer #progress, [class*="WatchedProgressBarSegment"]'
    );
    if (!bar) return 0;
    const w = parseFloat(bar.style.width);
    return Number.isNaN(w) ? 0 : w;
  }

  function channelKeys(card) {
    const keys = [];
    const link = card.querySelector('a[href^="/@"]');
    if (link) {
      const handle = decodeURIComponent(link.getAttribute('href').split('/')[1] || '');
      if (handle) keys.push(handle.toLowerCase());
    }
    const name =
      text(card.querySelector('ytd-channel-name #text, ytd-channel-name a')) ||
      text(card.querySelector('[class*="metadata-row"] .yt-core-attributed-string'));
    if (name) keys.push(name.toLowerCase());
    return keys;
  }

  function currentVideoId() {
    return location.pathname === '/watch' ? new URLSearchParams(location.search).get('v') : null;
  }

  // ---------- deciding what to hide ----------

  function reasonToHide(card) {
    if (settings.hideShorts && isShort(card)) return 'shorts';

    if (blockKeys.size) {
      for (const k of channelKeys(card)) if (blockKeys.has(k)) return 'blocked';
    }

    if (settings.hideWatched) {
      const id = videoIdOf(card);
      if (id && id === currentVideoId()) return null;
      const p = watchedPercent(card);
      if (p > 0 && p >= settings.watchedThreshold) return 'watched';
      if (settings.rememberWatched && id && historySet.has(id)) return 'watched';
    }
    return null;
  }

  function scan() {
    const counts = { shorts: 0, watched: 0, blocked: 0 };
    for (const card of document.querySelectorAll(CARD_SELECTORS)) {
      // only judge the outermost card, so we don't leave empty gaps in the grid
      if (card.parentElement && card.parentElement.closest(CARD_SELECTORS)) continue;
      const reason = reasonToHide(card);
      if (reason) {
        card.classList.add(HIDDEN);
        counts[reason]++;
      } else {
        card.classList.remove(HIDDEN);
      }
    }
    Object.assign(stats, counts);
  }

  let pending = false;
  function schedule() {
    if (pending) return;
    pending = true;
    setTimeout(() => {
      pending = false;
      scan();
    }, 200);
  }

  // ---------- remembering what you've watched ----------

  function remember(id) {
    if (!settings.rememberWatched || historySet.has(id)) return;
    history.push(id);
    historySet.add(id);
    if (history.length > HISTORY_MAX) {
      for (const old of history.splice(0, history.length - HISTORY_MAX)) historySet.delete(old);
    }
    chrome.storage.local.set({ [HISTORY_KEY]: history });
  }

  let watchTimer = null;
  function onNavigate() {
    clearTimeout(watchTimer);
    schedule();
    const id = currentVideoId();
    if (!id) return;
    watchTimer = setTimeout(() => {
      if (currentVideoId() === id) remember(id);
    }, REMEMBER_AFTER_MS);
  }

  // ---------- current channel (for the popup's "Block this channel" button) ----------

  function currentChannel() {
    let handle = null;
    let name = null;
    if (location.pathname.startsWith('/@')) {
      handle = decodeURIComponent(location.pathname.split('/')[1]);
      name = text(
        document.querySelector('#page-header h1, yt-page-header-renderer h1, ytd-c4-tabbed-header-renderer #channel-name #text')
      );
    } else if (location.pathname === '/watch') {
      const a = document.querySelector('ytd-watch-metadata #owner a[href^="/@"], #owner a[href^="/@"]');
      if (a) handle = decodeURIComponent(a.getAttribute('href').split('/')[1]);
      name = text(document.querySelector('ytd-watch-metadata ytd-channel-name a, #owner ytd-channel-name a'));
    }
    return handle || name ? { handle, name } : null;
  }

  // ---------- settings ----------

  function applySettings(next) {
    settings = { ...settings, ...next };
    settings.watchedThreshold = Math.min(100, Math.max(1, Number(settings.watchedThreshold) || 80));
    blockKeys = parseBlocklist(settings.blockedChannels);
    if (settings.useCommunityList) {
      for (const k of parseBlocklist(settings.communityList)) blockKeys.add(k);
    }
    document.documentElement.classList.toggle('unslop-noshorts', !!settings.hideShorts);
    schedule();
  }

  function setHistory(list) {
    history = Array.isArray(list) ? list.slice() : [];
    historySet = new Set(history);
    schedule();
  }

  chrome.storage.local.get({ ...DEFAULTS, [HISTORY_KEY]: [] }, (data) => {
    setHistory(data[HISTORY_KEY]);
    delete data[HISTORY_KEY];
    applySettings(data);
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    const next = {};
    for (const key of Object.keys(DEFAULTS)) {
      if (key in changes) next[key] = changes[key].newValue ?? DEFAULTS[key];
    }
    if (Object.keys(next).length) applySettings(next);
    if (HISTORY_KEY in changes) setHistory(changes[HISTORY_KEY].newValue);
  });

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg && msg.type === 'unslop:info') {
      sendResponse({ stats: { ...stats }, channel: currentChannel() });
    }
  });

  // ---------- start ----------

  new MutationObserver(schedule).observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['href', 'style']
  });
  document.addEventListener('yt-navigate-finish', onNavigate);
  onNavigate();
})();
