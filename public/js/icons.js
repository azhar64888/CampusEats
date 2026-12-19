// Black and white line icons, drawn as SVG. Use icon('cart').
const ICONS = {
  search: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>',
  cart: '<path d="M3 4h2.500l2.200 11h10.100L20 7.500H6.200"/><circle cx="9" cy="19" r="1.300"/><circle cx="16.500" cy="19" r="1.300"/>',
  clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>',
  check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  user: '<circle cx="12" cy="8.500" r="3.800"/><path d="M4.500 20c.8-3.700 3.600-5.500 7.500-5.500s6.700 1.800 7.500 5.500"/>',
  pot: '<path d="M5 10h14v6.500a3.500 3.500 0 0 1-3.500 3.500h-7A3.500 3.500 0 0 1 5 16.500z"/><path d="M3 10h18M2.500 13H5M19 13h2.500"/><path d="M9.500 7c-.7-.9.7-1.900 0-3M14.500 7c-.7-.9.7-1.900 0-3"/>',
  bag: '<path d="M5.500 8h13l1 12.500h-15z"/><path d="M8.800 10.500V7a3.200 3.200 0 0 1 6.400 0v3.500"/>',
  receipt: '<path d="M6 3.500h12v17l-2-1.400-2 1.400-2-1.400-2 1.400-2-1.400-2 1.400z"/><path d="M9 8h6M9 12h6"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  trash: '<path d="M4.500 7h15M9 7V4.500h6V7M6.500 7l1 13h9l1-13M10 11v5.500M14 11v5.500"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  eye: '<path d="M2.500 12C4.500 8 8 5.500 12 5.500S19.500 8 21.500 12c-2 4-5.500 6.500-9.500 6.500S4.500 16 2.500 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M2.500 12C4.500 8 8 5.500 12 5.500S19.500 8 21.500 12c-2 4-5.500 6.500-9.500 6.500S4.500 16 2.500 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 4l16 16"/>',
  bell: '<path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15z"/><path d="M10 20.500h4"/>',
  star: '<path d="M12 3.500l2.600 5.300 5.900.900-4.200 4.100 1 5.800L12 16.900l-5.300 2.700 1-5.800L3.500 9.700l5.900-.900z"/>',
  edit: '<path d="M4.500 19.500l1-4.500L16 4.500l3.500 3.500L9 18.500z"/><path d="M13.500 7l3.500 3.500"/>',
};

function icon(name, size = 20) {
  return `<svg class="icon" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24">${ICONS[name]}</svg>`;
}
