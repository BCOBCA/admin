import { WebAppInstallController, installationHelp } from './web-app-install';

export const webAppInstall = new WebAppInstallController();
export const currentInstallationHelp = () => installationHelp('', 0);
