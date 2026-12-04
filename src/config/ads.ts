export type AdPlacement = 'top' | 'inline' | 'bottom';

type PlacementRule = {
  enabled: boolean;
  /** Exact paths, or '*' for every page. Paths include the trailing slash. */
  pages: string[];
};

/**
 * Monetag formats are controlled independently.
 * Change an individual enabled flag to true to activate that format.
 * Keep intrusive formats disabled unless their user experience is acceptable.
 */
export const adConfig = {
  monetag: {
    formats: {
      popunder: {
        enabled: false,
        zoneId: '12371350',
        scriptUrl: 'https://al5sm.com/tag.min.js',
      },
      push: {
        enabled: false,
        zoneId: '12369369',
        domain: '3nbf4.com',
        tagUrl: 'https://5gvci.com/act/files/tag.min.js?z=12369369',
      },
      vignette: {
        enabled: false,
        zoneId: '12366608',
        scriptUrl: 'https://n6wxm.com/vignette.min.js',
      },
      inPagePushPrimary: {
        enabled: false,
        zoneId: '12366589',
        scriptUrl: 'https://nap5k.com/tag.min.js',
      },
      inPagePushSecondary: {
        enabled: false,
        zoneId: '12366173',
        scriptUrl: 'https://nap5k.com/tag.min.js',
      },
    },
    /**
     * Direct Link is a normal user-initiated hyperlink, not a script
     * or automatic redirect. Display only in a clearly labeled sponsor area.
     */
    directLink: {
      enabled: false,
      url: 'https://uplcm.com/4/12366669',
      label: 'Sponsored',
    },
    /** Additional direct link available for a separate, clearly labeled placement. */
    directLinkSecondary: {
      enabled: false,
      url: 'https://uplcm.com/4/12366662',
      label: 'Sponsored',
    },
  },
  placements: {
    top: { enabled: false, pages: [] as string[] },
    inline: { enabled: false, pages: [] as string[] },
    bottom: { enabled: false, pages: [] as string[] },
  } satisfies Record<AdPlacement, PlacementRule>,
} as const;

export function isAdPlacementEnabled(placement: AdPlacement, pathname: string): boolean {
  const rule = adConfig.placements[placement];
  return rule.enabled && (rule.pages.includes('*') || rule.pages.includes(pathname));
}
