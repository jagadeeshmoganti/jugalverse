export type Plan = {
  id: string;
  date: string;
  title: string;
  kind: "travel" | "plan" | "journal" | "idea";
  place: string;
  note: string;
  color: string;
};

export type JournalEntry = {
  id: string;
  title: string;
  date: string;
  mood: string;
  body: string;
};

export type Memory = {
  id: string;
  title: string;
  date: string;
  image: string;
  note: string;
};

export const plans: Plan[] = [
  {
    id: "plan-1",
    date: "2026-09-05",
    title: "Lake morning + brunch",
    kind: "plan",
    place: "Chicago lakefront",
    note: "Soft start: sunrise walk, photos, then find a bright brunch spot.",
    color: "bg-coral"
  },
  {
    id: "plan-2",
    date: "2026-09-12",
    title: "Mountain escape shortlist",
    kind: "idea",
    place: "Colorado / Utah / Banff",
    note: "Compare flight prices, cabins, scenic drives, and how much nature per day.",
    color: "bg-tide"
  },
  {
    id: "plan-3",
    date: "2026-09-18",
    title: "Weekend cabin reset",
    kind: "travel",
    place: "Starved Rock",
    note: "Pack hiking shoes, camera, cozy layer, and one no-laptop evening.",
    color: "bg-kelp"
  },
  {
    id: "plan-4",
    date: "2026-09-27",
    title: "September chapter notes",
    kind: "journal",
    place: "Home",
    note: "Write what felt alive this month and pick photos for memories.",
    color: "bg-sun"
  }
];

export const journalEntries: JournalEntry[] = [
  {
    id: "journal-1",
    title: "A softer September",
    date: "2026-09-01",
    mood: "clear",
    body: "Less rushing, more daylight. Make weekends feel like tiny vacations."
  },
  {
    id: "journal-2",
    title: "Trip itch is back",
    date: "2026-09-10",
    mood: "restless",
    body: "Need water, mountains, or both. Search for a place that feels cinematic but easy."
  }
];

export const memories: Memory[] = [
  {
    id: "memory-1",
    title: "Ocean brain reset",
    date: "2026-08-16",
    image:
      "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=80",
    note: "Keep chasing places that make the day feel wide open."
  },
  {
    id: "memory-2",
    title: "Trail light",
    date: "2026-08-24",
    image:
      "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=80",
    note: "Green, quiet, unhurried. This is the default mood."
  }
];

export const tripIdeas = [
  "Banff blue-lake week",
  "Pacific Coast photo drive",
  "Iceland shoulder-season loop",
  "Colorado cabin + hot springs",
  "Portugal coast workcation"
];
