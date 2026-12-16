import { siteConfig } from '../config/siteConfig';
import { validateGoogleFormResponderUrl } from './applyRedirect';

export interface RegisterLinkState {
  isOpen: boolean;
  href: string | null;
  label: string;
}

export function getRegisterLinkState(): RegisterLinkState {
  if (siteConfig.registrationStatus === 'closed') {
    return { isOpen: false, href: null, label: 'Registration closed' };
  }

  const validation = validateGoogleFormResponderUrl(siteConfig.formResponderUrl);
  if (siteConfig.registrationStatus === 'open' && validation.valid && validation.normalizedUrl) {
    return { isOpen: true, href: validation.normalizedUrl, label: 'Register' };
  }

  return { isOpen: false, href: null, label: 'Registration coming soon' };
}
