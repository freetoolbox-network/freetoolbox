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
} as const;
