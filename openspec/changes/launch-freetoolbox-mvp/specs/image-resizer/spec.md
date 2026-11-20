# Image Resizer

## Requirements

- The tool MUST accept JPEG, PNG, and WebP files within the shared 20 MB and 40-megapixel limits.
- The user MUST be able to enter output width and height in pixels.
- The aspect-ratio lock MUST preserve the source ratio when either dimension changes.
- Dimensions MUST be positive integers and MUST be bounded to prevent unsafe canvas allocation.
- The tool MUST preview the resized result and provide a downloadable file.
- Processing MUST remain in the browser; no image upload or server storage is permitted.

## Acceptance

- Resizing either dimension with the ratio lock enabled updates the other dimension.
- Invalid dimensions are rejected with a clear message.
- The exported image has the requested dimensions and a supported raster format.
