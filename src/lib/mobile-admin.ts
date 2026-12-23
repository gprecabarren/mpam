// Match the installed mobile contexts used by Chile3X, including iPad's desktop UA.
export function installedMobileAdmin() {
  const mobile=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (/Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints>1);
  const standalone=(navigator as Navigator & {standalone?:boolean}).standalone===true ||
    matchMedia('(display-mode: standalone)').matches;
  return mobile && standalone;
}
