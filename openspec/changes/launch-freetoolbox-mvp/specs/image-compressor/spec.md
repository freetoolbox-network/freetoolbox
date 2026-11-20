# Image Compressor

## Requirements

- The tool MUST accept JPEG, PNG, and WebP files only.
- The tool MUST reject empty files, files larger than 20 MB, and decoded images larger than 40 megapixels.
- Image decoding and compression MUST happen locally in the browser; the source image MUST NOT be uploaded.
- The user MUST be able to choose JPEG output quality from 10% to 100%.
- The tool MUST show a preview, original/output sizes, and whether the output is smaller or larger.
- Transparent pixels MUST be composited onto white when exporting JPEG.
- The tool MUST release ImageBitmap, canvas backing memory, and replaced object URLs when no longer needed.
- If the output is larger than the source, the tool MUST clearly say so and MUST NOT claim a reduction.

## Acceptance

- Valid JPEG, PNG, and WebP images can be compressed and downloaded.
- Unsupported, empty, oversized, and undecodable files produce an accessible error.
- Repeated file selections do not accumulate object URLs or retain prior previews.
- A transparent PNG produces a JPEG with a white background.
