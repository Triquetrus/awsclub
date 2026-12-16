import type { RegistrationStatus, SiteConfig } from '../config/siteConfig';

export interface FormUrlValidationResult {
  valid: boolean;
  normalizedUrl: string | null;
  reason?: string;
}

/**
 * Allows only legitimate HTTPS Google Forms responder URLs:
 * - https://docs.google.com/forms/d/e/<id>/viewform
 * - https://forms.gle/<shortId>
 * Rejects edit/admin URLs, non-HTTPS protocols, and unrelated hosts.
 */
export function validateGoogleFormResponderUrl(rawUrl: string | null | undefined): FormUrlValidationResult {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return { valid: false, normalizedUrl: null, reason: 'No form URL configured.' };
  }

  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, normalizedUrl: null, reason: 'Form URL is empty.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, normalizedUrl: null, reason: 'Malformed URL.' };
  }

  if (parsed.protocol !== 'https:') {
    return { valid: false, normalizedUrl: null, reason: 'Form URL must use HTTPS.' };
  }

  const host = parsed.hostname.toLowerCase();
  const path = parsed.pathname;

  if (host === 'docs.google.com') {
    // Reject edit, responses, prefill, or non-responder endpoints explicitly
    if (/\/edit(?:\/|$)/i.test(path) || /\/responses(?:\/|$)/i.test(path)) {
      return { valid: false, normalizedUrl: null, reason: 'Edit and admin Google Forms links are not permitted.' };
    }
    if (!/^\/forms\/d\/e\/[A-Za-z0-9_-]{10,}\/viewform\/?$/.test(path)) {
      return {
        valid: false,
        normalizedUrl: null,
        reason: 'Google Forms responder URL must use /forms/d/e/<id>/viewform.',
      };
    }
    return { valid: true, normalizedUrl: parsed.toString() };
  }

  if (host === 'forms.gle') {
    if (!/^\/[A-Za-z0-9_-]{6,}\/?$/.test(path)) {
      return { valid: false, normalizedUrl: null, reason: 'Invalid forms.gle responder path.' };
    }
    return { valid: true, normalizedUrl: parsed.toString() };
  }

  return {
    valid: false,
    normalizedUrl: null,
    reason: 'Host is not an approved Google Forms responder domain.',
  };
}

export type ApplyResolution =
  | {
      kind: 'redirect';
      statusCode: 302;
      cacheControl: 'no-store';
      location: string;
      message: string;
    }
  | {
      kind: 'closed';
      statusCode: 200;
      cacheControl: 'no-store';
      headline: string;
      message: string;
    }
  | {
      kind: 'missing';
      statusCode: 200;
      cacheControl: 'no-store';
      headline: string;
      message: string;
    }
  | {
      kind: 'invalid';
      statusCode: 400;
      cacheControl: 'no-store';
      headline: string;
      message: string;
    };

export function resolveApplyAction(
  config: Pick<SiteConfig, 'registrationStatus' | 'formResponderUrl'>,
  override?: { status?: RegistrationStatus; url?: string | null },
): ApplyResolution {
  const status = override?.status ?? config.registrationStatus;
  const rawUrl = override && 'url' in override ? override.url : config.formResponderUrl;

  if (status === 'closed') {
    return {
      kind: 'closed',
      statusCode: 200,
      cacheControl: 'no-store',
      headline: 'Registration closed.',
      message:
        'Recruitment signups for this round at RIT have closed. Follow campus announcements for future sessions.',
    };
  }

  if (!rawUrl || !rawUrl.trim()) {
    return {
      kind: 'missing',
      statusCode: 200,
      cacheControl: 'no-store',
      headline: 'Registration link coming soon.',
      message:
        status === 'coming_soon'
          ? 'The recruitment Google Form is being finalized by the RIT student organizing team. Check back soon.'
          : 'The registration form URL has not been added yet. Please check back shortly.',
    };
  }

  const validation = validateGoogleFormResponderUrl(rawUrl);
  if (!validation.valid || !validation.normalizedUrl) {
    return {
      kind: 'invalid',
      statusCode: 400,
      cacheControl: 'no-store',
      headline: 'Registration link unavailable.',
      message:
        validation.reason ||
        'The configured URL failed Google Forms responder validation and was blocked.',
    };
  }

  if (status === 'coming_soon') {
    return {
      kind: 'missing',
      statusCode: 200,
      cacheControl: 'no-store',
      headline: 'Registration link coming soon.',
      message:
        'Registration is not open yet. Once the RIT organizing team opens the round, /apply will forward directly to Google Forms.',
    };
  }

  return {
    kind: 'redirect',
    statusCode: 302,
    cacheControl: 'no-store',
    location: validation.normalizedUrl,
    message: 'Redirecting to the official Google Form for AWS Student Builder Group at RIT.',
  };
}
