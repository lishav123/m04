// A light monoline symbol set with solid silhouettes for the route markers.
const paths = {
  passenger:
    '<circle cx="10" cy="7.5" r="3.5" fill="currentColor" stroke="none"/><path d="M2.7 20v-1.5c0-3.6 3-5.6 7.3-5.6s7.3 2 7.3 5.6V20Z" fill="currentColor" stroke="none"/><path d="M16 9h6m-3-3v6" stroke-width="2.2"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/>',
  clock: '<circle cx="12" cy="12" r="9.3"/><path d="M12 6.3V12l3.7 2.2"/>',
  cash: '<rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M2.5 10A5 5 0 0 0 7 5.5m10 0a5 5 0 0 0 4.5 4.5M2.5 14A5 5 0 0 1 7 18.5m10 0a5 5 0 0 1 4.5-4.5"/>',
  camera:
    '<path d="M3.7 6.6H7L9 4h6l2 2.6h3.3A1.7 1.7 0 0 1 22 8.3v10a1.7 1.7 0 0 1-1.7 1.7H3.7A1.7 1.7 0 0 1 2 18.3v-10a1.7 1.7 0 0 1 1.7-1.7Z"/><circle cx="12" cy="13" r="4"/>',
  pause: '<path d="M7 5v14M17 5v14" stroke-width="4.4"/>',
  play: '<path d="m6 4 14 8-14 8Z" fill="currentColor"/>',
  sound: '<path d="M3 9h4l5-5v16l-5-5H3Zm13-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  mute: '<path d="M3 9h4l5-5v16l-5-5H3Zm13 1 5 5m0-5-5 5"/>',
  fuel: '<path d="M2.5 21h12M4 21V4.5c0-1 .6-1.5 1.5-1.5h6c1 0 1.5.5 1.5 1.5V21m0-9h1.5A2.5 2.5 0 0 1 17 14.5V17a2 2 0 0 0 4 0V8l-4-4m-3.8 6h-9m14-4v2.5A1.5 1.5 0 0 0 19.7 10H21"/>',
  horn: '<path d="M3 10h4l6-5v14l-6-5H3Zm14-3 2-2m-2 7h5m-5 5 2 2"/>',
  up: '<path d="m5 13 7-7 7 7M12 6v14" stroke-width="3"/>',
  down: '<path d="m5 11 7 7 7-7M12 18V4" stroke-width="3"/>',
  left: '<path d="m14.5 5-7 7 7 7" stroke-width="3"/>',
  right: '<path d="m9.5 5 7 7-7 7" stroke-width="3"/>',
  brake:
    '<circle cx="12" cy="12" r="7"/><path d="M12 8.5v4.1m0 2.8v.1M4 4.8a11 11 0 0 0 0 14.4m16 0a11 11 0 0 0 0-14.4"/>',
  reset: '<path d="M4 9a8.5 8.5 0 1 1 1 8M4 4v5h5"/>',
  flag: '<path d="M5 22V4c6-4 8 3 15 0v10c-7 3-9-4-15 0"/>',
  check: '<path d="m4 13 5 5L20 6" stroke-width="3"/>',
  meter: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M6 15h2m3 0h2m3 0h2M8 3h8M6 10h12"/>',
}
export type Icon = keyof typeof paths
export function icon(name: Icon) {
  return (
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">' +
    paths[name] +
    '</svg>'
  )
}
