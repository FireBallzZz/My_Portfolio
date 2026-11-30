# Forhad Siddique Rajon — Portfolio

Personal site of Forhad Siddique Rajon: machine learning researcher and
full-stack / backend developer, CSE at the University of Asia Pacific, Dhaka.

It has two ways in:

- **The portfolio** — about, skills (each linked to where it was used),
  projects, timeline and contact, laid out as an ML pipeline from input to
  output.
- **Rickshaw Run** — an optional browser game. You pedal a hand-painted
  rickshaw through Dhaka at night; each of the six fares drops you at a
  chapter of the story (university, thesis research, internship, shipped
  projects, toolbox, contact). Skippable for anyone in a hurry.

## Stack

- Next.js 16 (App Router), React 19, TypeScript
- Tailwind CSS v4
- Three.js for the hero particle field and the game, loaded only when needed
- Framer Motion for small entrance transitions
- Web Audio for the game's sounds (no audio files)
- Vercel Analytics

## How it's put together

```
app/                  layout, metadata, link-preview image, sitemap, robots
components/           page sections (Hero, About, Skills, Projects, ...)
components/game/      RickshawRun.tsx — the game's UI shell
  rickshaw/world.ts     map grid and the six story stops (pulled from lib/data)
  rickshaw/engine.ts    Three.js scene, arcade physics, traffic, minimap
  rickshaw/textures.ts  procedural rickshaw art, neon signs, facades
  rickshaw/sound.ts     synthesized bell, horns and chimes
lib/data.ts           all content — edit this file to update the site
```

All text on the site and in the game comes from `lib/data.ts`, so content
changes never need component edits.

## Run it locally

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
npm start
```

## Deploying

Set `NEXT_PUBLIC_SITE_URL` to the public address (for example
`https://forhad.dev`) so link previews, the sitemap and structured data use
the right domain. On Vercel the production domain is used automatically if
the variable is missing.
