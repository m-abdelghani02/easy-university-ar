# Easy University · Web prototype

Public browser adaptation of the existing Unity courses. The working directory is `S:\EasyUniversityWeb`; C: was full during dependency installation.

## Run

`npm ci` then `npm run dev`. `npm run build` creates `dist` for static HTTPS hosting.

## Courses

- Heart: original rigged Beating Heart asset, original skeletal animation, rate/playback/phase controls, cutaway/exterior viewing, schematic flow.
- Biology: geometry and 141 sampled poses exported from the existing Unity MitosisCell through Unity MCP, with seven phases and the original morph targets. Shader appearance is adapted to browser PBR; Unity shaders cannot be copied directly.
- Physics: the same SI Lorentz equations as the Unity implementation. Proton mass and ±elementary charge; B 0–2 T; speed 1–6 × 10⁵ m/s; fixed 120 ns time window. Stable camera while changing sliders; explicit recenter refits the view.

## AR

- Android Chrome: WebXR immersive-ar, real camera passthrough, hit-test surface placement and DOM overlay course controls. Requires HTTPS, supported device and Google Play Services for AR. Unsupported browsers retain 3D and show an explanation.
- iPhone/iPad Safari: native AR Quick Look using supplied animated USDZ heart and biology assets. The files are prefetched and handed off with the correct USDZ MIME type even when a static host serves generic content types. Physics exports the current model as USDZ. Quick Look cannot host the webpage controls: return to the page to change course variables or phases.
- A desktop browser test is not a physical AR tracking test. Verify camera permissions, stable placement, model scale, animation and returning to the webpage on actual Android/iPhone hardware.

## Asset credit

Beating Heart by Dreamwasabducted, redistributed by jalmer under CC BY 4.0. Full attribution is in the UI and `public/models/heart-attribution.txt`. Changes include reduced textures, lighting, labels, phase offset and schematic blood flow. The model is already sectioned; exterior view rotates to the posterior side. No creator endorsement is implied. This is an educational prototype, not a validated physiological simulator.

## Hosting

`.openai/hosting.json` stores the exact Sites project ID. Do not create another site for this project. Build, commit and push the exact source before saving a deployment archive. Include `.openai/hosting.json` and `dist` in the archive. No paid WebAR SDK or application server is required.

## Mathématiques · L2
Fourth course: triple integrals over a domain between z = a(x²+y²) and z = h − b(x²+y²), with adjustable a, b, h and radial shell. Exact bounds, cylindrical Jacobian, volume and optional integrand r³. Adapted from Béjaïa Mathématiques 3 (A. Youkana, exercise 75, page 61), with renamed axes. Android WebXR retains live controls. iPhone Quick Look exports current geometry as a snapshot; return to the page to change values. Native Unity scene: Assets/EasyUniversity/Math/MathPrototype.unity.

Biology web material parity: the Unity exporter now carries the Structures, Membrane, Cytoplasm, and Filaments shader parameters plus embedded detail and normal PNGs. Three.js rebuilds triplanar organelle detail/relief and membrane Fresnel/transparency from that metadata.

## Branded course platform integration

Course-scoped Easy University page with the original public brand mark, fonts, sidebar, and cytology course cover. Each course contains its relevant 3D resource and Lab tab. All four models remain interactive in desktop and mobile layouts. Deep links use `?course=biology|physics|heart|math&view=lab`; `?embed=1` provides a compact iframe view. See [docs/integration.md](docs/integration.md) for iframe permissions, same-domain hosting, and physical device AR checks.
