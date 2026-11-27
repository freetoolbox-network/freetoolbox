export type AdPlacement = 'top' | 'inline' | 'bottom';

type PlacementRule = {
  enabled: boolean;
  /** Exact paths, or '*' for every page. Paths include the trailing slash. */
  pages: string[];
};

export const adConfig = {
  /**
   * Monetag In-Page Push is loaded once from MainLayout.astro.
   * Do not add the same zone to individual pages or slots.
   */
  monetag: {
    inPagePush: {
      enabled: true,
      zoneId: '12366173',
      scriptUrl: 'https://nap5k.com/tag.min.js',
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
