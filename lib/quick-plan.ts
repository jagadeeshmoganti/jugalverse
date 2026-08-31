export type ParsedQuickPlan =
  | {
      ok: true;
      date: string;
      title: string;
      place: string;
      note: string;
    }
  | {
      ok: false;
      message: string;
    };

const months: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11
};

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function isoDate(year: number, month: number, day: number) {
  return `${year}-${pad(month + 1)}-${pad(day)}`;
}

function normalizeYear(month: number, day: number, year: number | undefined, now: Date) {
  if (year) {
    return year;
  }

  const candidate = new Date(now.getFullYear(), month, day);
  return candidate < new Date(now.getFullYear(), now.getMonth(), now.getDate())
    ? now.getFullYear() + 1
    : now.getFullYear();
}

function findDate(command: string, now: Date) {
  const isoMatch = command.match(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/);
  if (isoMatch) {
    return {
      raw: isoMatch[0],
      date: isoDate(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]))
    };
  }

  if (/\btoday\b/i.test(command)) {
    return {
      raw: command.match(/\btoday\b/i)?.[0] ?? "today",
      date: isoDate(now.getFullYear(), now.getMonth(), now.getDate())
    };
  }

  if (/\btomorrow\b/i.test(command)) {
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    return {
      raw: command.match(/\btomorrow\b/i)?.[0] ?? "tomorrow",
      date: isoDate(tomorrow.getFullYear(), tomorrow.getMonth(), tomorrow.getDate())
    };
  }

  const monthNames = Object.keys(months).join("|");
  const monthFirst = new RegExp(
    `\\b(${monthNames})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(20\\d{2}))?\\b`,
    "i"
  );
  const monthFirstMatch = command.match(monthFirst);

  if (monthFirstMatch) {
    const month = months[monthFirstMatch[1].toLowerCase()];
    const day = Number(monthFirstMatch[2]);
    const year = normalizeYear(month, day, Number(monthFirstMatch[3]) || undefined, now);

    return {
      raw: monthFirstMatch[0],
      date: isoDate(year, month, day)
    };
  }

  const dayFirst = new RegExp(
    `\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(${monthNames})\\.?(?:,?\\s+(20\\d{2}))?\\b`,
    "i"
  );
  const dayFirstMatch = command.match(dayFirst);

  if (dayFirstMatch) {
    const month = months[dayFirstMatch[2].toLowerCase()];
    const day = Number(dayFirstMatch[1]);
    const year = normalizeYear(month, day, Number(dayFirstMatch[3]) || undefined, now);

    return {
      raw: dayFirstMatch[0],
      date: isoDate(year, month, day)
    };
  }

  return null;
}

export function parseQuickPlan(command: string, now = new Date()): ParsedQuickPlan {
  const cleanCommand = command.trim();

  if (!cleanCommand) {
    return { ok: false, message: "Give me a day and a plan." };
  }

  const parsedDate = findDate(cleanCommand, now);

  if (!parsedDate) {
    return { ok: false, message: "I need a date like Sep 14, tomorrow, or 2026-09-14." };
  }

  let cleanedTitle = cleanCommand
    .replace(parsedDate.raw, " ")
    .replace(/^(hey\s+)?jugalverse,?\s*/i, "")
    .replace(/\b(block|book|save|add|put|schedule|hold)\b/gi, " ")
    .replace(/\b(my\s+)?calendar\b/gi, " ")
    .replace(/\b(on|for|to)\b\s*$/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(for|on|to|about)\s+/i, "");

  if (!cleanedTitle) {
    cleanedTitle = "Fresh plan";
  }

  const placeMatch = cleanedTitle.match(/\bat\s+(.+)$/i);
  const place = placeMatch?.[1]?.trim() || "TBD";
  const title = placeMatch
    ? cleanedTitle.replace(/\bat\s+(.+)$/i, "").trim() || cleanedTitle
    : cleanedTitle;

  return {
    ok: true,
    date: parsedDate.date,
    title,
    place,
    note: `Added from: "${cleanCommand}"`
  };
}
