# VOLTAIC Website

A beginner-friendly DC circuit learning website (Korean UI), built with Next.js 15, React 19, Tailwind CSS v4 and react-three-fiber.

## Learning flow

1. **Parts** – explore each component in 3D and learn its electrical symbol
2. **Build a circuit** – place parts on a workbench, wire them terminal to terminal, and watch current flow
3. **Read schematics** – step through live diagrams: read, predict, then check
4. **Safety practice** – pick a real object (flashlight, door lock, pull-chain lamp, fan, telegraph) and run its circuit safely
5. **Pre-build check** – follow the assembly tray, print the wiring sheet, pass the O/X checklist, then open the parts cart

Extras: Electrician exam practice (`/exam`) and a progress page (`/me`). Progress is saved in the browser; open any page with `?reset` to clear it.

## Run locally

```bash
cd voltaic-website
npm install
npm run dev      # http://localhost:3000
npm test         # vitest
```

## Credits

3D object models in `public/models/objects/` are CC0 from Poly Haven — see `public/models/objects/CREDITS.txt`.
