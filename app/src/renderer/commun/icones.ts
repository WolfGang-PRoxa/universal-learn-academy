// Icônes des fenêtres de l'hôte : tracés SVG (24 × 24, trait de 1,9) par nom.

export const ICONES = {
  maj: '<path d="M21 12a9 9 0 0 1-15.5 6.3L3 16"/><path d="M3 12A9 9 0 0 1 18.5 5.7L21 8"/><path d="M21 3v5h-5M3 21v-5h5"/>',
  ecran: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
  raccourci:
    '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M9 15V12a3 3 0 0 1 3-3h4m-2.5-2.5L16 9l-2.5 2.5"/>',
  menu: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  dossier: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2Z"/>',
  claude:
    '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8Z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8Z"/>',
  bulle:
    '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.9A8 8 0 1 1 21 12Z"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01"/>',
  livre:
    '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5Z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  arriere:
    '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M7 20h10"/><circle cx="17.5" cy="16.5" r="3.5" fill="currentColor" stroke="none" opacity=".25"/><path d="M17.5 15v1.5l1 1"/>',
  echelle: '<path d="M4 20 20 4"/><path d="M14 4h6v6M10 20H4v-6"/>',
  langue: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  aide: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.2a2.6 2.6 0 0 1 5 .9c0 1.7-2.5 2.2-2.5 3.9M12 17v.5"/>',
  guide: '<path d="M4 20 20 4"/><path d="M14.5 4H20v5.5"/><circle cx="6" cy="6" r="2"/><circle cx="18" cy="18" r="2"/>',
  nuage: '<path d="M17.5 19H7a5 5 0 1 1 1.1-9.9A6 6 0 0 1 19.6 11 4 4 0 0 1 17.5 19z"/>',
  ok: '<path d="M20 6 9 17l-5-5"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  attention: '<path d="M12 3 2 21h20Z"/><path d="M12 10v5M12 18v.5"/>',
  volet: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
} as const;

export type NomIcone = keyof typeof ICONES;
