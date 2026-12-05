const DEFAULTS = {
  hideShorts: true,
  hideWatched: true,
  watchedThreshold: 80,
  rememberWatched: true,
  blockedChannels: ''
};
const $ = (id) => document.getElementById(id);

async function load() {
  const s = await chrome.storage.local.get({ ...DEFAULTS, watchedHistory: [] });
  $('hideShorts').checked = s.hideShorts;
  $('hideWatched').checked = s.hideWatched;
  $('watchedThreshold').value = s.watchedThreshold;
  $('rememberWatched').checked = s.rememberWatched;
  $('blocked').value = s.blockedChannels;
  $('historyCount').textContent = s.watchedHistory.length;

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  try {
    const info = await chrome.tabs.sendMessage(tab.id, { type: 'unslop:info' });
    const { shorts, watched, blocked } = info.stats;
    $('status').textContent = `Hiding on this page: ${shorts} Shorts, ${watched} watched, ${blocked} blocked`;
    if (info.channel) {
      const label = info.channel.name || info.channel.handle;
      $('blockThis').textContent = `Block ${label}`;
      $('blockThis').hidden = false;
      $('blockThis').onclick = () => blockChannel(info.channel);
    }
  } catch {
    $('status').textContent = 'Open (or refresh) a YouTube tab to use this.';
  }
}

function save(key, value) {
  chrome.storage.local.set({ [key]: value });
}

async function blockChannel({ handle, name }) {
  const line = [handle, name].filter(Boolean).join(' | ');
  const current = $('blocked').value.trim();
  const keys = current.toLowerCase().split(/[\n|]/).map((k) => k.trim());
  if (keys.includes((handle || name).toLowerCase())) {
    $('blockThis').textContent = 'Already blocked';
    return;
  }
  const next = current ? `${current}\n${line}` : line;
  $('blocked').value = next;
  save('blockedChannels', next);
  $('blockThis').textContent = 'Blocked ✓';
}

for (const id of ['hideShorts', 'hideWatched', 'rememberWatched']) {
  $(id).addEventListener('change', (e) => save(id, e.target.checked));
}
$('watchedThreshold').addEventListener('change', (e) => {
  const v = Math.min(100, Math.max(1, Number(e.target.value) || 80));
  e.target.value = v;
  save('watchedThreshold', v);
});
$('saveBlocked').addEventListener('click', () => {
  save('blockedChannels', $('blocked').value);
  $('saveBlocked').textContent = 'Saved ✓';
  setTimeout(() => ($('saveBlocked').textContent = 'Save list'), 1200);
});
$('clearHistory').addEventListener('click', () => {
  save('watchedHistory', []);
  $('historyCount').textContent = 0;
});

load();
