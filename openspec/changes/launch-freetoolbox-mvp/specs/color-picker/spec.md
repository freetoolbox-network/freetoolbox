# Color Picker

## Requirements

- The tool MUST accept JPEG, PNG, and WebP input within shared file and pixel limits.
- The user MUST be able to select a pixel from the displayed image.
- The tool MUST report the sampled color as HEX and RGB values.
- The interface MUST provide separate copy actions for both HEX and RGB representations.
- Sampling MUST account for the displayed image's scale relative to its natural pixel dimensions.
- Processing MUST remain local in the browser.

## Acceptance

- Clicking/tapping a displayed pixel returns the corresponding source-image color.
- Sampling coordinates are clamped to valid source pixels.
- Copy feedback and image-loading errors are accessible.
