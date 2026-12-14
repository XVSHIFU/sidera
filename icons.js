const icons = {
  pencil:'<path d="M14.8 4.5 17 2.4a1.7 1.7 0 0 1 2.4 0l2.1 2.1a1.7 1.7 0 0 1 0 2.4l-2.1 2.2m-4.6-4.6-11 11L2 22l6.4-1.9 11-11m-4.6-4.6 4.6 4.6"/>',
  signal:'<path d="M1 12h5l4-9 4 18 4-9h5"/>',
  bookmark:'<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.8L5 21V4a1 1 0 0 1 1-1Z"/>',
  saveMap:'<path d="M12 3v12m-4-4 4 4 4-4M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
  folder:'<path d="M3 18V6c0-1.2 1-2 2-2h5l2 3h7c1.2 0 2 1 2 2v1M4 20h14a2 2 0 0 0 2-1.5l2-7.5H6l-3 7c-.3 1 .2 2 1 2Z"/>',
  book:'<path d="M12 6C9.5 4 5 3.6 2 4.4v15c3-.8 7.5-.4 10 1.6 2.5-2 7-2.4 10-1.6v-15C19 3.6 14.5 4 12 6Zm0 0v15"/>',
  go:'<path d="M3 12h17m-7-7 7 7-7 7"/>',
  back:'<path d="M21 12H4m7 7-7-7 7-7"/>',
  external:'<path d="M5 19 19 5M6 5h13v13"/>',
  shield:'<path d="M12 2 3 6v6c0 4 5 8 9 10 4-2 9-6 9-10V6L12 2Z"/><path d="m8 12 3 3 5-6"/>',
  galaxy:'<path d="M3 14c-1-5.8 3.6-10.1 9.4-9.6 4.9.4 7.2 4.4 5.6 8.1-1 2.4-3.4 3.3-5.6 2.3"/><path d="M21 10c1 5.8-3.6 10.1-9.4 9.6C6.7 19.2 4.4 15.2 6 11.5c1-2.4 3.4-3.3 5.6-2.3"/><circle cx="12" cy="12" r="1.45" stroke="none" fill="currentColor"/>',
  fit:'<path d="M3 8V5a2 2 0 0 1 2-2h3m8 0h3a2 2 0 0 1 2 2v3m0 8v3a2 2 0 0 1-2 2h-3m-8 0H5a2 2 0 0 1-2-2v-3"/><path fill="currentColor" stroke="none" d="m12 5.7 1.65 4.65L18.3 12l-4.65 1.65L12 18.3l-1.65-4.65L5.7 12l4.65-1.65Z"/>',
  year:'<path d="M4 4h10m6 7v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2M6 16l3-4 3 2 4-5"/><path d="m18 1 1.2 3.6L23 6l-3.8 1.2L18 11l-1.2-3.8L13 6l3.8-1.4Z" stroke-width="1.1" fill="currentColor"/>',
  moon:'<path d="M19.9 14.8A8.7 8.7 0 0 1 9.2 4.1a8.6 8.6 0 1 0 10.7 10.7Z"/><path stroke="none" fill="currentColor" d="M16.6.3 18 5l4.7 1.6L18 8l-1.4 4.8L15 8l-4.6-1.4L15 5Z"/>',
  film:'<rect x="2.5" y="4" width="19" height="16" rx="3"/><path d="M3 8h18M7 4v4m5-4v4m5-4v4"/><path fill="currentColor" stroke-width="1" d="M10 11l5 3-5 3Z"/>',
  photo:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M4 16l5-5 4 4 3-3 5 5"/><circle cx="15.7" cy="8.5" r="1"/>',
  clock:'<path d="M3 5v5h5M3.6 9a9 9 0 1 1 .15 6.6M12 7v5l3.2 1.9"/>',
  search:'<circle cx="10.6" cy="10.6" r="6.9"/><path d="m16 16 5 5"/>',
  plus:'<path d="M5 12h14M12 5v14"/>',
  minus:'<path d="M5 12h14"/>',
  check:'<path d="m4 12 5 5L20 6"/>',
  up:'<path d="m6 15 6-6 6 6"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  list:'<path d="M9.8 5.5H21m-11.2 6.5H21m-11.2 6.5H21"/><g stroke="none" fill="currentColor"><circle r="1.55" cx="4" cy="5.5"/><circle r="1.55" cx="4" cy="12"/><circle r="1.55" cx="4" cy="18.5"/></g>',
  github:'<path stroke="none" fill="currentColor" d="M12 .6a11.7 11.7 0 0 0-3.7 22.8c.6.1.8-.2.8-.56v-2.2c-3.25.72-3.94-1.38-3.94-1.38-.53-1.35-1.3-1.7-1.3-1.7-1.06-.73.08-.72.08-.72 1.18.08 1.8 1.2 1.8 1.2 1.05 1.8 2.74 1.28 3.41.98.11-.76.41-1.28.75-1.57-2.6-.3-5.33-1.3-5.33-5.8 0-1.28.46-2.34 1.2-3.16-.1-.3-.51-1.5.12-3.1 0 0 .98-.33 3.22 1.18a11.05 11.05 0 0 1 5.86 0c2.24-1.51 3.22-1.18 3.22-1.18.63 1.6.22 2.8.11 3.1.75.82 1.2 1.88 1.2 3.16 0 4.51-2.73 5.5-5.34 5.8.42.37.8 1.08.8 2.18v3.2c0 .35.22.67.82.56A11.7 11.7 0 0 0 12 .6Z"/>',
  constellation:'<g stroke-width="1.65"><path d="m4.8 16 3.3-9.3 6 5 4.8-6M5.4 17l8.3-4.2 4.3 5.4"/><circle cx="4" cy="18" r="1.8"/><circle cx="8.4" cy="5" r="1.85"/><circle cx="14.4" cy="12" r="1.8"/><circle cx="19.2" cy="19.3" r="1.7"/><circle cx="20" cy="4" r="1.45"/></g>',
  orbit:'<path d="M18.5 7.1A8.3 8.3 0 0 1 6.4 18.5M4 14.7A8.3 8.3 0 0 1 14.6 4M5 10C1 14.7.4 17 1.7 18.1c1.3 1.1 7.2-.6 12.5-3.8 4.3-2.5 6.7-4.4 7.7-6.5"/><path fill="currentColor" stroke="none" d="M19.2.8l1 3.3 3.6 1.2-3.6 1-1.1 3.5-1-3.5-3.4-1.1L18 4.1Z"/>',
  full:'<path d="M9 4H5a1 1 0 0 0-1 1v4m11-5h4a1 1 0 0 1 1 1v4M4 15v4a1 1 0 0 0 1 1h4m11-5v4a1 1 0 0 1-1 1h-4"/>',
  shrink:'<path d="M9 3v6H3M15 3v6h6M3 15h6v6M21 15h-6v6"/>',
  target:'<circle cx="12" cy="12" r="7.6"/><circle cx="12" cy="12" r="2.5"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4"/>',
  settings:'<path d="M3 7h4m4 0h10M3 17h10m4 0h4"/><circle cx="9" cy="7" r="2.35"/><circle cx="15" cy="17" r="2.35"/>',
  link:'<path d="m9 15 6-6M7 11l-2 2a4.3 4.3 0 1 0 6 6l2-2m-2-10 2-2a4.3 4.3 0 1 1 6 6l-2 2"/>',
  refresh:'<path d="M21 4v6h-6M3 20v-6h6M20.8 10a9 9 0 0 0-15.7-4M3.2 14a9 9 0 0 0 15.7 4"/>',
  star:'<path fill="currentColor" stroke-width="1" d="m12 2 3.15 6.36 7.02 1.02-5.09 4.95 1.21 6.98L12 18l-6.29 3.31 1.21-6.98-5.09-4.95 7.02-1.02Z"/>',
  glint:'<path fill="currentColor" stroke="none" d="M12 0c1.3 9.8 2.5 10.6 12 12-9.5 1.4-10.7 2.2-12 12C10.7 14.2 9.5 13.4 0 12 9.5 10.6 10.7 9.8 12 0Z"/>',
  fork:'<circle r="2.3" cx="6" cy="5"/><circle r="2.3" cx="18" cy="5"/><circle r="2.3" cx="12" cy="19"/><path d="M6 7.3V9q0 3 3 3h6q3 0 3-3V7.3M12 12v4.7"/>',
  play:'<path fill="currentColor" stroke="none" d="M5 4.8q0-2.2 2-1l12.5 7q2 1.2 0 2.4L7 20.3q-2 1-2-1Z"/>',
  pause:'<path stroke-width="4" d="M8 5v14m8-14v14"/>',
  prev:'<path fill="currentColor" stroke="none" d="M5 4h2v16H5zm14 1v14c0 1.1-.6 1.6-1.7.8l-9-6.6a1.5 1.5 0 0 1 0-2.4l9-6.6C18.4 3.4 19 4 19 5"/>',
  next:'<path fill="currentColor" stroke="none" d="M19 4h-2v16h2zM5 5v14c0 1.1.6 1.6 1.7.8l9-6.6a1.5 1.5 0 0 0 0-2.4l-9-6.6C5.6 3.4 5 4 5 5"/>'
};
export const icon=key=>'<svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" fill="none" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+icons[key]+'</svg>';
export function setupIcons() {
  for(const t of document.querySelectorAll('[data-icon]')) t.innerHTML=icon(t.dataset.icon);
  let ticks='';
  for(let a=0;a<360;a+=7.5) ticks+='<path transform="rotate('+a+')" d="M0 -26V-'+(a%90===0?19:a%30===0?21:23)+'"/>';
  document.querySelector('#rose').innerHTML='<svg viewBox="-28 -28 56 56" fill="none" aria-hidden="true"><g stroke="#c1cde4" stroke-width="1" opacity=".72">'+ticks+'</g><circle r="21" stroke="#c0d6ff" stroke-opacity=".18"/><g transform="rotate(24)"><path d="M0-22 4 0 0-2-4 0Z" fill="#fbe4b0"/><path d="M0 22 4 0 0 2-4 0Z" fill="#bec7da"/><path opacity=".65" fill="#b2c4e2" d="M-17 0-4-2-6 0-4 2ZM17 0 4-2 6 0 4 2Z"/></g></svg>';
}
