# Site Accessibility

## Requirements

- Every public page MUST expose a keyboard-accessible skip link before the site header.
- The skip link MUST remain visually unobtrusive until it receives keyboard focus.
- The skip link MUST target the page's primary main-content landmark.
- Every public page MUST provide one stable `#main-content` target with `tabindex="-1"` so keyboard activation moves focus to the main landmark.
- The shared skip-link behavior MUST be consistent across the homepage, informational pages, 404 page, and all image tools.

## Acceptance

- The first Tab stop after page navigation MUST be the skip link.
- The skip link MUST be visible when focused and hidden from the normal visual layout otherwise.
- Activating the link MUST move focus to the main-content landmark.
- Automated browser coverage MUST verify the target exists on every public route and keyboard activation works on a tool page.
