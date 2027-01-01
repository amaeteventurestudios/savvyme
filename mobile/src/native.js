// The phone side of SavvyMe. build.mjs bundles this into www/native.js, which every page loads before its own script.
// The web code only looks at window.SavvyNative: when it is missing (the website) nothing changes.
import { App } from '@capacitor/app';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Network } from '@capacitor/network';
import { Share } from '@capacitor/share';
import { OFFLINE } from './offline.gen.js';

const FIRST = 100;   // reminder ids 100 to 113: one for each of the next 14 days
const two = n => String(n).padStart(2, '0');
const key = d => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
const has = new Set(OFFLINE);
let online = true;
Network.getStatus().then(s => { online = s.connected; }).catch(() => {});
Network.addListener('networkStatusChange', s => { online = s.connected; });

// With internet, lessons come from the lesson sites (newest version, with the recorded voice). Without it, the first
// week of every course opens from the copy kept inside the app.
function lessonUrl(id, url) {
  if (online || !has.has(id)) return url;
  const u = new URL(url); return `/l/${u.hostname.split('.')[0]}${u.pathname}index.html`;
}

async function clear() {
  await LocalNotifications.cancel({ notifications: [...Array(14)].map((_, k) => ({ id: FIRST + k })) }).catch(() => {});
}
// One reminder a day at the learner's time, skipping today once today's lesson is done. Planned 14 days ahead and
// renewed every time the app opens, so someone who stops using the app stops hearing from it.
async function remind({ on, time, doneToday, streak }, ask = false) {
  if (!on) { await clear(); return true; }
  let p = await LocalNotifications.checkPermissions();
  if (p.display !== 'granted' && ask) p = await LocalNotifications.requestPermissions();
  await clear();
  if (p.display !== 'granted') return false;
  const [h, m] = (time || '18:00').split(':').map(Number), now = new Date(), list = [];
  for (let k = 0; k < 14; k++) {
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + k, h, m);
    if (at <= now || (doneToday && key(at) === key(now))) continue;
    const keep = streak > 1 && !list.length;
    list.push({ id: FIRST + k, title: keep ? `Keep your ${streak}-day streak` : 'Your 5-minute lesson is ready',
      body: 'Open today\'s machine and see how it works.', schedule: { at } });
  }
  if (list.length) await LocalNotifications.schedule({ notifications: list });
  return true;
}

window.SavvyNative = {
  site: 'https://savvyme.amaete.com',
  online: () => online,
  offlineReady: id => has.has(id),
  lessonUrl, remind,
  share: o => Share.share(o),
  onBack: fn => App.addListener('backButton', () => { if (!fn()) App.exitApp(); }),
  onResume: fn => App.addListener('resume', fn),
};
