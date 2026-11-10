// Cleaner/navigation/linking.ts
import type { LinkingOptions } from '@react-navigation/native';

export const linking: LinkingOptions<any> = {
  prefixes: [
    'swipeklin-cleaner://',
    'https://dev.swipeklin.com',
    'https://swipeklin.com',
  ],
  config: {
    screens: {
      Auth: {
        screens: {
          Welcome: 'welcome',
          Login: 'login',
          SignupEmail: 'signup',
          VerifyOtp: 'verify-otp',
          CreatePassword: 'create-password',
          ForgotPassword: 'forgot-password',
        },
      },
      Main: {
        screens: {
          Tabs: {
            screens: {
              Home: 'home',
              History: 'history',
              Payments: 'payments',
              Profile: 'me',
            },
          },
          historydetails: 'history/:data',
          chatroom: 'chat',
        },
      },
    },
  },
};

export default linking;