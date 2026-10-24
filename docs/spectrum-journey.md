# Spectrum Journey

The discovery section now presents Explore, Innovate, and Impact as three connected chapters. All original descriptions and six destination links remain available as ordinary document content. Navigation buttons scroll to each chapter, automatically track the reading position, and support arrow keys, Home, and End. Passive scrolling never moves keyboard focus.

The optical artwork uses a small Canvas2D renderer: a projected glass prism refracts white light into a curved spectrum. Native scroll progress moves an energy pulse and chapter markers; scrolling upward reverses its travel. The selected chapter changes the illumination and nearby controls. A luminous track continues through the content, including on phones where the larger artwork scrolls out of view.

Desktop uses CSS sticky positioning without captured scrolling or extra pinned spacer height. Mobile uses a compact illustration and normal stacked chapters. Text remains selectable, destinations remain ordinary links, and reduced-motion preferences preserve scrolling and navigation while disabling autonomous animation.

The scroll sampler batches work into animation frames and updates React only when the active chapter changes. The renderer caps device pixel ratio, suspends outside the viewport or when the document is hidden, and cleans up observers and animation frames on route changes. No dependencies or external services were added. Obsolete discovery styles and the old pinned animation were removed.

Before replacement, the previous source files were copied into the ignored `.local-preview/spectrum-before` directory. Browser verification covers bidirectional scrolling, active navigation, keyboard controls, mobile navigation, route cleanup, responsive layouts, and automated accessibility.

The full eight-case browser suite passed; the four affected interaction and accessibility checks passed again after visual refinement. The final section was checked at 320, 375, 390, 430, 768, 1024, 1440, and 1920 pixels without horizontal overflow. A local desktop sample recorded 180 animation frames with no frame gaps above 34 ms; this measurement describes that browser/device and is not a guarantee for all hardware.
