// ── Tabs ──────────────────────────────────────────────────────────────────
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById('tab-' + tab.dataset.tab).classList.add('active');
  });
});

const grid = document.getElementById('skinGrid');
let appearance = null;

// ── Skins ───────────────────────────────────────────────────────────────
function renderSkins(skins, activeId) {
  grid.innerHTML = '';
  skins.forEach(skin => {
    const card = document.createElement('div');
    card.className = 'skin-card' + (skin.id === activeId ? ' active' : '');
    card.innerHTML = `
      <div class="skin-swatch" style="background:${skin.bg}">
        <span class="dot" style="background:${skin.accent}"></span>
        <span class="line" style="background:${skin.text};opacity:0.5"></span>
      </div>
      <span class="skin-name" style="font-family:'${skin.font}',sans-serif">${skin.name}</span>`;
    card.addEventListener('click', async () => {
      const res = await window.api.skins.apply(skin.id);
      appearance = res.appearance;
      document.querySelectorAll('.skin-card').forEach(c => c.classList.remove('active'));
      card.classList.add('active');
      loadAppearance(appearance);
    });
    grid.appendChild(card);
  });
}

// ── Appearance ──────────────────────────────────────────────────────────
const els = {
  fontFamily: document.getElementById('fontFamily'),
  fontSize:   document.getElementById('fontSize'),
  fontSizeVal:document.getElementById('fontSizeVal'),
  textColor:  document.getElementById('textColor'),
  accentColor:document.getElementById('accentColor'),
  bgColor:    document.getElementById('bgColor'),
  opacity:    document.getElementById('opacity'),
  opacityVal: document.getElementById('opacityVal'),
  radius:     document.getElementById('radius'),
  radiusVal:  document.getElementById('radiusVal'),
};

function loadAppearance(a) {
  els.fontFamily.value = a.fontFamily;
  els.fontSize.value   = a.fontSize;
  els.fontSizeVal.textContent = a.fontSize + 'px';
  els.textColor.value  = a.textColor;
  els.accentColor.value= a.accentColor;
  els.bgColor.value    = a.backgroundColor;
  els.opacity.value    = Math.round((a.opacity ?? 0.92) * 100);
  els.opacityVal.textContent = Math.round((a.opacity ?? 0.92) * 100) + '%';
  els.radius.value     = a.borderRadius ?? 14;
  els.radiusVal.textContent = (a.borderRadius ?? 14) + 'px';
}

function collectAppearance() {
  return {
    fontFamily:      els.fontFamily.value,
    fontSize:        parseFloat(els.fontSize.value),
    textColor:       els.textColor.value,
    accentColor:     els.accentColor.value,
    backgroundColor: els.bgColor.value,
    dimColor:        appearance?.dimColor || '#6a6a6e',
    opacity:         parseInt(els.opacity.value) / 100,
    borderRadius:    parseInt(els.radius.value),
  };
}

let saveTimer = null;
function onAppearanceInput() {
  els.fontSizeVal.textContent = els.fontSize.value + 'px';
  els.opacityVal.textContent  = els.opacity.value + '%';
  els.radiusVal.textContent   = els.radius.value + 'px';
  appearance = collectAppearance();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    window.api.appearance.set(appearance);
    document.querySelectorAll('.skin-card').forEach(c => c.classList.remove('active'));
  }, 120);
}
['fontFamily','fontSize','textColor','accentColor','bgColor','opacity','radius']
  .forEach(id => els[id].addEventListener('input', onAppearanceInput));

// ── General ─────────────────────────────────────────────────────────────
const chkAlwaysOnTop = document.getElementById('chkAlwaysOnTop');
const chkStartOnBoot = document.getElementById('chkStartOnBoot');
const chkAcrylic     = document.getElementById('chkAcrylic');

chkAlwaysOnTop.addEventListener('change', () => window.api.settings.set('alwaysOnTop', chkAlwaysOnTop.checked));
chkStartOnBoot.addEventListener('change', () => window.api.settings.set('openAtLogin', chkStartOnBoot.checked));
chkAcrylic.addEventListener('change',    () => window.api.settings.set('acrylic', chkAcrylic.checked));
document.querySelectorAll('input[name="carry"]').forEach(r => {
  r.addEventListener('change', () => { if (r.checked) window.api.settings.set('carryOverMode', r.value); });
});

// ── Init ────────────────────────────────────────────────────────────────
(async () => {
  const [{ skins, activeId }, app, settings] = await Promise.all([
    window.api.skins.getAll(),
    window.api.appearance.get(),
    window.api.settings.get(),
  ]);
  appearance = app;
  renderSkins(skins, activeId);
  loadAppearance(app);
  chkAlwaysOnTop.checked = settings.alwaysOnTop;
  chkStartOnBoot.checked = settings.openAtLogin;
  chkAcrylic.checked     = settings.acrylic;
  const carry = document.querySelector(`input[name="carry"][value="${settings.carryOverMode}"]`);
  if (carry) carry.checked = true;
})();
