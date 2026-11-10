// Customer/src/lib/auth/apple.ts — expected shape

import { Client } from "@/Cleaner/config/client";

export interface AppleLoginArgs {
  identityToken: string;
  fullName?: string;
  email?: string;
}

export const appleLogin = async (args?: AppleLoginArgs) => {
  if (!args?.identityToken) {
    throw new Error('Apple identityToken is required');
  }
  const res = await Client({
    method: 'POST',
    path: '/auth/apple-auth',
    data: {
      id_token: args.identityToken,
      full_name: args.fullName ?? null,
      email: args.email ?? null,
      device_name: 'ios-device',
    },
    processError: false,
  });
  return { user: res.data.user, token: res.data.token };
};