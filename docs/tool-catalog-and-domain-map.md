# FreeToolBox Tool Catalog and Subdomain Map

> Status: planning baseline for tool-site implementation.
> Reference: https://t.bt.cn/tools/speedtest.html (tool categories and interaction patterns reviewed 2026-12-11).
> Product language: English-first for the global audience. The reference is used for product coverage and workflow ideas, not copied branding or page content.

## 1. Domain boundary

The root domain remains a network directory only. Product interfaces live on independent subdomains. Each sub-site owns its pages, SEO metadata, navigation, tests, deployment, and operational lifecycle.

| Host | Responsibility | Status |
|---|---|---|
| `tryfreetoolbox.com` | Network directory, category discovery, search, links to production services | Existing |
| `tools.tryfreetoolbox.com` | Image tools | Planned canonical site; verify DNS/Pages before release |
| `ip.tryfreetoolbox.com` | IP and network diagnostics | Existing independent site |
| `dev.tryfreetoolbox.com` | Developer utilities and data inspection | Proposed |
| `convert.tryfreetoolbox.com` | Text, encoding, date/time and format conversion | Proposed |
| `security.tryfreetoolbox.com` | Cryptographic utilities and password generation | Proposed |
| `webmaster.tryfreetoolbox.com` | Website, domain, HTTP and DNS administration tools | Proposed |
| `pdf.tryfreetoolbox.com` | PDF document tools | Proposed |
| `utility.tryfreetoolbox.com` | Calculators, date utilities, device tests and general utilities | Proposed |

Do not create DNS records, Cloudflare Pages projects, repositories, or production registry entries from this document alone. Each proposed site requires a separate readiness check and deployment decision. Do not move image tools to a root-domain path. Do not turn the root domain into a product site.

## 2. Reference catalog and ownership

The inventory below captures the tools visible in the reference site's IT Tools directory and its related quick links. Similar tools are grouped by user task; the same tool must have one canonical owner and may be linked from other sites without being duplicated.

### Developer tools — dev.tryfreetoolbox.com

- JSON Formatter / Validator / Minifier
- XML Formatter
- YAML ↔ JSON Converter (developer-facing structured-data workflow)
- XML ↔ JSON Converter
- Markdown to HTML
- Regex Tester
- JWT Decoder (decode and inspect only; do not imply signature verification)
- User-Agent Analyzer
- Browser Fingerprint Inspector (transparent, local diagnostics; no covert tracking)
- Claude Environment Check (only if a clear, reproducible test specification exists; otherwise omit)
- ASCII Table
- HTTP Status Code Reference

### Encoding and conversion — convert.tryfreetoolbox.com

- Timestamp Converter
- Date Format Converter
- Base64 Encode / Decode
- Base64 File Encode / Decode
- URL Encode / Decode
- HTML Entity Encode / Decode
- Text ↔ Binary Converter
- Number Base Converter
- Unicode Encode / Decode
- Letter Case Converter
- Word / Character Counter
- Simplified ↔ Traditional Chinese Converter (language-specific; label supported languages explicitly)

### Security and cryptography — security.tryfreetoolbox.com

- MD5 / SHA Hash Generator (label algorithms accurately; MD5 is not secure for password storage)
- HMAC Generator
- AES Encrypt / Decrypt
- RSA Key Pair Generator
- bcrypt Hash / Verify
- Password Generator

Cryptographic pages must explain whether processing is local, which algorithm/mode/parameters are used, and whether inputs leave the device. Never silently upload secrets. Do not describe reversible encryption as hashing or weak algorithms as secure.

### PDF tools — pdf.tryfreetoolbox.com

- PDF Compressor
- PDF Merger
- PDF Splitter / Page Extractor
- PDF to Image
- Image to PDF

Process locally where practical. Disclose file-size and browser-memory limits. Do not claim OCR, office-format conversion, or server-side compression unless implemented and tested.

### Image tools — tools.tryfreetoolbox.com

- Color Picker
- Image Compressor
- Image Cropper
- Image Resizer
- Background Removal (requires a verified local model or explicit external processing disclosure; not a fake placeholder)
- Image Watermark
- QR Code Reader
- QR Code Generator
- Barcode Generator
- Image Format Converter

Preserve the existing image-tool product boundary and privacy-first local processing where technically possible.

### IP and network tools — ip.tryfreetoolbox.com

- IPv4 Subnet Calculator
- IPv4 Address Converter
- Network Speed Test
- WebRTC Leak Test
- Public DNS Directory

Related network diagnostics to consider as a later, separately validated expansion:
- IPv6 Detection
- IP Lookup
- DNS Propagation / DNS Pollution Test
- Route Trace
- Port Reachability Test
- Domain Blocking Test
- IPv6 Website Speed Test
- IPv6 Ping / TCPing

Network measurements must distinguish browser HTTPS timing from ICMP ping and must not fabricate results when browser or server restrictions prevent a test.

### Webmaster tools — webmaster.tryfreetoolbox.com

- Search Engine Spider Preview / Fetch Inspector
- Broken Link Checker
- HTTP/3 / QUIC Test
- Reciprocal Link Checker
- WHOIS Lookup
- Internationalized Domain Name (IDN) / Punycode Converter
- robots.txt Generator
- SPF Record Generator
- DMARC Record Generator
- Nginx ↔ Apache Rewrite Rule Converter
- WebSocket Tester

Tools that fetch arbitrary URLs require a controlled server-side fetch service with SSRF protections, DNS/IP validation, redirect limits, response-size/time limits, and private-network blocking. A browser-only page must not pretend to bypass CORS.

### General utilities — utility.tryfreetoolbox.com

- Scientific Calculator
- Date Calculator
- BMI Calculator (informational only; no medical diagnosis)
- Postal Code Lookup (requires a supported country/data source; do not assume global coverage)
- Unit Converter
- Percentage Calculator
- Calendar
- World Clock / Beijing Time (make timezone configurable; avoid hard-coded locale assumptions)
- Keyboard Tester
- Screen / Display Tester
- Map Viewer (only if a reliable map/data provider and its terms are selected)

## 3. Delivery order

### Phase 0 — establish shared product rules

- Keep the root site as a network directory.
- Publish one canonical owner for each tool.
- Use a consistent tool-page layout, accessible controls, input validation, copy/download actions, privacy disclosure, and related-tool links.
- Each tool must have real behavior and tests before its status is shown as available.
- Do not create thin SEO pages for tools that are not implemented.

### Phase 1 — browser-local tools with no external service dependency

1. Developer: JSON formatter/validator/minifier, XML formatter, Markdown-to-HTML preview, regex tester, ASCII table, HTTP status reference, JWT decoder.
2. Convert: timestamp/date conversion, Base64, URL encoding, HTML entities, Unicode, number bases, case conversion, text statistics.
3. Security: password generator, SHA-256/MD5 digest, HMAC, with explicit algorithm and browser Web Crypto capability checks.
4. Utility: scientific/percentage/date calculators, unit conversion, keyboard and screen tests.
5. Image: preserve and complete the existing image-tool MVP.
6. IP: subnet calculator and address conversion can be local; speed test and leak checks require dedicated validation.

### Phase 2 — file processing and browser capability-dependent tools

- Base64 file conversion, PDF operations, image-to-PDF, PDF-to-image, QR/barcode tools, WebRTC leak inspection.
- Validate large-file behavior, memory use, browser compatibility, and privacy claims.

### Phase 3 — tools requiring external data or controlled backend services

- WHOIS, postal-code lookup, public DNS data freshness, broken-link checks, spider preview, HTTP/3/QUIC, port checks, route tracing, domain blocking checks, reciprocal-link checks, map data.
- Define provider, rate limits, abuse controls, privacy retention, cost, and geographic coverage before implementation.

## 4. Implementation acceptance criteria

A tool is not "available" until all applicable criteria pass:

1. Its input format, supported range, and failure cases are documented.
2. The core operation is implemented; no mock values, simulated progress, or dead buttons.
3. Invalid input produces a useful error without crashing the page.
4. Copy, download, reset, and file handling work where offered.
5. Privacy behavior is explicit and matches the actual data flow.
6. Unit tests cover normal, boundary, and invalid inputs; browser tests cover the primary workflow.
7. Mobile layout, keyboard navigation, and accessible labels are checked.
8. SEO title, description, canonical URL, and useful explanatory content match the actual tool.
9. The tool is linked from its owning site's directory and relevant sibling tools.
10. Deployment and production smoke-test status are reported separately from code completion.

## 5. Cross-site navigation and discovery

- Every product site links back to the network directory and has a category-level navigation to sibling services.
- Tool pages recommend only genuinely related, implemented tools on other subdomains.
- The network directory lists only production-ready sites returned by the central public registry.
- Use ordinary canonical HTTPS links. Do not create redirect chains or duplicate copies of a tool solely for cross-linking.
- Track outbound navigation and tool usage through the existing consent-aware analytics configuration; do not add a new analytics provider by default.

## 6. Explicit non-goals

- No per-tool subdomains.
- No new infrastructure, DNS, Pages projects, repositories, external API subscriptions, or production deployments as a side effect of catalog planning.
- No fake "global" coverage for country-specific data.
- No server-side arbitrary URL fetching without SSRF controls.
- No claim that JWT decoding verifies signatures, that browser timing is ICMP ping, or that client-side processing is private when files are uploaded.
- No copied branding, text, or proprietary assets from the reference site.
