/**
 * Public settings for code that runs in the browser. `env.ts` validates the same variables
 * during the build; importing it here would ship Zod (~30 KB gzip) to every visitor.
 */
export const publicEnv = {
  NEXT_PUBLIC_API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL || undefined,
  NEXT_PUBLIC_GA4_MEASUREMENT_ID: process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID || undefined,
};
