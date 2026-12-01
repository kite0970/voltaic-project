# VOLTAIC website draft

This prototype lives separately from the existing website. Open `index.html` in a browser to view it. `mission.css` contains the independent lesson-workspace layout and schematic styles.

The page imports `../data.js` to reuse the current component registry and STEP LEARN mission data. The design tokens in `tokens.css` follow `design-system-guide/voltaic-tokens.css`; the interaction and layout rules follow the guide's circuit board, status, writing, accessibility, and run sections.

In the circuit draft, click the SW1 contact on the drawing or use its switch control to open and close the path. PB1 starts the current animation, PB2 stops it, and changing voltage or resistance turns power off until PB1 is pressed again. Readouts and status feedback update with the selected values.

Each of the first three STEP LEARN cards now opens its own lesson workspace from the mission registry: b1 has a reconnectable wire break, b2 has a normally-open push button, and b3 lets you disconnect the link between its two series LEDs. Each workspace draws its own circuit, shows the lesson steps and parts, and has independent run/stop controls and readouts. Use the in-page back button to return to the mission list.

The circuit board uses a hand-drawn schematic for this first draft. The current workspace does not include the guide's shared 3D part renders, so part thumbnails use the SVG illustrations already stored in the existing component data.
