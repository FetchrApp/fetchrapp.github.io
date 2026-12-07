(function () {
  try {
    const saved = localStorage.getItem('fetchr_theme');
    if (saved === 'light' || saved === 'dark') {
      document.documentElement.setAttribute('data-theme', saved);
    }
  } catch {}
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

function loadPageAds(adsPath) {
  if (!document.getElementById('siteTopAd') && !document.getElementById('siteBottomAd')) return;
  fetch(adsPath).then(r => r.json()).then(ads => {
    if (!Array.isArray(ads) || !ads.length) return;
    const topAd = ads.find(a => a.type === 'leaderboard') || ads[0];
    const botAd = ads.find(a => a.type === 'banner' || a.type === 'inline') || ads[0];
    _renderAd('siteTopAd', topAd);
    _renderAd('siteBottomAd', botAd);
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
