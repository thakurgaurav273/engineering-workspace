import { frontendUrl } from './origins';

/**
 * Platform branding for server-rendered output (transactional emails, API docs), set per
 * deployment via APP_NAME / APP_TAGLINE / APP_LOGO_URL - the API-side twins of the web app's
 * NEXT_PUBLIC_APP_*. Per-organization identity (name, logo) lives on the Organization row.
 *
 * Read on every call rather than at module load: ConfigModule only populates process.env from
 * .env once AppModule is evaluated, after every imported module's top level has already run.
 */
export function getBrand(): { name: string; tagline: string; logoUrl: string } {
  return {
    name: process.env.APP_NAME || 'LoomWork',
    tagline: process.env.APP_TAGLINE || '',
    // PNG rather than the SVG mark: many email clients don't display SVG images.
    logoUrl: absoluteLogoUrl(process.env.APP_LOGO_URL || '/loomwork-icon-192.png'),
  };
}

// Email clients need an absolute URL. A path (e.g. "/logo.png", which the web app serves from
// public/) is resolved against FRONTEND_URL; anything unresolvable means no logo.
function absoluteLogoUrl(logo: string | undefined): string {
  if (!logo) return '';
  try {
    return new URL(logo, frontendUrl()).toString();
  } catch {
    return '';
  }
}
