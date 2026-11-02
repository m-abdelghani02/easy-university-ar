# Easy University integration

The public demo reproduces the specific Biologie cellulaire (Cytologie) course page, including its sidebar, course title, Meriem Belhimer metadata, course cover, and current public preorder offer. The new mitosis resource opens through that course’s resource row or Laboratoire 3D tab. The page matches the current Easy University theme: the original SVG mark, Schibsted Grotesk display font, Fira Sans body font, #1f3fe0 blue, #ff5f12 orange, #f2f3f7 background, navigation and rounded cards. The other three course examples use the same course-scoped layout; unverified teacher details and prices are omitted. The downloaded fonts and brand mark are served locally. No login, payment, student data, or course APIs are copied into this demo. Header account links point to the real Easy University website.

## Embed in an existing course

```html
<iframe
  title="Laboratoire 3D Easy University"
  src="https://easy-university-ar-lab.josh-j-5577.chatgpt.site/?embed=1&course=biology"
  allow="xr-spatial-tracking; camera; fullscreen"
  allowfullscreen
  style="display:block;width:100%;height:1000px;border:0;border-radius:18px"
></iframe>
```

Use course=biology, physics, heart, or math. The embed option removes the course sidebar, course header, course tabs, and page footer. The lesson summary and model credits remain available inside the lab. The cross-course chooser is hidden in the embed so a course stays scoped to its own model. On desktop, a height around 700px works; on narrow mobile screens use at least 1050px or let the surrounding course layout allocate enough space for the model and controls. The complete course page works at the same URL without embed=1. Append &view=lab to open directly on the selected course’s Lab tab. Without that parameter the course presentation opens first. The lab is always scoped to the selected course, with a single relevant resource instead of a cross-course showcase.

For a cross-origin iframe, the parent server must permit this origin in its Permissions-Policy, preserving any other required origins and directives:

```http
Permissions-Policy: xr-spatial-tracking=(self "https://easy-university-ar-lab.josh-j-5577.chatgpt.site"), camera=(self "https://easy-university-ar-lab.josh-j-5577.chatgpt.site")
```

Both origins must use HTTPS. An iframe allow attribute cannot override a stricter parent policy. Android Chrome needs WebXR support on the device and a user tap to start RA. iOS uses AR Quick Look; if an embedded browser blocks that handoff, provide a normal link opening the full lab page in Safari. Verify AR on physical Android and iOS devices after integrating; desktop rendering does not validate tracking or camera permissions.

## Host under the Easy University domain

This is a static Vite application. To serve it under /lab/:

```sh
npm ci
npm run build -- --base=/lab/
```

Copy the dist contents to the website's /lab/ static directory. Use /lab/?course=biology to open a course or /lab/?embed=1&course=math for a compact view. Preserve the existing application's routing so its SPA fallback does not intercept /lab/assets/, /lab/models/, /lab/posters/, or /lab/brand/. Serve USDZ files with Content-Type: model/vnd.usdz+zip, GLB with model/gltf-binary, and use HTTPS. No application server or student credentials are required by this lab.

The downloadable source and build are integration deliverables; this workflow publishes the demo host only. Updating easy-university.com itself requires that site's codebase or deployment access.

## Sources and attribution

Brand tokens and public logo/font assets were inspected on https://easy-university.com/ and the linked cytology course page on 2026-11-02. Original public asset URLs are recorded in tools/brand-reference.json. Model attribution and course sources remain available in the Sources, crédits & limites dialog.
