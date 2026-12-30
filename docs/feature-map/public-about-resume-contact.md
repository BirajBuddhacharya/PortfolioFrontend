# Public about, resume, and contact

These pages provide biographical background, a structured resume with PDF download, and a validated contact form protected by Cloudflare Turnstile and rate-limit handling.

## Sub-features

* `about-view`: Displays profile bio, sticky `Background` sheet, and GSAP-pinned `Colophon` and `Next chapters` sheets on `/about` (desktop `>= 1024px`), each with a `0.32 * innerHeight` pin hold after its row reveals finish before transitioning to the next section or footer.
* `resume-view`: Renders grouped resume sections on `/resume` along an alternating zig-zag timeline with scroll-driven accent progress, scroll-reveal text (including directly rendered highlight bullet lists), and section jump links.
* `resume-download`: Downloads the resume PDF from `/cv/download` via the `Download PDF` link.
* `contact-validation`: Validates name, email format, subject, and message client-side, rendering `role="alert"` errors and focusing the first invalid field.
* `contact-submit`: Submits the contact form with Turnstile token (or bypass token when `NEXT_PUBLIC_IGNORE_TURNSTILE=true`), shows success confirmation toast, and resets fields.
* `contact-rate-limit`: Displays a clear retry message when the backend responds with HTTP `429`.

## How to get to it (user POV)

* Choose `About`, `Résumé`, or `Contact Me` in the navbar or footer.
* Navigate directly to `/about`, `/resume`, or `/contact`.
* Click `Download PDF` on `/resume` (or open `/cv/download`).

## Driving it with Playwright MCP

Preconditions: App is reachable at `http://127.0.0.1:3000`. For end-to-end contact submission without solving a live captcha, set `NEXT_PUBLIC_IGNORE_TURNSTILE=true`.

* View about: `browser_navigate` to `http://127.0.0.1:3000/about` and `browser_snapshot` → About heading and profile sections render without errors.
* View resume: `browser_navigate` to `http://127.0.0.1:3000/resume` and `browser_snapshot` → Heading `The short version.`, section jump nav, zig-zag timeline sections with icon nodes, directly rendered highlight bullet lists, and `Download PDF` link (`href="/cv/download"`) are present.
* Test contact validation: `browser_navigate` to `http://127.0.0.1:3000/contact`, submit empty form, and `browser_snapshot` → `role="alert"` messages appear for missing name, email, subject, and message; focus lands on `#contact-name`.
* Test invalid email: Fill `#contact-name`, enter `not-an-email` in `#contact-email`, fill subject and message, submit → Alert `Please enter a valid email address.` appears.
* Submit contact form: With `NEXT_PUBLIC_IGNORE_TURNSTILE=true`, fill valid values in `#contact-name`, `#contact-email`, `#contact-subject`, and `#contact-message` and submit → Success message `Message sent! I'll get back to you soon.` appears and inputs reset to empty.

## Gotchas

* When `NEXT_PUBLIC_IGNORE_TURNSTILE` is not `"true"`, submitting without completing the Turnstile widget displays `Please complete the captcha before sending.` and does not call the API.
* Never automate or bypass a live Turnstile challenge in verification runs; report the captcha precondition as unmet instead.
* Submitting repeatedly from the same IP can trigger HTTP `429` with a `Retry-After` header.
* `/cv/download` opens in a new tab (`target="_blank"`); verify its `href` or HTTP response directly if Playwright MCP cannot inspect the downloaded file.
