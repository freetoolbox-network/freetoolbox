# Image Cropper

## Requirements

- The tool MUST accept JPEG, PNG, and WebP input within shared file and pixel limits.
- The user MUST be able to choose free, square, and circular crop shapes.\n- The user MUST be able to reposition the image by dragging and adjust zoom while the crop frame remains covered.\n- Circular crops MUST use a square source region and export PNG with transparent pixels outside the circle.
- Crop coordinates MUST be clamped to the source image bounds.
- The user MUST be able to preview and download the cropped raster image.
- The cropper MUST preserve the selected output format where supported, and MUST disclose any format conversion.
- Processing MUST happen locally in the browser.

## Acceptance

- Free, square, and circle crop frames MUST remain fully covered by the source image.\n- Dragging and zooming MUST update the selected source region and preserve the crop bounds.
- Square and circle crops MUST export equal width and height.\n- Circular output MUST have transparent corners and an opaque center for an opaque source.
- Invalid or zero-area selections are rejected.
