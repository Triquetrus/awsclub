export type RegistrationStatus = 'open' | 'closed' | 'coming_soon';

export interface SiteConfig {
  /** Club identity wordmark */
  clubName: string;
  /** Campus / institution label */
  institutionShort: string;
  institutionFull: string;
  /** Active recruitment round label */
  recruitmentRound: string;
  /**
   * Registration state:
   * - 'coming_soon': form URL not yet published or waiting for organizer confirmation
   * - 'open': redirects /apply (302, Cache-Control: no-store) to validated formResponderUrl
   * - 'closed': keeps landing page online and /apply displays "Registration closed."
   */
  registrationStatus: RegistrationStatus;
  /**
   * Deadline in IST, e.g. "28 September 2026, 11:59 PM IST".
   * Keep null until confirmed by the organizing team.
   */
  deadlineIst: string | null;
  /**
   * Verified organizer contact. Keep null until confirmed.
   */
  verifiedContact: {
    label: string;
    href: string;
  } | null;
  /**
   * Approved local RIT college logo asset path. Keep null until supplied.
   */
  ritLogoSrc: string | null;
  /**
   * Official club social/contact channels. Keep null until official club values are provided.
   * Never place personal student emails or response Sheet URLs here.
   */
  officialContacts: {
    instagramUrl: string | null;
    clubEmail: string | null;
  };
  /**
   * Confirmed stable production landing URL (e.g. custom RIT domain, Vercel URL, or Cloudflare Worker URL).
   * Keep null until deployed and verified; never place a preview URL here.
   */
  canonicalSiteUrl: string | null;
  /**
   * Live HTTPS Google Forms responder URL once published by the organizer:
   * e.g. "https://docs.google.com/forms/d/e/<FORM_ID>/viewform" or "https://forms.gle/<SHORT_ID>"
   * Keep null while the form is an unpublished draft.
   */
  formResponderUrl: string | null;
}

export const siteConfig: SiteConfig = {
  clubName: 'AWS Student Builder Group',
  institutionShort: 'RIT',
  institutionFull: 'Rajarambapu Institute of Technology',
  recruitmentRound: 'Student recruitment',
  registrationStatus: 'open',
  deadlineIst: null,
  verifiedContact: null,
  ritLogoSrc: '/assets/web/rit-logo.png',
  officialContacts: {
    instagramUrl: 'https://www.instagram.com/aws_sbg_rit/',
    clubEmail: 'awssbg@ritindia.edu',
  },
  canonicalSiteUrl: 'https://awsclub-rit.vercel.app/',
  formResponderUrl: 'https://forms.gle/xs2fhzgeBJMfphLQ8',
};
