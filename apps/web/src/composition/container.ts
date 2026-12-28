import { createInfrastructure } from '@app/infrastructure';
import type { AppServices } from '@/shared';

interface Configuration {
  supabaseUrl: string;
  supabasePublishableKey: string;
  apiUrl: string;
}

const VARIABLES: Record<keyof Configuration, string> = {
  supabaseUrl: 'NEXT_PUBLIC_SUPABASE_URL',
  supabasePublishableKey: 'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  apiUrl: 'NEXT_PUBLIC_API_URL',
};

export function readConfiguration(values: {
  [Field in keyof Configuration]?: string | undefined;
}): Configuration {
  const missing = (Object.keys(VARIABLES) as (keyof Configuration)[])
    .filter((field) => !values[field])
    .map((field) => VARIABLES[field]);
  if (missing.length > 0) {
    throw new Error(`Missing environment variables: ${missing.join(', ')}`);
  }
  return values as Configuration;
}

/** Browser only: the session and the child mode marker live in its storage. */
export function createAppServices(): AppServices {
  // Next replaces these at build time, so each one has to be written out in full.
  const configuration = readConfiguration({
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
    supabasePublishableKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    apiUrl: process.env.NEXT_PUBLIC_API_URL,
  });
  const { useCases, ports } = createInfrastructure({
    ...configuration,
    storage: window.localStorage,
  });
  return {
    useCases,
    createFamily: (input) => ports.families.createFamily(input),
    registerAccount: (credentials) => ports.auth.signUp(credentials),
  };
}
