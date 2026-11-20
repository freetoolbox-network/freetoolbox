# Image Converter

## Requirements

- The tool MUST accept JPEG, PNG, and WebP input within shared file and pixel limits.
- The user MUST be able to select a supported raster output format: JPEG, PNG, or WebP.
- The interface MUST explain that JPEG does not preserve transparency.
- JPEG export MUST composite transparent pixels onto white.
- The tool MUST preview and download the converted result and show its output format and size.
- SVG and animated GIF MUST remain unsupported in the MVP.
- Conversion MUST happen locally in the browser.

## Acceptance

- Each supported input can be exported to each browser-supported output format.
- Unsupported formats and failed browser exports produce clear errors.
- The original image remains unchanged.
