# Curl It

Ever stare blankly at your terminal trying to remember if it's `-H` or `-header`? Googled "curl post json" for the 47th time this month?

**Curl It** is a desktop app for me... Because I can't remember curl's 200+ flags.

## What it does

Point. Click. Curl. That's it.

- Pick your HTTP method from a dropdown (no more `-X POST` typos)
- Add headers without `-H 'Content-Type: application/json'` finger gymnastics
- Paste your request body in a nice big text box
- Check a box for `-L`, `-v`, or `-k` instead of mass-producing Stack Overflow tabs

## Run it (dev mode)

```bash
npm install
npm start
```

## Build & Install (Mac)

```bash
npm run build
open dist/Curl\ It-1.0.0-arm64.dmg
```

Drag the app to Applications. Done.

macOS will complain it's from an "unidentified developer" because I'm not paying Apple $99/year. Right-click the app and select "Open".

## Why

Because life is too short to remember if `--data` and `-d` are the same thing. (They are.)
