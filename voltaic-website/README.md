# VOLTAIC Website

A beginner-friendly DC circuit learning website (Korean UI), built with Next.js 15, React 19, Tailwind CSS v4 and react-three-fiber.

**Open it online (no install): https://kite0970.github.io/voltaic-project/**

The online version is a static build served from the `gh-pages` branch. To run it on your own computer instead, see *Running the server* below.

## Learning flow

1. **Parts** – explore each component in 3D and learn its electrical symbol
2. **Build a circuit** – place parts on a workbench, wire them terminal to terminal, and watch current flow
3. **Read schematics** – step through live diagrams: read, predict, then check
4. **Safety practice** – pick a real object (flashlight, door lock, pull-chain lamp, fan, telegraph) and run its circuit safely
5. **Pre-build check** – follow the assembly tray, print the wiring sheet, pass the O/X checklist, then open the parts cart

Extras: Electrician exam practice (`/exam`) and a progress page (`/me`).

---

## Running the server

Anyone with access to this repository can run the site on their own computer by following these rules.

### Rule 1 · Requirements

| Tool | Version | Check with |
| --- | --- | --- |
| Node.js | **18.18 or newer** (20 LTS recommended, see `.nvmrc`) | `node -v` |
| npm | comes with Node.js | `npm -v` |
| Git | any recent version | `git --version` |

Install Node.js from https://nodejs.org (choose the LTS version).

### Rule 2 · Get the code

The repository is private. Ask the owner to add your GitHub account as a collaborator first.

```bash
git clone https://github.com/kite0970/voltaic-project.git
cd voltaic-project/voltaic-website
```

Always run the commands below **inside the `voltaic-website` folder**. The repository root contains other projects.

### Rule 3 · Install once

```bash
npm ci
```

Use `npm ci`, not `npm install`. It installs the exact versions in `package-lock.json`, so everyone runs the same code. Run it again whenever `package-lock.json` changes after a `git pull`.

### Rule 4 · Choose how to run it

| Goal | Command | Open |
| --- | --- | --- |
| Work on the code (auto reload) | `npm run dev` | http://localhost:3000 |
| Run it like the real site | `npm run build` then `npm start` | http://localhost:3000 |
| Let other devices on the same Wi-Fi open it | `npm run build` then `npm run start:lan` | `http://<this computer's IP>:3000` |

- **Change the port** if 3000 is taken: `npm run dev -- -p 3001` or `npm start -- -p 3001`.
- **Find your IP address**: macOS `ipconfig getifaddr en0`, Windows `ipconfig` (IPv4 Address).
- With `start:lan`, other people must be on the **same network**, and your firewall must allow Node.js.
- Stop the server with `Ctrl + C`.

### Rule 5 · Keep it up to date

```bash
git pull
npm ci          # only if package-lock.json changed
npm run build   # needed again before npm start
```

### Rule 6 · Check before you share changes

```bash
npm test        # 177 tests should pass
npm run lint
npm run build
```

### Saved progress

Progress is stored in each visitor's browser (localStorage), not on the server. To clear it, open any page with `?reset` (for example http://localhost:3000/?reset) or use **내 기록 보기 → 기록 지우기**.

### Troubleshooting

| Problem | Fix |
| --- | --- |
| `Port 3000 is in use` | Use another port: `npm start -- -p 3001` |
| `npm start` says no build found | Run `npm run build` first |
| 3D area says it cannot draw | The browser has WebGL turned off. Turn on hardware acceleration or try Chrome. The rest of the page still works. |
| Other devices cannot connect | Use `npm run start:lan`, check both devices are on the same Wi-Fi, and allow Node.js through the firewall |
| Errors after `git pull` | Delete `node_modules` and `.next`, then run `npm ci` and `npm run build` again |

## Credits

3D object models in `public/models/objects/` are CC0 from Poly Haven. See `public/models/objects/CREDITS.txt`.
