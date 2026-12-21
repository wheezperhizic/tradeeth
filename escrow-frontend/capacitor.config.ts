import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'im.payme.app',
  appName: 'PayMe',
  webDir: 'public',
  server: {
    url: 'https://payme.im',
    cleartext: false,
  },
};

export default config;