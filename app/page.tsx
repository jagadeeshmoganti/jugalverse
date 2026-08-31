"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  CalendarDays,
  Camera,
  Check,
  ChevronRight,
  Compass,
  Copy,
  Database,
  Download,
  ExternalLink,
  Flame,
  KeyRound,
  Link2,
  LockKeyhole,
  LogOut,
  Map,
  MessageCircle,
  Mountain,
  PenLine,
  Plus,
  Rocket,
  Send,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Waves,
  X
} from "lucide-react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { journalEntries, memories, Plan, plans, tripIdeas } from "@/lib/demo-data";
import { parseQuickPlan } from "@/lib/quick-plan";

type SectionId =
  | "today"
  | "calendar"
  | "chapters"
  | "journal"
  | "memories"
  | "trips"
  | "launch";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const navItems: Array<{
  id: SectionId;
  label: string;
  icon: typeof Sparkles;
}> = [
  { id: "today", label: "Today", icon: Sparkles },
  { id: "calendar", label: "Calendar", icon: CalendarDays },
  { id: "chapters", label: "Chapters", icon: Mountain },
  { id: "journal", label: "Journal", icon: PenLine },
  { id: "memories", label: "Memories", icon: Camera },
  { id: "trips", label: "Trips", icon: Compass },
  { id: "launch", label: "Launch", icon: Rocket }
];

const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const LOCAL_PLAN_STORAGE_KEY = "jugalverse.plans.v1";
const LOCAL_PHONE_PREVIEW_URL = "http://10.0.0.123:3000";

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function monthDays(year: number, month: number) {
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: Array<Date | null> = Array(firstDay).fill(null);

  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(new Date(year, month, day));
  }

  while (cells.length % 7 !== 0) {
    cells.push(null);
  }

  return cells;
}

function dateKey(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function friendlyDate(date: string) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    weekday: "short"
  }).format(new Date(`${date}T12:00:00`));
}

function longDate(date: string) {
  return new Intl.DateTimeFormat("en", {
    month: "long",
    day: "numeric",
    weekday: "long"
  }).format(new Date(`${date}T12:00:00`));
}

function kindBadge(kind: Plan["kind"]) {
  switch (kind) {
    case "travel":
      return "bg-aqua text-forest";
    case "journal":
      return "bg-lilac text-forest";
    case "idea":
      return "bg-acid text-forest";
    default:
      return "bg-pop text-white";
  }
}

function makePlanId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `plan-${Date.now()}`;
}

function getStoredPlans() {
  if (typeof window === "undefined") {
    return plans;
  }

  const storedPlans = window.localStorage.getItem(LOCAL_PLAN_STORAGE_KEY);

  if (!storedPlans) {
    return plans;
  }

  try {
    const parsedPlans = JSON.parse(storedPlans) as Plan[];
    return Array.isArray(parsedPlans) ? parsedPlans : plans;
  } catch {
    window.localStorage.removeItem(LOCAL_PLAN_STORAGE_KEY);
    return plans;
  }
}

function getInitialShareUrl() {
  return LOCAL_PHONE_PREVIEW_URL;
}

export default function Home() {
  const localPlansReady = useRef(false);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [isDemo, setIsDemo] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [activeSection, setActiveSection] = useState<SectionId>("today");
  const [planList, setPlanList] = useState<Plan[]>(plans);
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(plans[0]);
  const [loginMessage, setLoginMessage] = useState("");
  const [appMessage, setAppMessage] = useState("");
  const [copyMessage, setCopyMessage] = useState("");
  const [shareUrl, setShareUrl] = useState(getInitialShareUrl);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    if (!supabase) {
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        setIsUnlocked(true);
      }
    });

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsUnlocked(Boolean(session));
      setIsDemo(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const handler = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  useEffect(() => {
    let isMounted = true;

    queueMicrotask(() => {
      if (!isMounted) {
        return;
      }

      const storedPlans = getStoredPlans();
      setPlanList(storedPlans);
      setSelectedPlan(storedPlans[0] ?? plans[0]);
      localPlansReady.current = true;
    });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!localPlansReady.current) {
      return;
    }

    window.localStorage.setItem(LOCAL_PLAN_STORAGE_KEY, JSON.stringify(planList));
  }, [planList]);

  useEffect(() => {
    queueMicrotask(() => {
      const currentUrl = window.location.href;
      const isLocalhost = ["localhost", "127.0.0.1"].includes(window.location.hostname);
      setShareUrl(isLocalhost ? LOCAL_PHONE_PREVIEW_URL : currentUrl);
    });
  }, []);

  const todayKey = dateKey(new Date());
  const sortedPlans = useMemo(
    () => [...planList].sort((a, b) => a.date.localeCompare(b.date)),
    [planList]
  );
  const nextPlan = sortedPlans.find((plan) => plan.date >= todayKey) ?? sortedPlans[0];

  const planByDate = useMemo(() => {
    return planList.reduce<Record<string, Plan[]>>((acc, plan) => {
      acc[plan.date] = [...(acc[plan.date] ?? []), plan];
      return acc;
    }, {});
  }, [planList]);

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoginMessage("");

    if (!isSupabaseConfigured) {
      setLoginMessage("Real sign-in is not connected yet. Use Preview Jugalverse for this local build.");
      return;
    }

    if (!email || !password) {
      setLoginMessage("Email and password are both required.");
      return;
    }

    const { error } = await supabase!.auth.signInWithPassword({ email, password });

    if (error) {
      setLoginMessage(error.message);
      return;
    }

    setIsUnlocked(true);
    setIsDemo(false);
  };

  const addPlanFromCommand = (command: string) => {
    const parsed = parseQuickPlan(command);

    if (!parsed.ok) {
      setAppMessage(parsed.message);
      return false;
    }

    const newPlan: Plan = {
      id: makePlanId(),
      date: parsed.date,
      title: parsed.title,
      kind: "plan",
      place: parsed.place,
      note: parsed.note,
      color: "bg-acid"
    };

    setPlanList((currentPlans) => [newPlan, ...currentPlans]);
    setSelectedPlan(newPlan);
    setActiveSection("calendar");
    setAppMessage(`Blocked ${friendlyDate(parsed.date)} for ${parsed.title}.`);
    return true;
  };

  const handleInstall = async () => {
    if (!installPrompt) {
      setAppMessage("Install shows up after the hosted app is opened in a supported browser.");
      return;
    }

    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const copyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopyMessage("Copied. Send it to yourself on WhatsApp or pin it somewhere.");
    } catch {
      setCopyMessage("Copy was blocked by the browser. Long-press the link below instead.");
    }
  };

  const handleLogout = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }

    setIsUnlocked(false);
    setIsDemo(false);
    setLoginMessage("");
  };

  if (!isUnlocked) {
    return (
      <main className="relative min-h-screen overflow-hidden bg-forest text-cloud">
        <Image
          src="https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=2200&q=88"
          alt="Ocean cliffs and green mountains"
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-[linear-gradient(115deg,rgba(7,17,15,0.92)_0%,rgba(7,17,15,0.55)_48%,rgba(7,17,15,0.86)_100%)]" />
        <div className="aurora absolute inset-0 opacity-80" />
        <section className="noise relative z-10 grid min-h-screen items-center px-4 py-8 sm:px-6">
          <div className="mx-auto grid w-full max-w-7xl gap-5 lg:grid-cols-[minmax(0,1.2fr)_420px] lg:items-end">
            <div className="space-y-4 sm:space-y-5">
              <div className="inline-flex items-center gap-2 rounded-[8px] border border-white/16 bg-white/10 px-3 py-2 text-sm font-bold backdrop-blur">
                <Waves size={16} />
                private beta for Jugal
              </div>
              <h1 className="display-font max-w-5xl text-5xl font-bold leading-[0.9] sm:text-8xl lg:text-[8.8rem]">
                Your life, but cinematic.
              </h1>
              <p className="max-w-2xl text-lg leading-7 text-white/82 sm:text-2xl sm:leading-8">
                Jugalverse keeps the plan, the chapter, the trip idea, and the memory
                in one place that feels worth opening.
              </p>
              <div className="grid max-w-2xl grid-cols-3 gap-2 text-xs font-bold sm:text-base">
                {["today board", "trip brain", "memory roll"].map((item) => (
                  <div key={item} className="glass-panel rounded-[8px] px-3 py-3 sm:py-4">
                    {item}
                  </div>
                ))}
              </div>
            </div>

            <form onSubmit={handleLogin} className="glass-panel rounded-[8px] p-4 sm:p-5">
              <div className="mb-5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-black uppercase tracking-[0.22em] text-acid">
                    Jugalverse
                  </p>
                  <h2 className="display-font mt-1 text-3xl font-bold">Private entrance</h2>
                </div>
                <div className="grid size-12 place-items-center rounded-[8px] bg-acid text-forest">
                  <LockKeyhole size={22} />
                </div>
              </div>

              <label className="mb-2 block text-sm font-bold text-white/75">Email</label>
              <input
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="jugal@example.com"
                className="mb-4 h-12 w-full rounded-[8px] border border-white/18 bg-white/92 px-4 text-forest outline-none ring-acid/45 transition focus:ring-4 disabled:cursor-not-allowed disabled:opacity-60"
                disabled={!isSupabaseConfigured}
              />
              <label className="mb-2 block text-sm font-bold text-white/75">Password</label>
              <input
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={isSupabaseConfigured ? "your password" : "connect Supabase first"}
                type="password"
                className="mb-4 h-12 w-full rounded-[8px] border border-white/18 bg-white/92 px-4 text-forest outline-none ring-acid/45 transition focus:ring-4 disabled:cursor-not-allowed disabled:opacity-60"
                disabled={!isSupabaseConfigured}
              />

              <div className={`grid gap-3 ${isSupabaseConfigured ? "grid-cols-1" : "grid-cols-2"}`}>
                <button
                  type="submit"
                  className="pressable flex h-11 items-center justify-center gap-2 rounded-[8px] bg-acid px-3 text-sm font-black text-forest disabled:cursor-not-allowed disabled:opacity-55 sm:h-12 sm:px-4 sm:text-base"
                  disabled={!isSupabaseConfigured}
                >
                  <LockKeyhole size={18} />
                  Sign in
                </button>
                {!isSupabaseConfigured ? (
                  <button
                    type="button"
                    onClick={() => {
                      setIsUnlocked(true);
                      setIsDemo(true);
                    }}
                    className="pressable flex h-11 items-center justify-center gap-2 rounded-[8px] border border-white/20 bg-white/12 px-3 text-sm font-black text-white sm:h-12 sm:px-4 sm:text-base"
                  >
                    <Sparkles size={18} />
                    Preview
                  </button>
                ) : null}
              </div>

              <p className="mt-4 rounded-[8px] border border-white/12 bg-white/8 p-3 text-sm text-white/76">
                {isSupabaseConfigured
                  ? "Real sign-in is active. There is no preview bypass on the hosted app."
                  : "Real sign-in is locked until Supabase keys are added. Preview is clearly separate."}
              </p>
              {loginMessage ? (
                <p className="mt-3 rounded-[8px] bg-pop/24 p-3 text-sm font-bold text-white">
                  {loginMessage}
                </p>
              ) : null}
            </form>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-forest text-cloud">
      <div className="fixed inset-0 -z-10">
        <Image
          src="https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=2200&q=85"
          alt="Starry mountain sky"
          fill
          priority
          sizes="100vw"
          className="object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,17,15,0.64),#07110f_58%,#07110f)]" />
        <div className="aurora absolute inset-0 opacity-70" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-4 py-4 sm:px-6">
        <header className="sticky top-3 z-30 mb-4 rounded-[8px] border border-white/12 bg-forest/72 px-3 py-3 shadow-glow backdrop-blur-2xl">
          <nav className="flex flex-wrap items-center justify-between gap-3">
            <button
              onClick={() => setActiveSection("today")}
              className="pressable flex items-center gap-3 rounded-[8px] px-2 py-1 text-left"
              aria-label="Go to Today"
            >
              <span className="grid size-11 place-items-center rounded-[8px] bg-acid text-forest">
                <Mountain size={22} />
              </span>
              <span>
                <span className="display-font block text-2xl font-bold leading-6">Jugalverse</span>
                <span className="block text-xs font-bold uppercase tracking-[0.18em] text-white/56">
                  {isDemo ? "preview mode" : "private mode"}
                </span>
              </span>
            </button>

            <div className="flex flex-1 flex-wrap justify-end gap-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveSection(item.id)}
                    className={`pressable flex h-10 items-center gap-2 rounded-[8px] px-3 text-sm font-black ${
                      activeSection === item.id
                        ? "bg-cloud text-forest"
                        : "border border-white/10 bg-white/8 text-white hover:bg-white/14"
                    }`}
                  >
                    <Icon size={17} />
                    <span className="hidden sm:inline">{item.label}</span>
                  </button>
                );
              })}
              <button
                onClick={handleInstall}
                className="pressable grid h-10 w-10 place-items-center rounded-[8px] border border-white/10 bg-white/8"
                aria-label="Install app"
                title="Install"
              >
                <Download size={17} />
              </button>
              <button
                onClick={handleLogout}
                className="pressable grid h-10 w-10 place-items-center rounded-[8px] bg-pop text-white"
                aria-label="Log out"
                title="Log out"
              >
                <LogOut size={17} />
              </button>
            </div>
          </nav>
        </header>

        {appMessage ? (
          <div className="mb-4 flex items-center justify-between gap-3 rounded-[8px] border border-acid/30 bg-acid/15 px-4 py-3 text-sm font-bold text-cloud backdrop-blur-xl">
            <span>{appMessage}</span>
            <button onClick={() => setAppMessage("")} aria-label="Dismiss">
              <X size={17} />
            </button>
          </div>
        ) : null}

        <section className="grid gap-4 lg:grid-cols-[minmax(0,1.45fr)_390px]">
          <div className="ink-panel overflow-hidden rounded-[8px] p-5 sm:p-7">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className="rounded-[8px] bg-acid px-3 py-2 text-sm font-black text-forest">
                Aug 31
              </span>
              <span className="rounded-[8px] bg-white/10 px-3 py-2 text-sm font-bold text-white/76">
                Chicago basecamp
              </span>
              <span className="rounded-[8px] bg-lilac px-3 py-2 text-sm font-black text-forest">
                travel brain on
              </span>
            </div>
            <h1 className="display-font max-w-4xl text-5xl font-bold leading-[0.95] sm:text-7xl">
              Block the plan before the vibe disappears.
            </h1>
            <p className="mt-4 max-w-2xl text-lg leading-7 text-white/70">
              Say it messy. Jugalverse turns it into a calendar block and keeps the
              day from floating away.
            </p>
            <QuickCommand onAddPlan={addPlanFromCommand} />
          </div>

          <aside className="relative overflow-hidden rounded-[8px] border border-white/12 bg-forest text-cloud shadow-glow">
            <Image
              src="https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=85"
              alt="Ocean waves"
              fill
              sizes="(max-width: 1024px) 100vw, 390px"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,17,15,0.02),rgba(7,17,15,0.5)_44%,#07110f_100%)]" />
            <div className="relative flex min-h-[360px] flex-col justify-end p-5">
              <p className="mb-2 inline-flex w-fit items-center gap-2 rounded-[8px] bg-acid px-3 py-2 text-sm font-black text-forest">
                <Flame size={16} />
                next up
              </p>
              <h2 className="display-font text-4xl font-bold leading-none">{nextPlan.title}</h2>
              <p className="mt-3 font-bold text-white/72">
                {longDate(nextPlan.date)} at {nextPlan.place}
              </p>
              <button
                onClick={() => {
                  setSelectedPlan(nextPlan);
                  setActiveSection("calendar");
                }}
                className="pressable mt-5 flex h-11 items-center justify-center gap-2 rounded-[8px] bg-cloud px-4 font-black text-forest"
              >
                Open plan
                <ChevronRight size={18} />
              </button>
            </div>
          </aside>
        </section>

        <section className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-4">
            {activeSection === "today" ? (
              <TodaySection
                planList={planList}
                nextPlan={nextPlan}
                onPickPlan={(plan) => {
                  setSelectedPlan(plan);
                  setActiveSection("calendar");
                }}
              />
            ) : null}
            {activeSection === "calendar" ? (
              <CalendarSection
                planByDate={planByDate}
                planList={planList}
                selectedPlan={selectedPlan}
                setSelectedPlan={setSelectedPlan}
              />
            ) : null}
            {activeSection === "chapters" ? <ChaptersSection planList={planList} /> : null}
            {activeSection === "journal" ? <JournalSection /> : null}
            {activeSection === "memories" ? <MemoriesSection /> : null}
            {activeSection === "trips" ? <TripsSection onAddPlan={addPlanFromCommand} /> : null}
            {activeSection === "launch" ? (
              <LaunchSection
                copyMessage={copyMessage}
                isDemo={isDemo}
                onCopyLink={copyShareLink}
                onInstall={handleInstall}
                shareUrl={shareUrl}
              />
            ) : null}
          </div>

          <aside className="space-y-4">
            <SideQuest planList={sortedPlans} onPickPlan={setSelectedPlan} onOpen={setActiveSection} />
            <LaunchMiniPanel
              onOpen={() => setActiveSection("launch")}
              shareUrl={shareUrl}
            />
          </aside>
        </section>
      </div>
    </main>
  );
}

function QuickCommand({ onAddPlan }: { onAddPlan: (command: string) => boolean }) {
  const [command, setCommand] = useState("Block Sep 14 for sunset picnic at Montrose Beach");

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const added = onAddPlan(command);

    if (added) {
      setCommand("");
    }
  };

  return (
    <form onSubmit={submit} className="mt-6 rounded-[8px] border border-white/14 bg-white/10 p-2 backdrop-blur">
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="flex min-h-14 flex-1 items-center gap-3 rounded-[8px] bg-cloud px-4 text-forest">
          <MessageCircle size={20} className="shrink-0 text-pop" />
          <input
            value={command}
            onChange={(event) => setCommand(event.target.value)}
            placeholder="Block Sep 21 for mountain cabin search"
            className="h-12 min-w-0 flex-1 bg-transparent text-base font-semibold outline-none placeholder:text-forest/46"
          />
        </div>
        <button
          type="submit"
          className="pressable flex h-14 items-center justify-center gap-2 rounded-[8px] bg-acid px-5 font-black text-forest"
        >
          <Send size={18} />
          Block it
        </button>
      </div>
    </form>
  );
}

function TodaySection({
  planList,
  nextPlan,
  onPickPlan
}: {
  planList: Plan[];
  nextPlan: Plan;
  onPickPlan: (plan: Plan) => void;
}) {
  const stats = [
    { value: planList.length, label: "planned sparks", body: "Not busy. Just intentionally booked." },
    { value: "5", label: "trip tabs", body: "Ideas that deserve a full-screen spiral." },
    { value: "12", label: "open skies", body: "Free days with room for plot twists." }
  ];

  return (
    <section className="grid gap-4 xl:grid-cols-[1fr_1fr]">
      <div className="grid gap-3 sm:grid-cols-3 xl:col-span-2">
        {stats.map((stat) => (
          <div key={stat.label} className="pressable ink-panel rounded-[8px] p-5">
            <p className="display-font text-5xl font-bold text-acid">{stat.value}</p>
            <h2 className="mt-2 text-lg font-black">{stat.label}</h2>
            <p className="mt-2 text-sm leading-5 text-white/62">{stat.body}</p>
          </div>
        ))}
      </div>

      <div className="ink-panel rounded-[8px] p-5">
        <p className="text-sm font-black uppercase tracking-[0.2em] text-aqua">Today board</p>
        <h2 className="display-font mt-2 text-3xl font-bold">Do one thing worth remembering.</h2>
        <div className="mt-5 space-y-3">
          {["Check the lake weather", "Pick a September weekend", "Save one memory photo"].map(
            (item) => (
              <div key={item} className="flex items-center gap-3 rounded-[8px] bg-white/8 p-3">
                <span className="grid size-7 place-items-center rounded-[8px] bg-acid text-forest">
                  <Check size={16} />
                </span>
                <span className="font-bold text-white/82">{item}</span>
              </div>
            )
          )}
        </div>
      </div>

      <button
        onClick={() => onPickPlan(nextPlan)}
        className="pressable overflow-hidden rounded-[8px] border border-white/12 bg-cloud text-left text-forest"
      >
        <div className="grid sm:grid-cols-[180px_1fr]">
          <div className="relative min-h-[190px]">
            <Image
              src="https://images.unsplash.com/photo-1517824806704-9040b037703b?auto=format&fit=crop&w=700&q=85"
              alt="Forest path"
              fill
              sizes="(max-width: 640px) 100vw, 180px"
              className="object-cover"
            />
          </div>
          <div className="p-5">
            <p className="text-sm font-black text-pop">{friendlyDate(nextPlan.date)}</p>
            <h2 className="display-font mt-2 text-3xl font-bold">{nextPlan.title}</h2>
            <p className="mt-3 font-semibold text-forest/68">{nextPlan.note}</p>
          </div>
        </div>
      </button>
    </section>
  );
}

function CalendarSection({
  planByDate,
  planList,
  selectedPlan,
  setSelectedPlan
}: {
  planByDate: Record<string, Plan[]>;
  planList: Plan[];
  selectedPlan: Plan | null;
  setSelectedPlan: (plan: Plan) => void;
}) {
  const cells = monthDays(2026, 8);

  return (
    <section className="ink-panel rounded-[8px] p-4 sm:p-6">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-black uppercase tracking-[0.22em] text-acid">Calendar</p>
          <h2 className="display-font mt-1 text-4xl font-bold">September 2026</h2>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center text-xs font-black sm:text-sm">
          <span className="rounded-[8px] bg-acid px-3 py-2 text-forest">planned</span>
          <span className="rounded-[8px] bg-aqua/24 px-3 py-2 text-aqua">weekend</span>
          <span className="rounded-[8px] bg-white/8 px-3 py-2 text-white/58">empty</span>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {weekdays.map((day) => (
          <div key={day} className="pb-2 text-center text-[11px] font-black uppercase text-white/42">
            {day}
          </div>
        ))}
        {cells.map((day, index) => {
          if (!day) {
            return <div key={`empty-${index}`} className="aspect-square rounded-[8px]" />;
          }

          const key = dateKey(day);
          const dailyPlans = planByDate[key] ?? [];
          const plan = dailyPlans[0];
          const isWeekend = day.getDay() === 0 || day.getDay() === 6;

          return (
            <button
              key={key}
              onClick={() => plan && setSelectedPlan(plan)}
              className={`pressable relative aspect-square overflow-hidden rounded-[8px] border p-2 text-left ${
                plan
                  ? "border-acid bg-cloud text-forest shadow-[0_18px_44px_rgba(217,255,90,0.24)]"
                  : isWeekend
                    ? "border-aqua/40 bg-aqua/15 text-cloud"
                    : "border-white/10 bg-white/[0.055] text-white/55"
              }`}
              aria-label={plan ? `${day.getDate()} ${plan.title}` : `${day.getDate()} open day`}
            >
              <span className="display-font text-base font-bold sm:text-xl">{day.getDate()}</span>
              {plan ? (
                <>
                  <span className={`absolute right-1.5 top-1.5 size-2 rounded-[8px] ${kindBadge(plan.kind)}`} />
                  <span className="mt-1 hidden text-[11px] font-black leading-tight sm:block">
                    {plan.title}
                  </span>
                  {dailyPlans.length > 1 ? (
                    <span className="absolute bottom-1.5 right-1.5 rounded-[8px] bg-forest px-1.5 py-0.5 text-[10px] font-black text-cloud">
                      +{dailyPlans.length - 1}
                    </span>
                  ) : null}
                </>
              ) : (
                <span className="mt-1 hidden text-[11px] font-bold leading-tight sm:block">
                  {isWeekend ? "weekend" : "free"}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="rounded-[8px] border border-white/10 bg-white/8 p-5">
          {selectedPlan ? (
            <>
              <span className={`rounded-[8px] px-3 py-1 text-xs font-black ${kindBadge(selectedPlan.kind)}`}>
                {selectedPlan.kind}
              </span>
              <p className="mt-4 text-sm font-black text-acid">{longDate(selectedPlan.date)}</p>
              <h3 className="display-font mt-1 text-4xl font-bold leading-tight">{selectedPlan.title}</h3>
              <p className="mt-3 font-bold text-aqua">{selectedPlan.place}</p>
              <p className="mt-3 leading-7 text-white/70">{selectedPlan.note}</p>
            </>
          ) : (
            <p className="text-white/70">Pick a glowing date to open the plan.</p>
          )}
        </div>
        <div className="rounded-[8px] border border-white/10 bg-acid p-5 text-forest">
          <p className="display-font text-5xl font-bold">{planList.length}</p>
          <h3 className="mt-2 text-xl font-black">things on deck</h3>
          <p className="mt-3 text-sm font-semibold text-forest/72">
            Empty days stay calm. Planned days pop. Weekends get their own glow.
          </p>
        </div>
      </div>
    </section>
  );
}

function ChaptersSection({ planList }: { planList: Plan[] }) {
  return (
    <section className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
      <div className="ink-panel rounded-[8px] p-6">
        <p className="text-sm font-black uppercase tracking-[0.22em] text-lilac">Chapters</p>
        <h2 className="display-font mt-2 text-5xl font-bold leading-none">
          September: soft reset, loud memories.
        </h2>
        <p className="mt-4 max-w-xl leading-7 text-white/68">
          A month page that collects plans, notes, photos, places, and the tiny
          theme that made it feel like yours.
        </p>
      </div>
      <div className="space-y-3">
        {planList.slice(0, 4).map((plan, index) => (
          <div key={plan.id} className="pressable rounded-[8px] border border-white/12 bg-white/10 p-4">
            <p className="text-sm font-black text-acid">
              0{index + 1} / {friendlyDate(plan.date)}
            </p>
            <h3 className="mt-1 text-xl font-black">{plan.title}</h3>
          </div>
        ))}
      </div>
    </section>
  );
}

function JournalSection() {
  return (
    <section className="space-y-4">
      <div className="ink-panel rounded-[8px] p-6">
        <p className="text-sm font-black uppercase tracking-[0.22em] text-pop">Journal</p>
        <h2 className="display-font mt-2 text-5xl font-bold">Notes that do not sound like homework.</h2>
      </div>
      {journalEntries.map((entry) => (
        <article key={entry.id} className="pressable rounded-[8px] border border-white/12 bg-cloud p-5 text-forest">
          <p className="text-sm font-black text-pop">
            {friendlyDate(entry.date)} / mood: {entry.mood}
          </p>
          <h3 className="display-font mt-2 text-3xl font-bold">{entry.title}</h3>
          <p className="mt-3 leading-7 text-forest/70">{entry.body}</p>
        </article>
      ))}
    </section>
  );
}

function MemoriesSection() {
  return (
    <section className="grid gap-4 sm:grid-cols-2">
      {memories.map((memory, index) => (
        <article
          key={memory.id}
          className={`pressable overflow-hidden rounded-[8px] border border-white/12 bg-cloud text-forest ${
            index === 0 ? "sm:translate-y-6" : ""
          }`}
        >
          <div className="relative aspect-[4/3]">
            <Image
              src={memory.image}
              alt={memory.title}
              fill
              sizes="(max-width: 640px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
          <div className="p-5">
            <p className="text-sm font-black text-pop">{friendlyDate(memory.date)}</p>
            <h3 className="display-font mt-1 text-3xl font-bold">{memory.title}</h3>
            <p className="mt-2 leading-6 text-forest/70">{memory.note}</p>
          </div>
        </article>
      ))}
    </section>
  );
}

function TripsSection({ onAddPlan }: { onAddPlan: (command: string) => boolean }) {
  return (
    <section className="grid gap-4 sm:grid-cols-2">
      {tripIdeas.map((idea, index) => (
        <button
          key={idea}
          onClick={() => onAddPlan(`Block Sep ${18 + index} for ${idea}`)}
          className="pressable min-h-[190px] rounded-[8px] border border-white/12 bg-white/10 p-5 text-left"
        >
          <div className="mb-6 flex items-center justify-between">
            <span className="grid size-11 place-items-center rounded-[8px] bg-acid text-forest">
              <Compass size={22} />
            </span>
            <Plus className="text-aqua" size={22} />
          </div>
          <h3 className="display-font text-3xl font-bold leading-none">{idea}</h3>
          <p className="mt-3 text-sm leading-6 text-white/64">
            Flights, stays, photo stops, snack stops, and the reason it deserves a weekend.
          </p>
        </button>
      ))}
    </section>
  );
}

function LaunchSection({
  copyMessage,
  isDemo,
  onCopyLink,
  onInstall,
  shareUrl
}: {
  copyMessage: string;
  isDemo: boolean;
  onCopyLink: () => void;
  onInstall: () => void;
  shareUrl: string;
}) {
  const whatsAppUrl = `https://wa.me/?text=${encodeURIComponent(
    `Jugalverse is here: ${shareUrl}`
  )}`;
  const credentialRows = [
    {
      icon: ShieldCheck,
      title: "Real private login",
      status: isSupabaseConfigured ? "connected" : "needs Supabase",
      body: "Email/password auth so random credentials do not open the app."
    },
    {
      icon: Database,
      title: "Plans sync everywhere",
      status: "needs database",
      body: "Supabase tables make phone, laptop, and tablet show the same plans."
    },
    {
      icon: KeyRound,
      title: "Chat can block calendar",
      status: "needs private token",
      body: "A secret token lets trusted chat commands add plans through the API."
    },
    {
      icon: Rocket,
      title: "One permanent link",
      status: "needs hosting",
      body: "Vercel gives you the shareable HTTPS link for WhatsApp and home screen."
    }
  ];

  return (
    <section className="grid gap-4 xl:grid-cols-[1.05fr_0.95fr]">
      <div className="ink-panel rounded-[8px] p-6">
        <p className="text-sm font-black uppercase tracking-[0.22em] text-acid">Launch Kit</p>
        <h2 className="display-font mt-2 text-5xl font-bold leading-none">
          The window between preview and daily app.
        </h2>
        <p className="mt-4 max-w-xl leading-7 text-white/68">
          {isDemo
            ? "You are in preview mode: good for trying the flow, not yet the permanent private app."
            : "You are in private mode. Hosting and Supabase keep this reachable and synced."}{" "}
          The permanent phone link, real login, and cross-device saving turn on
          after hosting and Supabase.
        </p>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {credentialRows.map((row) => {
            const Icon = row.icon;
            return (
              <div key={row.title} className="rounded-[8px] border border-white/12 bg-white/8 p-4">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <span className="grid size-10 place-items-center rounded-[8px] bg-acid text-forest">
                    <Icon size={20} />
                  </span>
                  <span className="rounded-[8px] bg-white/10 px-2 py-1 text-xs font-black text-white/70">
                    {row.status}
                  </span>
                </div>
                <h3 className="text-lg font-black">{row.title}</h3>
                <p className="mt-2 text-sm leading-6 text-white/62">{row.body}</p>
              </div>
            );
          })}
        </div>
      </div>

      <div className="space-y-4">
        <div className="rounded-[8px] border border-white/12 bg-cloud p-5 text-forest">
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-[8px] bg-forest text-cloud">
              <Smartphone size={21} />
            </span>
            <div>
              <p className="text-sm font-black uppercase tracking-[0.18em] text-pop">Phone link</p>
              <h3 className="display-font text-2xl font-bold">Send this to yourself</h3>
            </div>
          </div>
          <div className="mt-5 rounded-[8px] border border-forest/10 bg-forest/5 p-3 font-bold text-forest/75">
            {shareUrl}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <button
              onClick={onCopyLink}
              className="pressable flex h-11 items-center justify-center gap-2 rounded-[8px] bg-forest px-3 text-sm font-black text-cloud"
            >
              <Copy size={17} />
              Copy
            </button>
            <a
              href={whatsAppUrl}
              target="_blank"
              rel="noreferrer"
              className="pressable flex h-11 items-center justify-center gap-2 rounded-[8px] bg-acid px-3 text-sm font-black text-forest"
            >
              <Share2 size={17} />
              WhatsApp
            </a>
          </div>
          {copyMessage ? <p className="mt-3 text-sm font-bold text-forest/70">{copyMessage}</p> : null}
        </div>

        <div className="ink-panel rounded-[8px] p-5">
          <h3 className="display-font flex items-center gap-2 text-2xl font-bold">
            <Download size={20} />
            Home screen mode
          </h3>
          <p className="mt-3 text-sm leading-6 text-white/66">
            After the hosted link exists, open it on your phone and use Add to Home
            Screen. The app already has the install metadata and icon.
          </p>
          <button
            onClick={onInstall}
            className="pressable mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-[8px] border border-white/12 bg-white/8 font-black"
          >
            <Download size={17} />
            Try install
          </button>
        </div>

        <div className="ink-panel rounded-[8px] p-5">
          <h3 className="display-font flex items-center gap-2 text-2xl font-bold">
            <MessageCircle size={20} />
            Chat command format
          </h3>
          <p className="mt-3 text-sm leading-6 text-white/66">
            Use commands like this in the app today; later the same sentence can be
            sent from chat into the protected API.
          </p>
          <div className="mt-4 rounded-[8px] border border-white/12 bg-white/8 p-3 text-sm font-bold text-acid">
            block Sep 22 for dunes sunset picnic
          </div>
        </div>
      </div>
    </section>
  );
}

function LaunchMiniPanel({ onOpen, shareUrl }: { onOpen: () => void; shareUrl: string }) {
  return (
    <button
      onClick={onOpen}
      className="pressable block w-full rounded-[8px] border border-acid/24 bg-acid p-5 text-left text-forest"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="display-font text-2xl font-bold">Launch Kit</h2>
        <ExternalLink size={20} />
      </div>
      <p className="mt-2 text-sm font-bold text-forest/70">
        Credentials, phone link, install notes, and chat-to-calendar setup.
      </p>
      <div className="mt-4 flex items-center gap-2 rounded-[8px] bg-forest/10 p-3 text-xs font-black">
        <Link2 size={15} />
        <span className="truncate">{shareUrl}</span>
      </div>
    </button>
  );
}

function SideQuest({
  planList,
  onPickPlan,
  onOpen
}: {
  planList: Plan[];
  onPickPlan: (plan: Plan) => void;
  onOpen: (section: SectionId) => void;
}) {
  return (
    <div className="ink-panel rounded-[8px] p-5">
      <h2 className="display-font flex items-center gap-2 text-2xl font-bold">
        <Map size={20} />
        Trail mix
      </h2>
      <div className="mt-4 space-y-3">
        {planList.slice(0, 4).map((plan) => (
          <button
            key={plan.id}
            onClick={() => {
              onPickPlan(plan);
              onOpen("calendar");
            }}
            className="pressable block w-full rounded-[8px] border border-white/10 bg-white/8 p-3 text-left"
          >
            <span className="text-xs font-black uppercase tracking-[0.16em] text-acid">
              {friendlyDate(plan.date)}
            </span>
            <span className="mt-1 block font-black text-white/86">{plan.title}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
