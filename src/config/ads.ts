export type AdPlacement = 'top' | 'inline' | 'bottom';

type PlacementRule = {
  enabled: boolean;
  /** Exact paths, or '*' for every page. Paths include the trailing slash. */
  pages: string[];
};

export const adConfig = {
  /**
   * Monetag MultiTag is loaded once from MainLayout.astro.
   * Its Push Notifications service worker is kept separate pending a safe root sw.js migration.
   */
  monetag: {
    multiTag: {
      enabled: true,
      zoneId: '316798',
      scriptUrl: 'https://quge5.com/88/tag.min.js',
      serviceWorkerZoneId: '12366656',
      serviceWorkerReady: false,
    },
  },
  placements: {
    top: {
      enabled: true,
      pages: ['*'],
    },
    inline: {
      enabled: true,
      pages: ['/'],
    },
    bottom: {
      enabled: true,
      pages: ['*'],
    },
  } satisfies Record<AdPlacement, PlacementRule>,
} as const;

export function isAdPlacementEnabled(placement: AdPlacement, pathname: string): boolean {
  const rule = adConfig.placements[placement];
  if (!rule.enabled) return false;
  return rule.pages.includes('*') || rule.pages.includes(pathname);
}
