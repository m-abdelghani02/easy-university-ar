# Viewer design

The uiux-designer design-system search recommended accessible minimalism: clear primary action, high contrast, 44px touch targets, keyboard navigation, SVG icons, and responsive layout. The viewer retains the original Easy University fonts and brand colors to match the parent course platform.

The viewer has one canvas, one compact playback dock, and a settings sheet. Mobile opens within the branded course page. Immersive fullscreen is optional through the expand control. The original animal biology artwork and verified teacher details preserve the website identity; the viewer also carries the brand mark, cobalt accents, and orange playback highlight. Parameters and steps are tabbed. Labels start hidden. The same layout applies to all four models. The course shell remains the website integration surface.

Heart audio is opted in by default. Tapping Play unlocks Web Audio and starts the recorded S1/S2 excerpts alongside the educational animation. The dock provides a mute toggle; the setting persists while changing courses in the current session. There is no attempt to bypass browser autoplay restrictions. Sources remain in the credit dialog and heart parameters.

The previous layered viewer rules were removed from style.css; viewer.css is now the single viewer stylesheet. icons.js contains one coherent stroke-based SVG icon family.

The viewer now shares the website’s exact light surface palette and font families: Schibsted Grotesk Variable for headings and controls, Fira Sans for body copy; #1f3fe0, #ff5f12, #ffffff, #f2f3f7, #0b0f2e. Android WebXR uses the same DOM header, dock, tabs, parameters, playback, sound and fonts above a transparent camera view. iOS AR Quick Look is Apple’s native UI and cannot display the page’s custom controls; return to the course page for those. No physical AR device tracking was validated in desktop visual QA.

Visual correction: restore the original dark 3D background and dark panels. Apply the website palette to buttons only, keeping the existing website fonts. Android AR retains the same buttons and dark control panels; iOS Quick Look retains Apple’s native interface.
