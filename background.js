// Downloads the shared community blocklist from GitHub twice a day.
const LIST_URL = 'https://raw.githubusercontent.com/Mohamedbuilds88/unslop/main/blocklist.txt';
const ALARM = 'unslop-refresh-list';

async function refreshList() {
  try {
    const res = await fetch(LIST_URL, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    await chrome.storage.local.set({ communityList: text, communityUpdated: Date.now(), communityError: '' });
    return { ok: true };
  } catch (e) {
    const error = String((e && e.message) || e);
    await chrome.storage.local.set({ communityError: error });
    return { ok: false, error };
  }
}

function setup() {
  chrome.alarms.create(ALARM, { periodInMinutes: 720 });
  refreshList();
}

chrome.runtime.onInstalled.addListener(setup);
chrome.runtime.onStartup.addListener(setup);
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM) refreshList();
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg && msg.type === 'unslop:refreshList') {
    refreshList().then(sendResponse);
    return true; // keep the channel open for the async reply
  }
});
