# Viewer design

The uiux-designer design-system search recommended accessible minimalism: clear primary action, high contrast, 44px touch targets, keyboard navigation, SVG icons, and responsive layout. The viewer retains the original Easy University fonts and brand colors to match the parent course platform.

The viewer has one canvas, one compact playback dock, and a settings sheet. Mobile opens the immersive view with the course return button always present. Parameters and steps are tabbed. Labels start hidden. The same layout applies to all four models. The course shell remains the website integration surface.

Heart audio is opted in by default. Tapping Play unlocks Web Audio and starts the recorded S1/S2 excerpts alongside the educational animation. The dock provides a mute toggle; the setting persists while changing courses in the current session. There is no attempt to bypass browser autoplay restrictions. Sources remain in the credit dialog and heart parameters.

The previous layered viewer rules were removed from style.css; viewer.css is now the single viewer stylesheet. icons.js contains one coherent stroke-based SVG icon family.
