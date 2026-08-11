// Shared skin pack — the single source of truth for one-click "looks".
// Each skin bundles palette + font + radius + background alpha so a skin can
// be applied in one tap. Used by the main process and handed to renderers
// over IPC (renderers never import this directly).
//
// Token meaning (shared across both widgets):
//   bg      base background colour (hex)
//   text    primary text colour
//   accent  accent — quote author / todo accent / checkmarks / progress
//   dim     muted secondary (numbers, hints, idle controls)
//   font    font-family stack name
//   fontSize  base text size in px
//   radius  corner radius in px
//   opacity background alpha 0..1 (lets acrylic / desktop show through)

const SKINS = [
  {
    id: 'midnight', name: 'Midnight',
    bg: '#1c1c1e', text: '#f0ece2', accent: '#c8a96e', dim: '#6a6a6e',
    font: 'Segoe UI', fontSize: 17, radius: 14, opacity: 0.92,
  },
  {
    id: 'parchment', name: 'Parchment',
    bg: '#efe7d4', text: '#3b3326', accent: '#9c7b46', dim: '#a99e86',
    font: 'Georgia', fontSize: 18, radius: 12, opacity: 0.95,
  },
  {
    id: 'nord', name: 'Nord',
    bg: '#2e3440', text: '#e5e9f0', accent: '#88c0d0', dim: '#717b8c',
    font: 'Segoe UI', fontSize: 17, radius: 14, opacity: 0.93,
  },
  {
    id: 'slate', name: 'Slate',
    bg: '#1b2027', text: '#e6edf3', accent: '#7aa2c0', dim: '#5c6773',
    font: 'Segoe UI', fontSize: 17, radius: 16, opacity: 0.92,
  },
  {
    id: 'solarized', name: 'Solarized',
    bg: '#002b36', text: '#93a1a1', accent: '#b58900', dim: '#586e75',
    font: 'Segoe UI', fontSize: 17, radius: 12, opacity: 0.94,
  },
  {
    id: 'mono', name: 'Mono',
    bg: '#161616', text: '#e8e8e8', accent: '#9a9a9a', dim: '#5a5a5a',
    font: 'Consolas', fontSize: 16, radius: 10, opacity: 0.95,
  },
];

function getSkin(id) {
  return SKINS.find(s => s.id === id) || SKINS[0];
}

// Convert a skin into the Quote widget's appearance object. Any saved
// per-field overrides (custom tweaks) win over the skin's defaults.
function skinToQuoteAppearance(skin, overrides = {}) {
  return {
    fontFamily:      skin.font,
    fontSize:        skin.fontSize,
    textColor:       skin.text,
    authorColor:     skin.accent,
    backgroundColor: skin.bg,
    dimColor:        skin.dim,
    opacity:         skin.opacity,
    borderRadius:    skin.radius,
    padding:         24,
    ...overrides,
  };
}

// Convert a skin into the Todo widget's appearance object.
function skinToTodoAppearance(skin, overrides = {}) {
  return {
    fontFamily:      skin.font,
    fontSize:        Math.max(13, skin.fontSize - 3.5),
    textColor:       skin.text,
    accentColor:     skin.accent,
    backgroundColor: skin.bg,
    dimColor:        skin.dim,
    opacity:         skin.opacity,
    borderRadius:    skin.radius,
    ...overrides,
  };
}

module.exports = { SKINS, getSkin, skinToQuoteAppearance, skinToTodoAppearance };
