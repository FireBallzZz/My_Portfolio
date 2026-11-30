/** Public address of the deployed site. Set NEXT_PUBLIC_SITE_URL in your
 *  hosting provider (e.g. https://forhad.dev). On Vercel the production
 *  domain is picked up automatically as a fallback. */
export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000")
).replace(/\/$/, "");
