# Image Cropper

## Requirements

- The tool MUST accept JPEG, PNG, and WebP input within shared file and pixel limits.
- The user MUST be able to define a crop rectangle and adjust its position and dimensions.
- Crop coordinates MUST be clamped to the source image bounds.
- The user MUST be able to preview and download the cropped raster image.
- The cropper MUST preserve the selected output format where supported, and MUST disclose any format conversion.
- Processing MUST happen locally in the browser.

## Acceptance

- The crop rectangle cannot extend beyond the source image.
- The exported image dimensions match the crop rectangle in source pixels.
- Invalid or zero-area selections are rejected.
