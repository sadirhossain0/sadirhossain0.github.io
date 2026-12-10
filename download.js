// One download button that fits the visitor's device, plus every platform's link.
// Usage: <body data-app="nimbus|tv">; elements:
//   [data-dl=auto]      the main button: label, link and note for this device
//   [data-label] [data-note] [data-alt]   inside it or anywhere: filled for this device
//   [data-dl=android|windows|mac|mac-intel|linux|webos|web]   fixed links
//   [data-ver]          "1.5.0"   [data-size=android] etc.  "3 MB"
//   [data-os=windows]   gets .is-you when it's the visitor's platform
{
  const APPS = {
    nimbus: { name: 'Nimbus', repo: 'sadirhossain0/nimbus', web: 'https://sadirhossain0.github.io/nimbus/' },
    tv: { name: 'Nimbus TV', repo: 'sadirhossain0/nimbus-tv', web: 'https://sadirhossain0.github.io/nimbus-tv/' },
  };
  const app = APPS[document.body.dataset.app] || APPS.nimbus;
  const releases = `https://github.com/${app.repo}/releases/latest`;
  const ua = navigator.userAgent;
  const touch = navigator.maxTouchPoints || 0;

  function platform() {
    if (/Web0S|webOS|NetCast/i.test(ua)) return 'webos';
    if (/Android/i.test(ua)) return 'android';
    if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touch > 1)) return 'ios'; // iPadOS says "Macintosh"
    if (/Windows/.test(ua)) return 'windows';
    if (/Macintosh|Mac OS X/.test(ua)) return 'mac';
    if (/CrOS/.test(ua)) return 'chromeos';
    if (/Linux/.test(ua)) return 'linux';
    return 'other';
  }
  // Apple silicon unless the browser says Intel (Chrome's client hints, or the WebGL renderer).
  async function macIsIntel() {
    try {
      const h = await navigator.userAgentData?.getHighEntropyValues?.(['architecture']);
      if (h?.architecture) return h.architecture === 'x86';
    } catch {}
    try {
      const gl = document.createElement('canvas').getContext('webgl');
      const ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
      const r = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '';
      if (/Intel|AMD|Radeon/i.test(r)) return true;
    } catch {}
    return false;
  }

  const os = platform();
  const links = { android: releases, windows: releases, mac: releases, 'mac-intel': releases, linux: releases, webos: releases, web: app.web };
  const sizes = {};
  const MB = (b) => (b >= 1048576 ? Math.round(b / 1048576) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');

  const COPY = {
    android: { label: 'Download for Android', note: app.name === 'Nimbus TV' ? 'For Android TV, Google TV and phones. Android asks once to allow installs from your browser.' : 'Android asks once to allow installs from your browser.' },
    windows: { label: 'Download for Windows', note: 'Windows 10 and 11. If SmartScreen appears: More info → Run anyway.' },
    mac: { label: 'Download for Mac', note: 'Apple silicon. The first time: System Settings → Privacy & Security → Open Anyway.', alt: ['Intel Mac?', 'mac-intel'] },
    'mac-intel': { label: 'Download for Mac (Intel)', note: 'The first time: System Settings → Privacy & Security → Open Anyway.', alt: ['Apple silicon?', 'mac'] },
    linux: { label: 'Download for Linux', note: 'AppImage: make it executable and run it. A .deb is on the Releases page too.' },
    webos: { label: 'Get the LG TV package', note: 'Experimental. Needs Developer Mode on the TV; the steps are on GitHub.' },
    web: { label: 'Open the web app', note: os === 'ios' ? 'Runs in Safari. Share → Add to Home Screen to keep it.' : 'Runs in your browser, nothing to install.' },
  };
  let mine = { android: 'android', windows: 'windows', mac: 'mac', linux: 'linux', webos: app.name === 'Nimbus TV' ? 'webos' : 'web' }[os] || 'web';

  function paint() {
    const c = COPY[mine];
    document.querySelectorAll('[data-dl]').forEach((a) => {
      const k = a.dataset.dl === 'auto' ? mine : a.dataset.dl;
      a.href = links[k] || releases;
      if (k !== 'web') a.removeAttribute('target');
    });
    document.querySelectorAll('[data-label]').forEach((e) => (e.textContent = c.label));
    document.querySelectorAll('[data-note]').forEach((e) => (e.textContent = c.note));
    document.querySelectorAll('[data-alt]').forEach((e) => {
      e.hidden = !c.alt;
      if (c.alt) { e.textContent = c.alt[0]; e.onclick = (ev) => { ev.preventDefault(); mine = c.alt[1]; paint(); }; }
    });
    document.querySelectorAll('[data-os]').forEach((e) => e.classList.toggle('is-you', e.dataset.os === mine || (mine === 'mac-intel' && e.dataset.os === 'mac')));
    document.querySelectorAll('[data-size]').forEach((e) => (e.textContent = sizes[e.dataset.size] || ''));
  }
  paint();
  if (os === 'mac') macIsIntel().then((intel) => { if (intel) { mine = 'mac-intel'; paint(); } });

  fetch(`https://api.github.com/repos/${app.repo}/releases/latest`)
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then((rel) => {
      const ver = String(rel.tag_name || '').replace(/^v/, '');
      document.querySelectorAll('[data-ver]').forEach((e) => (e.textContent = ver));
      const pick = { android: /\.apk$/, windows: /\.exe$/, mac: /mac-arm64\.dmg$/, 'mac-intel': /mac-x64\.dmg$/, linux: /\.AppImage$/, webos: /\.ipk$/ };
      for (const [k, re] of Object.entries(pick)) {
        const a = (rel.assets || []).find((x) => re.test(x.name));
        if (a) { links[k] = a.browser_download_url; sizes[k] = MB(a.size); }
      }
      paint();
    })
    .catch(() => {}); // offline or rate-limited: the buttons open the Releases page
}
