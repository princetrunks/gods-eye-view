// ShrineTech hub skin (branch shrinetech/hub): the name, subtitle and logo from brand.json, applied once the app has drawn its title.
// Outside the app's own code on purpose, so upstream merges stay clean. No network beyond this app's own /shrinetech/ files.
(async () => {
  const here = document.currentScript?.src || new URL('/shrinetech/skin.js', location.href).href;   // read before the first await
  let brand;
  try { brand = await (await fetch(new URL('brand.json', here))).json(); } catch { return; }
  const logoUrl = new URL('logo-white.png', here).pathname;
  if (brand.title) document.title = brand.title;
  const apply = () => {
    const word = document.getElementById('title-wordmark');
    if (!word) return false;
    if (word.dataset.st !== '1') {
      word.dataset.st = '1';
      word.textContent = `${String(brand.name || '').toUpperCase()} `;
      if (brand.accent) { const s = document.createElement('span'); s.className = 'title-accent'; s.textContent = brand.accent; word.appendChild(s); }
      const img = document.createElement('img'); img.className = 'st-logo'; img.src = logoUrl; img.alt = 'ShrineTech';
      word.parentNode.insertBefore(img, word);
      const sub = document.querySelector('#title-bar .subtitle');
      if (sub && brand.subtitle) sub.textContent = brand.subtitle;
    }
    return true;
  };
  if (apply()) return;
  const mo = new MutationObserver(() => { if (apply()) mo.disconnect(); });
  mo.observe(document.documentElement, { childList: true, subtree: true });
  setTimeout(() => mo.disconnect(), 60000);
})();
