# VOLTAIC Design System Guide v1.0

December 1, 2026 · kite0970

One set of rules shared by the VOLTAIC 2D website and the VR lab. The audience is people learning electricity for the first time; there are no expert or engineer screens.

- Live reference page: `/design` (`src/app/design/page.tsx` on the `design-system` branch)
- Tokens: [`voltaic-tokens.css`](./voltaic-tokens.css)
- Screenshots: [`images/`](./images)

---

## 1. Principles and scope

1. **One meaning per color.** Yellow = current, orange = warning, red = danger, green = success, navy = buttons and selection. Wires follow the Korean Electrical Code (KEC) colors; only a faulty wire turns fluorescent pink.
2. **Looks like the real thing.** Parts are pictures rendered from the same 3D models the VR lab uses. No emoji or symbol stands in for a part.
3. **Visible at once, never in the way.** Results appear in a one-line status strip and a small tag next to the problem. No modal that covers the middle of the screen, no alert that must be clicked away.
4. **Plain words, real numbers.** Say the meaning before the term ("push = voltage"), and diagnose with the computed number compared against its limit.
5. **Precise like a drawing.** Blueprint grid background, 4px / 8px corners, monospaced numbers. Clear lines and terminals matter more than decoration.

The web is 2D first (understand, read schematics, try mistakes). 3D is used in one place only, the printed-tray assembly. Passing that step leads to the VR demo.

![Service flow](images/00-service-flow.png)

## 2. Color

Use only these tokens. In code: `--color-<token>` (Tailwind `bg-<token>`, `text-<token>`). Do not write new hex values.

| Group | Name | Token | Hex | Used for |
| --- | --- | --- | --- | --- |
| Background | Drawing paper | paper | #EDF2F9 | Page and board background |
| Background | Grid, fine | paper-grid | #D9E3F0 | Board grid |
| Background | Grid, major | paper-grid-major | #C2D2E7 | Every 4th grid line |
| Background | Panel | surface | #FFFFFF | Panels, cards |
| Background | Sunken | surface-sunken | #F5F8FC | Cells inside panels, inputs |
| Line | Divider | line | #D2DCEA | Dividers, borders |
| Line | Strong line | line-strong | #A7B8D0 | Board border, drawing frame |
| Text | Ink | ink | #0F1B2D | Titles, body |
| Text | Secondary | ink-2 | #3D4B62 | Descriptions |
| Text | Tertiary | ink-3 | #66758C | Labels, help, units |
| Text | Disabled | ink-disabled | #A3AEBD | Not clickable |
| Button | Navy | primary | #1E3A8A | Primary button, selected item |
| Button | Navy, pressed | primary-strong | #142A66 | While pressing |
| Button | Navy, hover | primary-hover | #4A67C7 | Mouse over |
| Button | Navy, soft | primary-soft | #E2E8F6 | Selected cell background |
| Status | Success | ok / ok-soft / ok-ink | #12A150 / #E2F5E9 / #0B6B35 | Circuit complete, passed |
| Status | Warning | warn / warn-soft / warn-ink | #EE7A12 / #FFEEDD / #8A3B00 | Open circuit, too bright, caution |
| Status | Danger | danger / danger-soft / danger-ink | #D93636 / #FDE8E8 / #A11F1F | Short circuit, burned part |
| Electricity | Current | flow / flow-ink | #F5B800 / #5C4300 | Lightning bolts running along wires |
| Electricity | Default wire (legacy) | wire | #2B3A55 | Wire in the legacy state-color mode |
| Electricity | Done wire (legacy) | wire-done | #12A150 | Completed wire in the legacy mode |
| Electricity | Fault wire | wire-fault | #FF2BD6 | Faulty wire. Fluorescent pink + glow |

- Only one navy primary button per screen, for the one thing to do now.
- Status colors always come with an icon shape. Color never carries meaning alone.
- Exception: the electrical-craftsman exam panel lamps must match the real exam (RL red = running, GL green = stopped, YL yellow = alarm).

![Colors](images/01-colors.png)

## 3. Wire colors (2D)

Wires follow KEC 121.2 identification colors. Color tells the wire's role; state (current, warning, fault) is layered on top. Values match `VOLTAIC_WIRE_ENGINE_V4` (`src/app/design/wire.ts`).

| Role | Code | Color | Hex | Weight |
| --- | --- | --- | --- | --- |
| AC L1 | AC_L1 | Brown | #8B4513 | Thick 4.2px |
| AC L2 | AC_L2 | Black | #1E293B | Thick 4.2px |
| AC L3 | AC_L3 | Gray | #94A3B8 | Thick 4.2px |
| Neutral N | AC_N | Blue | #2563EB | Thick 4.2px |
| DC + | DC_PLUS | Red | #EF4444 | Thin 2.2px |
| DC − | DC_MINUS | Black | #1E293B | Thin 2.2px |
| Protective earth PE | PE | Green base + yellow stripes (8px) | #16A34A + #FACC15 | 3.0px |
| Functional earth FE | FE | Pink | #EC4899 | Thin 2.2px |
| Control, switch, relay signal | CONTROL | Yellow | #EAB308 | Thin 2.2px |
| Auxiliary signal | SIGNAL_GREEN | Green | #10B981 | Thin 2.2px |
| **Fault wire** | FAULT | **Fluorescent pink + glow** | **#FF2BD6** | Original weight + 1px |

- Beginner circuits such as the flashlight are DC: the + side is red, the − side is black. Exam circuits use L1, L2, L3, N and PE.
- When current flows, the wire keeps its color and yellow bolts (flow #F5B800) run on top. More current means faster and more bolts.
- Fault wires are the short-circuit wire, a section carrying too much current, and wires attached to a reversed part. They turn fluorescent pink, glow, and blink fast.
- Warnings (too bright, hot) keep the wire color and add a slow orange glow. Unconnected terminals get a gray dashed ring.
- A junction (wires really connected) is a dot twice the wire width. A crossing that does not connect is drawn as a small bridge (arc). Schematic wires are always 90° orthogonal; the sagging-curve mode of the engine is only for real wiring on the 3D printed tray. On schematics the engine weights are scaled by 1.6.
- The legacy mode (navy wire → green when complete) is kept as a "wire color" toggle on screen.

**Watch the two pinks.** FE pink (#EC4899) and fault pink (#FF2BD6) are both pink. A fault always has glow and blinking, which tells them apart. FE does not appear in beginner circuits.

![Wire colors](images/01b-wire-colors.png)

## 4. Status

Status uses only four hand-drawn icons. Color and shape both differ, so they read in grayscale too. The yellow ⚠️ emoji is not used because yellow means current.

| Status | Shape | Color | When |
| --- | --- | --- | --- |
| Success | Circle + check | ok #12A150 | Circuit complete, check passed |
| Warning | Triangle + exclamation | warn #EE7A12 | Open circuit, too bright, reversed, too weak |
| Danger | Octagon + cross | danger #D93636 | Short circuit, burned part, overheating |
| Info | Circle + i | primary #1E3A8A | Stopped, switch off |

| Target | Default | Hover | Selected | Current flowing | Warning | Danger / fault |
| --- | --- | --- | --- | --- | --- | --- |
| Wire | KEC role color, solid | +1px, light-navy outline | 2px navy outline | Role color + yellow bolts | Role color + slow orange glow | Fluorescent pink + glow, fast blink |
| Terminal | White circle, strong outline | Larger, light navy | Filled navy | Junction turns into a yellow bolt | Orange ring | Red ring |
| Part | Real picture, no frame | Lifts slightly + light-navy outline | Corner marks | Lit look (glow), no box | Orange tag + small shake | Red tag + shake; burned = gray + smoke |

**Where feedback goes**

- **Status strip:** one line at the top of the board. Icon + title + reason, with one fix button on the right.
- **Tag:** right next to the problem part, 2–6 characters ("Short!", "Burned"). It disappears by itself once fixed.
- **Cause highlight:** tap the status-strip sentence to keep only the problem section (wires, part, terminals) and fade the rest. Tap again or fix the problem to restore.
- No modal covering the middle of the screen, no alert that must be clicked to close.

![State rules](images/05-state-rules.png)
![Feedback](images/06-feedback.png)

## 5. Typography

Two typefaces only. Body: **Pretendard Variable** (weights 45–920, bundled with the site). Numbers, terminal numbers and part designators: **JetBrains Mono** (monospaced).

| Name | Token | Size / line height | Weight | Tracking | Used for |
| --- | --- | --- | --- | --- | --- |
| Display | text-display | 28 / 36px | 700 | −0.025em | Page titles |
| Title | text-title | 20 / 28px | 700 | −0.025em | Section titles, big results |
| Lead | text-lead | 16 / 24px | 600 | 0 | Card titles, questions |
| Body | text-body | 14 / 20px | 400 (emphasis 600) | 0 | Descriptions, button labels |
| Caption | text-caption | 12 / 16px | 500 (labels 600) | 0 | Labels, help, units |
| Reading | num | 26px / 1 | 600 | −0.025em | Values in readout cells |

**Number formatting**

| Quantity | Precision | Example |
| --- | --- | --- |
| Voltage | 2 decimals | 8.97 V |
| Current below 1A | mA, 1 decimal (integer from 100mA) | 14.8 mA, 556 mA |
| Current 1A and above | A, 2 decimals | 4.92 A |
| Power | 2 decimals | 0.10 W |
| Resistance | Integer, k from 1000 | 470 Ω, 1 kΩ |
| Brightness | Integer percent | 74 % |

- Numbers are monospaced so digits do not shift when values change.
- Units are one step smaller (14px) and lighter (ink-3), with one space after the number.
- Labels sit above the number at 12px: the plain meaning first and darker, the term after and lighter ("push · voltage").
- For warnings and dangers only the number color changes (warn-ink, danger-ink); the size stays.
- Part names put the Korean name first, with the designator (BT1, SW1) small and light after it.
- English abbreviations are used only for standard exam symbols (PB1, RL, MC1).

![Typography](images/02-typography.png)

## 6. Spacing, corners, shadow, layout

Spacing in 4px steps, two corner radii, one shadow. Avoid a rounded, toy-like feel.

| Item | Value | Used for |
| --- | --- | --- |
| Spacing | 4 · 8 · 12 · 16 · 24 · 32 · 48px | 12px inside cells, 16–24px between panels, 64px between sections |
| Small radius | radius-sm 4px | Buttons, inputs, chips, tags |
| Panel radius | radius-md 8px | Panels, cards, boards |
| Shadow | shadow-panel | Only for cards floating over the board; everything else is a 1px line, no shadow |
| Button height | 40px (small 32px) | Minimum hit area 32×32px |
| Page width | max 1152px, 24px side gutters (40px wide screens), 16px on phones | All pages |
| Grid | 20px fine lines, a strong line every 80px | Board background `.blueprint` |

**Screen layout**

- **Circuit board:** 260px parts list on the left + board on the right. From the top: toolbar → status strip → board → experiment conditions → readout cells. Picking, wiring, changing values and seeing results stay on one screen.
- **Drawing frame:** boards carry zone numbers (1–8 top and bottom, A–D on the sides) and a title block at the bottom right (VOLTAIC · drawing number · circuit name · NTS).
- **First screen:** never empty. The flashlight sample circuit loads already running and can be switched off and on right away.
- Panel headers: name on the left, count or progress ("3 / 7") on the right in monospaced digits.

![Spacing](images/03-spacing.png)

## 7. Icons and part pictures

Parts are always real-looking pictures, rendered from the same 3D models as VR with the same light and angle, so a part seen on screen is recognized in VR and in the real parts box.

| Item | Rule |
| --- | --- |
| File | `public/parts/<part>.png`, 256×256, transparent. Lit version: `<part>-on.png` |
| Angle | Camera direction (0.9, 0.85, 1.25), 28° field of view, part turned slightly for a 3/4 view |
| Lighting | Studio environment 0.45 + key light 1.6 top-right + back fill 0.4, Neutral tone mapping |
| Size | List 36px, order card 56px, icon sheet 64px, always inside a soft cell (surface-sunken) |
| Lit | `-on` picture + glow in its light color (LED red, lamp warm yellow) |
| Burned | Grayscale + darker (45% brightness) + gray smoke |
| Rebuilt models | LED (5mm), resistor (1/4W 470Ω bands) and diode were rebuilt to real dimensions because the 3d-only GLBs were rough |

**No emoji.** Status uses the four drawn icons; parts use real pictures. Buttons and titles carry no decorative emoji.

**Still to fix:** the 9V battery keeps its original model, with only the broken diagonal coloring fixed (30% copper band at the terminal end + black body). The slide switch still looks like a gray box and needs work.

![Icons](images/04-icons.png)

## 8. Components

Every screen is built only from these components. If a new shape is needed, add it here first.

| Component | Look | Rule |
| --- | --- | --- |
| Primary button | Navy fill, white text, 40px, 4px radius | One per screen. Pressed: darker navy + 2px down |
| Secondary button | White fill, strong outline | Back, undo, cancel |
| Text button | No fill | Extra actions |
| Danger button | Red outline and text | Delete, remove the short wire |
| Disabled | Faded text, sunken background | Say why in words ("Opens once you fix the problem") |
| Readout cell | Label 12px → number 26px → help 12px | Cells joined by 1px lines; the value being watched has a 3px navy bar on the left |
| Status strip | 4px left bar + soft status background + icon + title + reason | One fix button on the right |
| Tag | White, 2px status-color border, triangle tail | Right next to the part, 2–6 characters |
| Diagnostic card | What happened · Why · Try this | Last cell is one button |
| Segmented control | Joined button group, 32px | Only the chosen one is navy |
| Toggle | 40×18px pill, knob springs across | On = navy, off = strong line |
| Panel push button | Chrome bezel + colored cap, 44px | PB1 green = run · PB2 (PB0) red = stop, symbol + meaning below |
| Panel pilot lamp | Round lens in a navy bezel, 44px | RL running · GL stopped · YL alarm. Glows when lit |
| Panel | White, 1px line, 8px radius | Header: name + count on the right |
| Drawing frame | Zone numbers + title block | Boards and schematics only |

![Components](images/07-components.png)

## 9. Motion and sound

Small reactions make it feel like a live tool, but they end quickly so they never disturb a lesson. Everything is off when the system "reduce motion" setting is on.

| Reaction | Motion | Duration · easing | Sound |
| --- | --- | --- | --- |
| Switch toggle | Knob springs across | 0.28s, cubic-bezier(0.34, 1.56, 0.64, 1) | Click (two short high ticks) |
| Button press | 2px down and scaled to 96% | 0.08s | Press (low tock) |
| Power on | Wire brightens once, then settles | 0.6s | Rising tone |
| Power off | Bolts stop | Instant | Falling tone |
| Warning | Part and status strip shake sideways 3px once | 0.38s | Beep beep |
| Danger | Shake + fault wire blinks fast + orange glow on hot spots | Shake 0.38s, blink every 0.9s | Low buzz |
| Part burns | Turns gray, three smoke puffs rise | 2.2s loop | Danger sound |
| Success | Status strip turns green | Instant | Ding (two notes) |
| Current | Yellow bolts run along the wire | 0.45–9s per loop; more current = faster and more bolts (4–14) | None |

- Sounds are synthesized in the browser, no files. The "Sound" button in the header mutes them; the setting is remembered in that browser.
- A sound plays once when the state changes, not repeatedly while a problem continues.
- No full-screen shaking or flashing.

## 10. 3D

On the web, 3D is used only for the part viewer and the printed-tray assembly. Same three.js and the same GLB files as the VR team (1 unit = 1mm, +Y up).

| Item | Value |
| --- | --- |
| Background | Part viewer #F5F8FC; tray #EDF2F9 + grid (#C2D2E7 / #D9E3F0) |
| Environment | RoomEnvironment, intensity 0.45 (works offline) |
| Lights | Key 1.6–1.8 (front top-right), fill 0.4–0.45 (back left), ambient 0.25–0.35 |
| Tone mapping | NeutralToneMapping, exposure 1.0 (keeps material colors from washing out) |
| Shadows | Tray only, shadow map 2048, floor shadow opacity 0.12 |
| Lit LED | Emissive lens + glow sprite + red point light; brightness follows the computed current |
| Tray (PLA) | #E8E6E1, roughness 0.78, 0.2mm layer lines on the sides only; the slot to fill next is #4A67C7 |
| Faults | Short wire pink, orange point light blinking on hot parts, black lens on a burned LED, tags above parts |
| Controls | Drag to orbit, wheel to zoom, panning off |

The tray can be downloaded with "Download STL for printing" and printed on a 3D printer. If a real printed assembly STL exists, it replaces this one.

![3D assembly](images/12-3d-assembly.png)

## 11. Writing

Screen text should be readable by an elementary-school student without sounding childish. Sentences end in the polite "~요" form in Korean.

**Diagnostic sentence pattern:** what + why it is a problem (number compared with its limit) + how to fix it.

| Situation | Title | Reason | Fix button |
| --- | --- | --- | --- |
| Short circuit | Short circuit! The battery is heating up. | + and − are joined with no part in between, so 4.9A rushes through at once. | Remove the red short wire |
| LED without resistor | The LED is burning out! | An LED wants about 20mA, but 556mA is flowing. | Add a resistor |
| Reversed LED | The LED is in backwards. | An LED only takes current through its long leg (+). | Turn the LED around |
| Resistor overheating | The resistor is about to burn. Don't touch it! | This resistor handles 0.25W but is giving off 1.56W of heat. | Use a bigger resistor |
| Complete | Done! The light is on. | 14.8mA is flowing, just right for the LED. | Next lesson |

- Meaning before the term: push (voltage), flow (current), resistance (resistance), power used (power).
- Button labels say what will happen ("Add a resistor", not "OK").
- No parenthetical extra explanations or English glosses.
- Repeated problems are grouped and counted ("3 wires are not connected").

## 12. Accessibility

- Color never carries meaning alone. Status uses shape; wire state also changes weight, dashes and blinking. Check with the "View in grayscale" toggle on the design page.
- Text contrast is at least 4.5:1. Status-colored text uses the darker ok-ink, warn-ink, danger-ink.
- Hit areas are at least 32×32px, and every button is reachable by keyboard.
- Picture-only buttons (panel PB, lamps) have an accessible name (e.g. "PB1 run").
- With "reduce motion", shaking, blinking and smoke are off. Sound can always be muted.

## 13. Schematic editing rules

Wires on a schematic are always 90° orthogonal. Sagging curved wires are only for real wiring on the 3D printed tray.

| Moment | What you see |
| --- | --- |
| While wiring | A navy dashed line (5·4px) follows the path the mouse took, with an arrow at the end |
| Near a terminal | Snaps to the nearest terminal within 22px. Green ring if it can connect; red ring + beep if not (same terminal, already connected) |
| After connecting | Goes 20px straight out of the terminal, then turns at 90° |
| Choosing a route | Among candidate routes, the one that avoids parts, is short and has few bends: +20 per bend, +1000 for crossing a part, +200 for doubling back; lowest score wins |
| Connected point | A terminal with two or more wires shows a filled dot |
| Crossing only | A 6px-radius bridge (arc) where a horizontal wire passes a vertical one |
| Unconnected terminal | Gray dashed ring + status strip "N terminals are not connected" |
| Selected | Part: navy outline + soft navy cell; wire: 9px soft navy band |

- **Tidy up:** one button snaps parts to a 40px grid, moves overlapping parts aside and re-routes every wire orthogonally. Use it right before a demo or a screenshot.
- **Show cause:** tap the status-strip sentence to keep only the problem section (wires, parts, terminals); the rest fades to 18% opacity.
- The grid is 20px; parts move in 20px steps while dragging.

![Free schematic](images/08b-free-schematic.png)

## 14. Run rules

Current flows only after pressing PB1 on the control panel. As in a real lab, changing a part or a condition switches the power off first.

1. Placing, moving, deleting or rotating a part, changing a value, or adding or removing a wire turns the power off (RL off, GL on), and the status strip says "The power is off."
2. Pressing PB1 (green) lights RL; the wires brighten once, then yellow bolts start to flow.
3. The switch knob operates the circuit, so it does not turn the power off.
4. Pressing PB2 (red) stops it.
5. A burned part stays burned until "Replace with a new part" is pressed.

![Circuit board](images/08-circuit-board.png)

## 15. Electrical craftsman exam screens

Practical exam problems 01–18 all use the same screen structure: drawing viewer, socket pin numbers, virtual test panel, wiring check. The design uses only the components in this guide.

| Part | Rule |
| --- | --- |
| Socket | Same order as printed on the socket top. 8P: top 6·5·4·3 / bottom 7·8·1·2. 12P: top 1–6 / bottom 7–12. Pin numbers in monospaced digits |
| Pin colors | Main circuit L1 brown · L2 black · L3 gray; coil/power navy; NO (a) contact green outline; NC (b) contact orange outline; common white; electrodes blue outline |
| Wiring check | Not a quiz: you run it on the drawing. Operating the test panel makes yellow bolts flow only on energized rungs of the live schematic (with a soft yellow glow), closed contacts show a green bar, energized coils fill navy. Operations actually observed (start, self-hold, sequential start, stop, auto, trip) get a check; hovering an item keeps only its rungs. The wiring-rule score (6/6) sits small in the schematic footer |
| Drawing | Original drawing as is, zoom 100·150·200%, source and supply spec underneath |
| Test panel | MCCB toggle, EOCR trip/reset, selector manual M / auto A, water level low/full, panel buttons (PB0 red stop, PB1 green start, held only while pressed), timer remaining, pilot lamps RL · GL · YL and buzzer BZ |
| Disqualification notice | Always show, as an orange warning line, that skipping the EOCR 10-4 NC contact means instant disqualification |

![Exam parts](images/15-exam-parts.png)

## 16. File locations

Reference code is on the `design-system` branch of `kite0970/voltaic-project`. The visual guide is the `/design` page.

| What | Where |
| --- | --- |
| Color, type size, radius, KEC wire tokens | `src/app/globals.css` (`@theme static`) — copy in [`voltaic-tokens.css`](./voltaic-tokens.css) |
| Fonts | `src/app/layout.tsx`, `src/app/fonts/PretendardVariable.woff2` |
| Micro-interactions (shake, power-on, smoke, fault blink) | `v-` classes at the end of `src/app/globals.css` |
| Fixed board calculation, diagnosis, danger tests | `src/app/design/circuit.ts` (+ `circuit.test.ts`) |
| Free schematic calculation, orthogonal routing, tidy-up | `src/app/design/freeCircuit.ts` (+ tests) |
| Exam pin numbers, wiring check, live sequence | `src/app/design/exam/` (+ tests), `public/exam/*.png` |
| Wire colors, weights, curves | `src/app/design/wire.ts` (VOLTAIC_WIRE_ENGINE_V4) |
| Sound effects | `src/app/design/sound.ts` |
| 3D lighting, part models | `src/app/design/Studio.tsx`, `public/models/*.glb` |
| Part pictures | `public/parts/*.png` |
| Visual guide | `/design` (`src/app/design/page.tsx`) |

**To do**

- [ ] Match wire colors to the KEC table and fault pink (#FF2BD6) in this guide
- [ ] Apply the four status icons and color tokens to VR screen text and panels too
- [ ] Replace the LED, resistor and diode GLBs with real-dimension models; clean up the slide switch material colors
- [ ] Match the lighting values (environment 0.45, Neutral tone mapping) with VR

---

### Other screens

| | |
| --- | --- |
| ![Lessons](images/09-lessons.png) | ![Parts order](images/10-parts-order.png) |
| ![Schematic](images/11-schematic.png) | ![Danger tests](images/13-danger-tests.png) |
| ![VR ready](images/14-vr-ready.png) | |
