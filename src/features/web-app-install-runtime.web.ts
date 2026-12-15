import { WebAppInstallController, installationHelp, type InstallPrompt } from './web-app-install';

const browser = typeof window !== 'undefined' ? window : null;
const browserNavigator = typeof navigator !== 'undefined' ? navigator as Navigator & { install?: () => Promise<unknown>; standalone?: boolean } : null;
const nativeInstall = typeof browserNavigator?.install === 'function' ? () => browserNavigator.install!() : undefined;
export const webAppInstall = new WebAppInstallController(nativeInstall);
export const currentInstallationHelp = () => installationHelp(browserNavigator?.userAgent ?? '', browserNavigator?.maxTouchPoints ?? 0);

if (browser) {
  const display = browser.matchMedia('(display-mode: standalone)');
  const syncDisplay = () => { if (display.matches || browserNavigator?.standalone) webAppInstall.markInstalled(); };
  browser.addEventListener('beforeinstallprompt', event => {
    const prompt = event as unknown as Partial<InstallPrompt>;
    if (typeof prompt.prompt === 'function' && prompt.userChoice && typeof prompt.userChoice.then === 'function') webAppInstall.capture(prompt as InstallPrompt);
  });
  browser.addEventListener('appinstalled', () => webAppInstall.markInstalled());
  display.addEventListener('change', syncDisplay);
  syncDisplay();
}
