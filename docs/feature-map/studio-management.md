# Studio management

Beyond blogs and projects, Studio provides dedicated management views for profile metadata, resume entries, gallery media (images and PDFs), site analytics, contact inbox messages, and account/contact-link settings.

## Sub-features

* `studio-profile`: Edits public profile fields displayed across the navbar, hero, and footer at `/studio-7f3c9a/profile`.
* `studio-resume`: Manages resume sections and entries displayed on `/resume` at `/studio-7f3c9a/resume`.
* `studio-gallery`: Uploads and deletes images and PDFs at `/studio-7f3c9a/gallery` with confirmation dialogs (`Delete this image?` / `Delete this PDF?`).
* `studio-analytics`: Filters traffic metrics with `AnalyticsTimeFilter` and renders charts plus `VisitorsMapCard` at `/studio-7f3c9a/analytics`.
* `studio-inbox`: Reviews contact messages, tracks unread count, marks selected messages as read, and deletes individual or selected messages at `/studio-7f3c9a/inbox`.
* `studio-settings`: Updates account settings (`Save changes`), edits footer/contact links (`Save contact links`), and toggles switches at `/studio-7f3c9a/settings`.

## How to get to it (user POV)

* Choose `Profile`, `Resume`, `Gallery`, `Analytics`, `Inbox`, or `Settings` from the Studio sidebar.
* Navigate directly to `/studio-7f3c9a/<section>`.

## Driving it with Playwright MCP

Preconditions: Signed into Studio with a disposable admin session and a reachable backend API. For inbox tests, seed at least one unread test message.

* Open analytics: `browser_navigate` to `http://127.0.0.1:3000/studio-7f3c9a/analytics` and `browser_snapshot` → Time filter control, charts, and visitors map card render without errors.
* Change analytics range: Select a different range in `AnalyticsTimeFilter` → Metrics and charts refresh for the chosen window.
* Check gallery: `browser_navigate` to `http://127.0.0.1:3000/studio-7f3c9a/gallery` and `browser_snapshot` → Upload button and existing image/PDF items render with delete confirmation triggers.
* Triage inbox: `browser_navigate` to `http://127.0.0.1:3000/studio-7f3c9a/inbox`, select an unread message, click `Mark as read` (if bulk-selected) → Unread count decreases and sidebar badge updates.
* Update settings link: `browser_navigate` to `http://127.0.0.1:3000/studio-7f3c9a/settings`, inspect contact link fields (`label` placeholder `GitHub`, value placeholder `github.com/you`, href placeholder `https://github.com/you`) and buttons `Save changes` / `Save contact links` → Form loads current values and confirms save with toast `Saved`.
* Check profile & resume: Navigate to `/studio-7f3c9a/profile` and `/studio-7f3c9a/resume` and `browser_snapshot` → Forms render cleanly with existing backend data.

## Gotchas

* Deleting gallery items or inbox messages opens an AlertDialog (`Delete this image?`, `Delete this PDF?`, or `Delete N message(s)?`); verify the dialog title before confirming.
* On `/studio-7f3c9a/settings`, a contact link labeled `"Email"` is treated specially by the public footer alongside `profile.location`.
* API failures across Studio emit `sonner` error toasts globally rather than inline form error banners.
