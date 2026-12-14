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

function _renderAd(elId, ad) {
  const el = document.getElementById(elId);
  if (!el || !ad) return;
  if (ad.html_content && ad.html_content.trim()) {
    el.innerHTML = '<div class="ad-slot"><span class="ad-pill">Sponsored</span><div style="flex:1;">' + ad.html_content + '</div></div>';
    return;
  }
  const img = ad.image_url ? '<img src="' + _escAd(ad.image_url) + '" alt="" loading="lazy" style="width:52px;height:52px;object-fit:cover;border-radius:10px;" onerror="this.style.display=\'none\'">' : '';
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
    if (!Array.isArray(ads) || !ads.length) return;
    const eligible = ads.filter(_isWebsiteAd).sort((a, b) => _websiteAdScore(b) - _websiteAdScore(a));
    if (!eligible.length) return;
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
