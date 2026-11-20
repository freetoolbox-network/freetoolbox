# Image to Base64

## Requirements

- The tool MUST accept supported JPEG, PNG, and WebP files within the shared 20 MB limit.
- The tool MUST convert the selected file locally to a data URL containing its MIME type.
- The interface MUST show the encoded result and provide a copy action.
- The tool MUST explain that Base64 output is larger than the original binary file.
- The tool MUST NOT upload or persist the selected image.
- The interface MUST remain usable on mobile for large text output, with an explicit output-size warning where appropriate.

## Acceptance

- The output begins with the correct data URL MIME prefix.
- Copy success and clipboard permission failure are communicated accessibly.
- Selecting a new file replaces the prior output.
