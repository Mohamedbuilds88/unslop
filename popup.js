const DEFAULTS = {
  hideShorts: true,
  hideWatched: true,
  watchedThreshold: 80,
  rememberWatched: true,
  blockedChannels: '',
  useCommunityList: true
};
const REPORT_URL = 'https://github.com/Mohamedbuilds88/unslop/issues/new';
const $ = (id) => document.getElementById(id);

function countEntries(text) {
  return (text || '').split('\n').filter((l) => l.trim() && !l.trim().startsWith('#')).length;
}

function timeAgo(ms) {
  const mins = Math.round((Date.now() - ms) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 48) return `${hours} h ago`;
  return `${Math.round(hours / 24)} days ago`;
}

async function showCommunityStatus() {
  const s = await chrome.storage.local.get({ communityList: '', communityUpdated: 0, communityError: '' });
  let line = s.communityUpdated
    ? `${countEntries(s.communityList)} channels, updated ${timeAgo(s.communityUpdated)}`
    : 'Not downloaded yet';
  if (s.communityError) line += ` (last update failed: ${s.communityError})`;
  $('communityStatus').textContent = line;
}

async function load() {
  const s = await chrome.storage.local.get({ ...DEFAULTS, watchedHistory: [] });
  $('hideShorts').checked = s.hideShorts;
  $('hideWatched').checked = s.hideWatched;
  $('watchedThreshold').value = s.watchedThreshold;
  $('rememberWatched').checked = s.rememberWatched;
  $('useCommunityList').checked = s.useCommunityList;
  $('blocked').value = s.blockedChannels;
  $('historyCount').textContent = s.watchedHistory.length;
  showCommunityStatus();

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  try {
    const info = await chrome.tabs.sendMessage(tab.id, { type: 'unslop:info' });
    const { shorts, watched, blocked } = info.stats;
    $('status').textContent = `Hiding on this page: ${shorts} Shorts, ${watched} watched, ${blocked} blocked`;
    if (info.channel) {
      const label = info.channel.name || info.channel.handle;
      $('blockThis').textContent = `Block ${label}`;
      $('blockThis').onclick = () => blockChannel(info.channel);
      $('reportThis').onclick = () => reportChannel(info.channel);
      $('channelButtons').hidden = false;
    }
  } catch {
    $('status').textContent = 'Open (or refresh) a YouTube tab to use this.';
  }
}

function save(key, value) {
  chrome.storage.local.set({ [key]: value });
}

function blockChannel({ handle, name }) {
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

function reportChannel({ handle, name }) {
  const line = [handle, name].filter(Boolean).join(' | ');
  const params = new URLSearchParams({
    template: 'report-channel.yml',
    title: `Report: ${name || handle}`,
    channel: line
  });
  chrome.tabs.create({ url: `${REPORT_URL}?${params}` });
}

for (const id of ['hideShorts', 'hideWatched', 'rememberWatched', 'useCommunityList']) {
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
$('refreshList').addEventListener('click', async () => {
  $('refreshList').textContent = 'Updating…';
  await chrome.runtime.sendMessage({ type: 'unslop:refreshList' });
  await showCommunityStatus();
  $('refreshList').textContent = 'Update now';
});

load();
