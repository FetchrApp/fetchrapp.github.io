(function () {
  try {
    const saved = localStorage.getItem('fetchr_theme');
    if (saved === 'light' || saved === 'dark') {
      document.documentElement.setAttribute('data-theme', saved);
    }
  } catch {}
  if (window.location && /^https?:/i.test(window.location.protocol) && /\/index\.html$/i.test(window.location.pathname)) {
    try {
      const clean = window.location.pathname.replace(/\/index\.html$/i, '/') + window.location.search + window.location.hash;
      window.history.replaceState(null, '', clean);
    } catch {}
  }
})();

function toggleTheme() {
  const cur = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  const next = cur === 'light' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', next);
  try { localStorage.setItem('fetchr_theme', next); } catch {}
  const btn = document.getElementById('themeToggleBtn');
  if (btn) btn.textContent = next === 'light' ? '🌙' : '☀';
}

function toggleMobileNav() {
  const nl = document.getElementById('navLinks');
  if (nl) nl.classList.toggle('open');
}

function replaceBrokenIcon(img) {
  const d = document.createElement('div');
  d.className = 'sw-img-empty';
  const sz = img.dataset.size;
  if (sz) { d.style.width = sz + 'px'; d.style.height = sz + 'px'; }
  d.textContent = img.dataset.initial || 'S';
  img.replaceWith(d);
}

function showSiteToast(msg) {
  let t = document.getElementById('siteToast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'siteToast';
    t.className = 'site-toast';
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}

function copyLinkBtn(url, label) {
  const full = url ? new URL(url, window.location.href).href : window.location.href;
  if (navigator.share) {
    navigator.share({ title: label || document.title, url: full }).catch(() => {});
  } else if (navigator.clipboard) {
    navigator.clipboard.writeText(full).then(() => showSiteToast('Link copied to clipboard!')).catch(() => {});
  }
}

function _escAd(s) {
  return String(s || '').replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
}

function _normalizeAdAnchors(root, fallbackTitle) {
  if (!root) return;
  root.querySelectorAll('a').forEach(a => {
    const txt = (a.textContent || '').replace(/\s+/g, ' ').trim();
    if (!txt) {
      const img = a.querySelector('img[alt]');
      const label = (img && img.getAttribute('alt') || fallbackTitle || 'Sponsored Offer').trim();
      if (!a.getAttribute('aria-label')) a.setAttribute('aria-label', label);
      if (!a.getAttribute('title')) a.setAttribute('title', label);
      const span = document.createElement('span');
      span.className = 'sr-only';
      span.textContent = label;
      a.appendChild(span);
    }
  });
}

function _renderAd(elId, ad) {
  const el = document.getElementById(elId);
  if (!el || !ad) return;
  if (ad.html_content && ad.html_content.trim()) {
    el.innerHTML = '<div class="ad-slot"><span class="ad-pill">Sponsored</span><div class="ad-slot-html">' + ad.html_content + '</div></div>';
    _normalizeAdAnchors(el, ad.title || 'Sponsored Offer');
    return;
  }
  const img = ad.image_url ? '<img src="' + _escAd(ad.image_url) + '" alt="" loading="lazy" style="max-width:72px;max-height:56px;width:auto;height:auto;object-fit:contain;border-radius:10px;margin:0;" onerror="this.style.display=\'none\'">' : '';
  el.innerHTML = '<div class="ad-slot">' + img
    + '<div style="flex:1;min-width:180px;"><div style="display:flex;align-items:center;gap:8px;margin-bottom:3px;"><span class="ad-pill">Sponsored</span><strong>' + _escAd(ad.title || 'Featured') + '</strong></div>'
    + '<div style="color:var(--muted);font-size:0.86rem;">' + _escAd(ad.description || '') + '</div></div>'
    + '<a class="btn btn-primary btn-sm" href="' + _escAd(ad.click_url || '#') + '" target="_blank" rel="noopener noreferrer sponsored">Learn More →</a></div>';
}

function _isWebsiteAd(ad) {
  if (!ad || (ad.status && ad.status !== 'active')) return false;
  const p = String(ad.platform || 'all').toLowerCase();
  return p === 'all' || p === 'website' || p === 'web';
}

function _websiteAdScore(ad) {
  const p = String(ad.platform || 'all').toLowerCase();
  const platWeight = p === 'website' ? 200 : (p === 'web' ? 100 : 0);
  return platWeight + (Number(ad.priority) || 0);
}

function _renderFloatingAd(ad) {
  if (!ad || document.getElementById('siteFloatingAd')) return;
  try { if (sessionStorage.getItem('fetchr_hide_float_' + ad.id) === '1') return; } catch {}
  const box = document.createElement('aside');
  box.id = 'siteFloatingAd';
  box.className = 'floating-ad';
  box.setAttribute('aria-label', 'Sponsored');
  if (ad.html_content && ad.html_content.trim()) {
    box.innerHTML = '<div style="flex:1;min-width:0;">' + ad.html_content + '</div><button type="button" class="floating-ad-close" aria-label="Dismiss">×</button>';
  } else {
    box.innerHTML = '<div style="flex:1;min-width:0;"><div style="display:flex;align-items:center;gap:6px;margin-bottom:2px;"><span class="ad-pill">Sponsored</span><strong style="font-size:0.86rem;">'
      + _escAd(ad.title || 'Featured') + '</strong></div><div style="font-size:0.78rem;color:var(--muted);">'
      + _escAd(ad.description || '') + '</div></div>'
      + '<a class="btn btn-primary btn-sm" href="' + _escAd(ad.click_url || '#') + '" target="_blank" rel="noopener noreferrer sponsored">Open</a>'
      + '<button type="button" class="floating-ad-close" aria-label="Dismiss">×</button>';
  }
  const closeBtn = box.querySelector('.floating-ad-close');
  if (closeBtn) {
    closeBtn.onclick = () => {
      box.remove();
      try { sessionStorage.setItem('fetchr_hide_float_' + ad.id, '1'); } catch {}
    };
  }
  document.body.appendChild(box);
}

function loadPageAds(adsPath) {
  const topEl = document.getElementById('siteTopAd');
  const botEl = document.getElementById('siteBottomAd');
  if (!topEl && !botEl) return;
  fetch(adsPath).then(r => r.json()).then(ads => {
    if (!Array.isArray(ads) || !ads.length) {
      if (topEl) topEl.style.display = 'none';
      if (botEl) botEl.style.display = 'none';
      return;
    }
    const eligible = ads.filter(_isWebsiteAd).sort((a, b) => _websiteAdScore(b) - _websiteAdScore(a));
    if (!eligible.length) {
      if (topEl) topEl.style.display = 'none';
      if (botEl) botEl.style.display = 'none';
      return;
    }
    const topAd = eligible.find(a => a.type === 'leaderboard')
      || eligible.find(a => a.type === 'inline' || a.type === 'banner')
      || eligible[0];
    const botAd = eligible.find(a => (a.type === 'banner' || a.type === 'inline') && a.id !== (topAd && topAd.id))
      || eligible.find(a => a.id !== (topAd && topAd.id))
      || eligible.find(a => a.type === 'banner' || a.type === 'inline')
      || topAd;
    if (topEl && !topEl.dataset.locked) _renderAd('siteTopAd', topAd);
    if (botEl && !botEl.dataset.locked) _renderAd('siteBottomAd', botAd);
    const floatAd = eligible.find(a => a.type === 'floating');
    if (floatAd) _renderFloatingAd(floatAd);
  }).catch(() => {});
}

document.addEventListener('DOMContentLoaded', () => {
  const btn = document.getElementById('themeToggleBtn');
  if (btn) {
    const cur = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    btn.textContent = cur === 'light' ? '🌙' : '☀';
  }
  const ua = (navigator.userAgent || '').toLowerCase();
  let detected = '';
  if (ua.includes('android')) detected = 'android';
  else if (ua.includes('windows')) detected = 'windows';
  else if (ua.includes('mac os') || ua.includes('macintosh')) detected = 'macos';
  else if (ua.includes('linux')) detected = 'linux';

  const osHint = document.getElementById('osHint');
  if (osHint && detected) {
    const labels = { android: 'Android', windows: 'Windows', macos: 'macOS', linux: 'Linux' };
    osHint.textContent = 'Detected system: ' + labels[detected] + ' — recommended build highlighted on Downloads.';
  }
  if (detected) {
    const osCard = document.querySelector('[data-platform="' + detected + '"]');
    if (osCard) {
      osCard.classList.add('recommended-os');
      const slot = osCard.querySelector('.os-rec-slot');
      if (slot) slot.innerHTML = '<span class="badge badge-oss">Recommended for your device</span>';
    }
  }
  const clk = document.getElementById('serverClock');
  if (clk && clk.dataset.serverTs) {
    const baseMs = Date.parse(clk.dataset.serverTs);
    if (!Number.isNaN(baseMs)) {
      const startedAt = Date.now();
      const renderClock = () => {
        const now = new Date(baseMs + (Date.now() - startedAt));
        const iso = now.toISOString().replace('T', ' ').slice(0, 19);
        clk.textContent = 'Server Time: ' + iso + ' UTC';
      };
      renderClock();
      setInterval(renderClock, 1000);
    }
  }
  initLiveReleaseTracker();
});

function _formatReleaseAge(days) {
  if (days < 1) return 'Today';
  const d = Math.floor(days);
  return d === 1 ? '1d ago' : d + 'd ago';
}

function _applyReleaseNewBadge(publishedAtIso, tagName, windowDays) {
  const daysLimit = windowDays || 10;
  if (!publishedAtIso) return;
  const pubMs = Date.parse(publishedAtIso);
  if (Number.isNaN(pubMs)) return;
  const ageDays = (Date.now() - pubMs) / 86400000;
  const isNew = ageDays >= -1 && ageDays <= daysLimit;
  const label = 'NEW' + (tagName ? ' • ' + tagName : '') + ' (' + _formatReleaseAge(Math.max(0, ageDays)) + ')';
  document.querySelectorAll('[data-new-release-badge]').forEach(el => {
    if (isNew) {
      el.textContent = label;
      el.style.display = 'inline-flex';
      el.title = 'Published ' + new Date(pubMs).toLocaleDateString() + ' — shown for ' + daysLimit + ' days after each release';
    } else {
      el.style.display = 'none';
    }
  });
  const dateEl = document.getElementById('liveReleaseDate');
  if (dateEl) {
    dateEl.textContent = new Date(pubMs).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  }
}

function _applyLiveReleaseData(releases, repoSlug) {
  if (!Array.isArray(releases) || !releases.length) return;
  let totalDownloads = 0;
  const platCounts = { android: 0, windows: 0, macos: 0, linux: 0, ipa: 0 };
  const latestAssets = {};
  const latest = releases[0];
  const latestTag = (latest && (latest.tag_name || latest.name)) || '';
  const latestPub = (latest && latest.published_at) || '';

  releases.forEach((rel, idx) => {
    const assets = Array.isArray(rel.assets) ? rel.assets : [];
    assets.forEach(a => {
      const n = String(a.name || '').toLowerCase();
      const cnt = Number(a.download_count) || 0;
      totalDownloads += cnt;
      let pk = '';
      if (n.endsWith('.apk') || n.endsWith('.aab')) pk = 'android';
      else if (n.endsWith('.exe') || n.endsWith('.msix') || (n.includes('windows') && n.endsWith('.zip'))) pk = 'windows';
      else if (n.endsWith('.dmg') || (n.includes('macos') && (n.endsWith('.zip') || n.endsWith('.tar.gz')))) pk = 'macos';
      else if (n.endsWith('.appimage') || n.endsWith('.deb') || (n.includes('linux') && n.endsWith('.tar.gz'))) pk = 'linux';
      else if (n.endsWith('.ipa')) pk = 'ipa';
      if (pk) {
        platCounts[pk] += cnt;
        if (idx === 0 && !latestAssets[pk] && a.browser_download_url) {
          latestAssets[pk] = a.browser_download_url;
        }
      }
    });
  });

  const fmt = n => Number(n || 0).toLocaleString();
  const dlEl = document.getElementById('liveTotalDownloads');
  if (dlEl && totalDownloads > 0) dlEl.textContent = fmt(totalDownloads);
  const homeDlEl = document.getElementById('homeLiveDownloads');
  if (homeDlEl && totalDownloads > 0) homeDlEl.textContent = fmt(totalDownloads);
  const verEl = document.getElementById('liveLatestVersion');
  if (verEl && latestTag) verEl.textContent = latestTag.startsWith('v') ? latestTag : 'v' + latestTag;
  const relCountEl = document.getElementById('liveReleaseCount');
  if (relCountEl) relCountEl.textContent = fmt(releases.length);
  const dlTitle = document.getElementById('downloadsHeading');
  if (dlTitle && latestTag) {
    dlTitle.textContent = 'Download Fetchr ' + (latestTag.startsWith('v') ? latestTag : 'v' + latestTag);
  }
  const heroPill = document.getElementById('homeHeroVersion');
  if (heroPill && latestTag) {
    heroPill.textContent = 'Release ' + (latestTag.startsWith('v') ? latestTag : 'v' + latestTag);
  }
  const statusEl = document.getElementById('liveSyncStatus');
  if (statusEl) {
    statusEl.textContent = 'Live from GitHub Releases (' + repoSlug + ')';
  }
  document.querySelectorAll('[data-dl-platform]').forEach(el => {
    const pk = el.getAttribute('data-dl-platform');
    if (pk && platCounts[pk] > 0) {
      el.textContent = fmt(platCounts[pk]) + ' downloads';
      el.style.display = 'inline-flex';
    }
  });
  Object.keys(latestAssets).forEach(pk => {
    const card = document.querySelector('[data-platform="' + pk + '"]');
    if (!card) return;
    const btn = card.querySelector('a.btn-primary');
    if (btn && latestAssets[pk]) {
      btn.href = latestAssets[pk];
    }
  });
  if (latestPub) _applyReleaseNewBadge(latestPub, latestTag, 10);
}

function initLiveReleaseTracker() {
  const host = document.querySelector('[data-gh-releases-repo]');
  if (!host) return;
  const repoSlug = (host.getAttribute('data-gh-releases-repo') || '').trim();
  const fallbackDate = (host.getAttribute('data-release-date') || '').trim();
  const fallbackVer = (host.getAttribute('data-release-version') || '').trim();
  if (fallbackDate) {
    _applyReleaseNewBadge(fallbackDate, fallbackVer ? ('v' + fallbackVer.replace(/^v/i, '')) : '', 10);
  }
  if (!repoSlug || repoSlug.indexOf('/') === -1) return;

  const cacheKey = 'fetchr_gh_releases_' + repoSlug;
  try {
    const cached = JSON.parse(sessionStorage.getItem(cacheKey) || 'null');
    if (cached && cached.ts && (Date.now() - cached.ts) < 600000 && Array.isArray(cached.data)) {
      _applyLiveReleaseData(cached.data, repoSlug);
      return;
    }
  } catch {}

  fetch('https://api.github.com/repos/' + repoSlug + '/releases?per_page=15', {
    headers: { 'Accept': 'application/vnd.github+json' }
  }).then(r => {
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }).then(data => {
    if (!Array.isArray(data) || !data.length) return;
    try { sessionStorage.setItem(cacheKey, JSON.stringify({ ts: Date.now(), data: data })); } catch {}
    _applyLiveReleaseData(data, repoSlug);
  }).catch(() => {});
}

window.__gsearchCache = null;
function _getSiteRoot() {
  return (document.body && document.body.dataset && document.body.dataset.root) ? document.body.dataset.root : '';
}
function openGlobalSearch() {
  let modal = document.getElementById('globalSearchModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'globalSearchModal';
    modal.className = 'gsearch-backdrop';
    modal.innerHTML = '<div class="gsearch-box">'
      + '<div style="display:flex;gap:8px;align-items:center;">'
      + '<input class="sw-input" id="gsearchInput" placeholder="Search software, alternatives, and guides…" aria-label="Search Fetchr">'
      + '<button type="button" class="btn btn-ghost btn-sm" onclick="closeGlobalSearch()">Esc</button>'
      + '</div><div class="gsearch-results" id="gsearchResults"><div style="color:var(--muted);font-size:0.86rem;">Type to search across all software &amp; guides…</div></div></div>';
    modal.addEventListener('click', e => { if (e.target === modal) closeGlobalSearch(); });
    document.body.appendChild(modal);
    document.getElementById('gsearchInput').addEventListener('input', runGlobalSearch);
  }
  modal.classList.add('open');
  const inp = document.getElementById('gsearchInput');
  if (inp) { inp.focus(); inp.select(); }
  if (!window.__gsearchCache) {
    const rp = _getSiteRoot();
    Promise.all([
      fetch(rp + 'software.json').then(r => r.json()).catch(() => []),
      fetch(rp + 'articles.json').then(r => r.json()).catch(() => []),
    ]).then(([sw, art]) => {
      window.__gsearchCache = {
        sw: Array.isArray(sw) ? sw : [],
        art: Array.isArray(art) ? art : [],
      };
      runGlobalSearch();
    });
  }
}
function closeGlobalSearch() {
  const m = document.getElementById('globalSearchModal');
  if (m) m.classList.remove('open');
}
function runGlobalSearch() {
  const box = document.getElementById('gsearchResults');
  const inp = document.getElementById('gsearchInput');
  if (!box || !inp) return;
  const q = (inp.value || '').trim().toLowerCase();
  const data = window.__gsearchCache;
  if (!data) { box.innerHTML = '<div style="color:var(--muted);font-size:0.86rem;">Loading index…</div>'; return; }
  const rp = _getSiteRoot();
  const hits = [];
  data.art.forEach(a => {
    const hay = (a.title + ' ' + (a.subtitle || '') + ' ' + (a.category || '') + ' ' + (a.target_app || '')).toLowerCase();
    if (!q || hay.includes(q)) hits.push({ kind: 'Guide', title: a.title, sub: a.category || 'Comparison Guide', href: rp + 'articles/' + encodeURIComponent(a.slug) + '.html' });
  });
  data.sw.forEach(s => {
    const hay = (s.name + ' ' + (s.tagline || '') + ' ' + (s.category || '') + ' ' + (s.alternative_to || '')).toLowerCase();
    if (!q || hay.includes(q)) hits.push({ kind: 'Software', title: s.name, sub: (s.category || 'Utilities') + ' • ' + (s.license_type || 'free').toUpperCase(), href: rp + 'software/' + encodeURIComponent(s.slug) + '.html' });
  });
  (data.deals || []).forEach(d => {
    const hay = (d.title + ' ' + (d.merchant_name || '') + ' ' + (d.code || '') + ' ' + (d.category_name || '')).toLowerCase();
    if (!q || hay.includes(q)) hits.push({ kind: 'Deal', title: d.title, sub: (d.merchant_name || 'Offer') + (d.code ? ' • Code: ' + d.code : ''), href: rp + 'deals.html' });
  });
  if (!hits.length) {
    box.innerHTML = '<div style="color:var(--muted);font-size:0.86rem;padding:8px;">No matching software or guides found.</div>';
    return;
  }
  box.innerHTML = hits.slice(0, 14).map(h =>
    '<a class="gsearch-item" href="' + _escAd(h.href) + '">'
    + '<div><strong>' + _escAd(h.title) + '</strong><div style="font-size:0.78rem;color:var(--muted);">' + _escAd(h.sub) + '</div></div>'
    + '<span class="badge ' + (h.kind === 'Guide' ? 'badge-oss' : 'badge-active') + '">' + h.kind + '</span></a>'
  ).join('');
}
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openGlobalSearch(); }
  else if (e.key === 'Escape') { closeGlobalSearch(); }
});

window.addEventListener('scroll', () => {
  const b = document.getElementById('backTopBtn');
  if (b) b.style.display = window.scrollY > 320 ? 'block' : 'none';
  const bar = document.getElementById('readProgress');
  if (bar) {
    const h = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = h > 0 ? Math.min(100, Math.round((window.scrollY / h) * 100)) + '%' : '0%';
  }
}, { passive: true });
