export type AdPlacement = 'top' | 'inline' | 'bottom';

type PlacementRule = {
  enabled: boolean;
  /** Exact paths, or '*' for every page. Paths include the trailing slash. */
  pages: string[];
};

export const adConfig = {
  /**
   * One MultiTag script provides OnClick, Push Notifications,
   * In-Page Push, and Vignette Banner. Its Push service worker
   * is installed at /sw.js.
   */
  monetag: {
    multiTag: {
      enabled: true,
      zoneId: '316798',
      scriptUrl: 'https://quge5.com/88/tag.min.js',
      serviceWorkerZoneId: '12366656',
      serviceWorkerPath: '/sw.js',
    },
    /**
     * Direct Link is a normal user-initiated hyperlink, not a script
     * or automatic redirect. Display only in a clearly labeled sponsor area.
     */
    directLink: {
      enabled: true,
      url: 'https://uplcm.com/4/12366669',
      label: 'Sponsored',
    },
  },
  /** Legacy reserved slots are disabled; MultiTag handles its own formats. */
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
