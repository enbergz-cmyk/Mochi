# Mochi 13.3 — A Growing World

The continuous walkable terrain is expanded from roughly ±19 to ±29 in both horizontal axes (about 2.3 times the area in the previous software renderer). Both renderers use the same boundary. The original village, art walk, music pavilion, workshop, relationships, and market inventory are preserved.

The shop has moved from its former obstructed courtyard to the east market at (24, -6.1). Its visitor camera is (24, 0.2); Mochi and actual customers meet in front at (24, -3.65). The old stall footprint is removed. An empty plot is visible before a shop is opened; a real shop is built only by the existing market action. Current and future sales use the new coordinates. Existing money, stock, and sale ledger are untouched.

New original districts: East Market, Willow Woods (brook, open bridge, picnic path), Little Museum (the three latest actual paintings), Willow Cafe (books, real open front and furnished room), Star Terrace (telescope and seats). Their authored map, coordinates, visit cameras, scenery, colliders and facts share one module. The museum and cafe are walkable open-front rooms, not separate loading screens. World map buttons move only the viewer's camera. The museum references existing painting canvases, not generated external assets.

Mochi autonomously chooses actual district outings on eligible simulated hours, including offline catch-up. First visits create milestones and daily entries, and place visitation history grounds chat. No fictional model prose can mark a place visited. One excursion at most per hour. Paths are bounded searches only when a character changes destination, using the common collider list. Rendering skips faces behind/beyond the view and outside the viewport; larger terrain uses coarser ground tiles in software, preserving the existing Gemma token budget and graphics fallback.

Test commands:
- node tests/districts.cjs
- node tests/brain-smoke.cjs
- node tests/music-market.cjs
- node tests/village-sim.cjs
- node tests/gemma-budget.cjs

The mock worker and year-long offline simulation do not constitute testing on a physical iPhone, and full WebGL GPU performance depends on the device.
