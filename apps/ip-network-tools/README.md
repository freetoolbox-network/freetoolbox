# IP & Network Tools

Standalone Astro static app for `https://ip.tryfreetoolbox.com`, hosted from the existing private FreeToolBox repository under `apps/ip-network-tools`.

## Local development

```sh
cd apps/ip-network-tools
npm install
npm run dev
npm run check
npm run build
```

## Cloudflare Pages

Create a separate Pages project connected to this repository and use:

- Production branch: `project/ip-network-tools` initially (switch to the agreed release branch after review)
- Root directory: `apps/ip-network-tools`
- Build command: `npm run build`
- Build output directory: `dist`
- Node.js: 22

Add the custom domain `ip.tryfreetoolbox.com` through the Pages project's Custom Domains workflow. Do not create a conflicting DNS record manually.

## MVP scope

- Public IP and approximate network metadata via ipapi.co
- Browser-based latency, download and upload measurements using Cloudflare speed test endpoints
- No account, database, analytics or advertising scripts in the initial build

## Important limitations

IP geolocation is approximate and depends on the lookup provider. Browser speed measurements are indicative, not a carrier-grade certification. Test results depend on the device, browser, Wi-Fi, VPN, routing and current network load. The speed test transfers data and should be run only when the user explicitly starts it.
