/** Rickshaw Run — map layout and the six stops that tell Forhad's story.
 *  World units are metres. The city is a grid: roads every BLOCK metres,
 *  blocks in between. (0,0) is the centre of the map. */

import {
  profile,
  projects,
  internships,
  skillGroups,
  socials,
} from "@/lib/data";

export const GRID = 6; // blocks per side
export const BLOCK = 40; // road-centre to road-centre
export const ROAD = 12; // road width
export const HALF = (GRID * BLOCK) / 2; // 120 — map half-size

/** Centre of road line k (0..GRID) along one axis. */
export const roadAt = (k: number) => k * BLOCK - HALF;
/** Centre of block i (0..GRID-1) along one axis. */
export const blockCenter = (i: number) => roadAt(i) + BLOCK / 2;

export type StopId = "uap" | "lab" | "eutropia" | "bazaar" | "tong" | "gpo";

export type StopCard = {
  eyebrow: string;
  title: string;
  lines: string[];
  chips?: string[];
  links?: { label: string; href: string }[];
};

export type Stop = {
  id: StopId;
  name: string;
  /** Block the landmark occupies. */
  block: [number, number];
  /** Which side of the block the drop zone sits on. */
  side: "n" | "s" | "e" | "w";
  /** Neon sign colour. */
  color: string;
  mission: string;
  fare: number;
  card: StopCard;
};

const intern = internships[0];
const research = projects.find((p) => p.featured);
const shipped = projects.filter((p) => !p.featured);

export const STOPS: Stop[] = [
  {
    id: "uap",
    name: "UAP Campus",
    block: [1, 4],
    side: "e",
    color: "#ffd166",
    mission: "A first-year is late for class — drop them at UAP",
    fare: 80,
    card: {
      eyebrow: "Stop 1 · Education",
      title: profile.university,
      lines: [
        "B.Sc. in Computer Science & Engineering, graduating 2026.",
        "Data structures, algorithms and systems first — then straight into shipping real software.",
      ],
    },
  },
  {
    id: "lab",
    name: "Research Lab",
    block: [4, 4],
    side: "w",
    color: "#22d3ee",
    mission: "Deliver a hard drive of classroom footage to the Research Lab",
    fare: 120,
    card: {
      eyebrow: "Stop 2 · Thesis research",
      title: research?.title ?? "Research",
      lines: [
        research?.tagline ?? "",
        "Face, head pose, gaze and posture models fused into one attention score, with an LLM that turns it into advice for teachers.",
        "Introduces AGG — the Attention Generalization Gap — a new metric for cross-context drift.",
      ],
      chips: research?.tags,
    },
  },
  {
    id: "eutropia",
    name: "Eutropia HQ",
    block: [4, 1],
    side: "n",
    color: "#4cc38a",
    mission: "A backend engineer has a deploy at Eutropia HQ — step on it",
    fare: 150,
    card: {
      eyebrow: `Stop 3 · Internship · ${intern.period}`,
      title: `${intern.role}, ${intern.company}`,
      lines: intern.bullets.slice(0, 3),
      chips: intern.stack,
    },
  },
  {
    id: "bazaar",
    name: "Project Bazaar",
    block: [2, 2],
    side: "s",
    color: "#ff7ab6",
    mission: "Haul a crate of prototypes to the Project Bazaar",
    fare: 100,
    card: {
      eyebrow: `Stop 4 · ${shipped.length} shipped projects`,
      title: "Things I built and shipped",
      lines: shipped.map((p) => `${p.title} — ${p.tagline}`),
      links: shipped
        .flatMap((p) => {
          const live = p.links.find((l) => l.href.trim().startsWith("http"));
          return live ? [{ label: p.title, href: live.href.trim() }] : [];
        })
        .slice(0, 4),
    },
  },
  {
    id: "tong",
    name: "Cha Tong",
    block: [1, 1],
    side: "e",
    color: "#ff9f43",
    mission: "Rider's choice: a cup of cha at the tong stall",
    fare: 40,
    card: {
      eyebrow: "Stop 5 · Toolbox",
      title: "What's in the kit",
      lines: skillGroups.map((g) => `${g.label}: ${g.skills.join(", ")}`),
    },
  },
  {
    id: "gpo",
    name: "Dhaka GPO",
    block: [5, 3],
    side: "w",
    color: "#a78bfa",
    mission: "Last fare — post a letter at the GPO",
    fare: 60,
    card: {
      eyebrow: "Final stop · Contact",
      title: "Let's build something worth shipping",
      lines: [
        "Open to backend, full-stack and ML research roles.",
        `${profile.location} · GMT+6`,
      ],
      links: socials.map((s) => ({ label: s.label, href: s.href })),
    },
  },
];

/** World position of a stop's drop zone (on the road beside its block). */
export function stopZone(stop: Stop): { x: number; z: number } {
  const [i, j] = stop.block;
  const cx = blockCenter(i);
  const cz = blockCenter(j);
  const edge = BLOCK / 2; // block centre → road centre
  switch (stop.side) {
    case "n":
      return { x: cx, z: cz - edge };
    case "s":
      return { x: cx, z: cz + edge };
    case "e":
      return { x: cx + edge, z: cz };
    case "w":
      return { x: cx - edge, z: cz };
  }
}

export const isLandmark = (i: number, j: number) =>
  STOPS.some((s) => s.block[0] === i && s.block[1] === j);

/** What's painted on the back of the player's rickshaw, Dhaka style.
 *  `phone` is optional: digits are converted to Bangla numerals. Leave it
 *  empty to paint a Dhaka plate instead. It is public on the live site. */
export const RIDER = {
  name: "রাজন ভাই",
  phone: "",
};

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
export function toBanglaDigits(s: string) {
  return s.replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)]);
}
