import { useCallback, useEffect, useRef, useState } from "react";

const GITHUB_USER = "Zarl-Prog";
const X_HANDLE = "Asimdevv";
const BLUESKY_HANDLE = "asimdev.bsky.social";
const LINKEDIN_ID = "asimwork";
const EMAIL = "asimworks.dev@gmail.com";

type ContributionDay = { date: string; count: number; level: 0 | 1 | 2 | 3 | 4 };
type Contributions = { total: number; weeks: (ContributionDay | undefined)[][] };

async function fetchContributions(username: string): Promise<Contributions> {
  const res = await fetch(`https://github-contributions-api.jogruber.de/v4/${username}?y=last`);
  if (!res.ok) throw new Error(`GitHub contributions responded with ${res.status}`);
  const data = (await res.json()) as {
    total: Record<string, number>;
    contributions: ContributionDay[];
  };

  const days = data.contributions;
  const startDate = new Date(`${days[0]?.date ?? "1970-01-01"}T00:00:00Z`);
  const weeks: (ContributionDay | undefined)[][] = [];
  let week: (ContributionDay | undefined)[] = Array.from({ length: startDate.getUTCDay() });

  for (const day of days) {
    week.push(day);
    if (week.length === 7) {
      weeks.push(week);
      week = [];
    }
  }
  if (week.length > 0) {
    weeks.push([...week, ...Array.from<undefined>({ length: 7 - week.length })]);
  }

  return { total: data.total.lastYear ?? 0, weeks };
}

function GitHubIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M0 0h24v24H0z" fill="none" />
      <path d="M9 19c-4.3 1.4 -4.3 -2.5 -6 -3m12 5v-3.5c0 -1 .1 -1.4 -.5 -2c2.8 -.3 5.5 -1.4 5.5 -6a4.6 4.6 0 0 0 -1.3 -3.2a4.2 4.2 0 0 0 -.1 -3.2s-1.1 -.3 -3.5 1.3a12.3 12.3 0 0 0 -6.2 0c-2.4 -1.6 -3.5 -1.3 -3.5 -1.3a4.2 4.2 0 0 0 -.1 3.2a4.6 4.6 0 0 0 -1.3 3.2c0 4.6 2.7 5.7 5.5 6c-.6 .6 -.6 1.2 -.5 2v3.5" />
    </svg>
  );
}

function XIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M0 0h24v24H0z" fill="none" />
      <path d="M4 4l11.733 16h4.267l-11.733 -16z" />
      <path d="M4 20l6.768 -6.768m2.46 -2.46l6.772 -6.772" />
    </svg>
  );
}

function BlueSkyIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        d="M12 11.5c-.87-1.69-3.24-4.84-5.44-6.4-2.1-1.48-2.89-1.24-3.42-1.01-.62.27-.72 1.17-.72 1.72 0 .55.3 4.52.5 5.18.65 2.19 2.97 2.93 5.1 2.69.11-.02.22-.03.33-.04-.11.01-.22.03-.33.04-3.13.47-5.91 1.61-2.26 5.67 4.01 4.15 5.5-.89 6.26-3.45.76 2.56 1.64 7.42 6.19 3.45 3.41-3.45.94-5.2-2.19-5.67-.11-.01-.22-.03-.33-.04.11.01.22.02.33.04 2.14.24 4.45-.5 5.1-2.69.2-.66.5-4.63.5-5.18 0-.55-.11-1.49-.72-1.77-.53-.24-1.33-.5-3.44.99-2.2 1.56-4.57 3.71-5.44 6.4Z"
        strokeWidth="1.815"
      />
    </svg>
  );
}

function LinkedInIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M0 0h24v24H0z" fill="none" />
      <path d="M8 11v5" />
      <path d="M8 8v.01" />
      <path d="M12 16v-5" />
      <path d="M16 16v-3a2 2 0 1 0 -4 0" />
      <path d="M3 7a4 4 0 0 1 4 -4h10a4 4 0 0 1 4 4v10a4 4 0 0 1 -4 4h-10a4 4 0 0 1 -4 -4z" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M0 0h24v24H0z" fill="none" />
      <path d="M3 7a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-10z" />
      <path d="M3 7l9 6l9 -6" />
    </svg>
  );
}

function ContributionGraph({ weeks }: { weeks: Contributions["weeks"] }) {
  const levels = ["bg-accent/10", "bg-accent/25", "bg-accent/45", "bg-accent/70", "bg-accent"];
  const [hovered, setHovered] = useState<{ count: number; date: string; title: string }>();

  const format = (date: string) =>
    new Intl.DateTimeFormat("en", { day: "numeric", month: "long", timeZone: "UTC" }).format(
      new Date(date + "T00:00:00Z"),
    );

  return (
    <div className="relative" onPointerLeave={() => setHovered(undefined)} role="presentation">
      <div
        className="grid grid-flow-col gap-[2px]"
        style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}
      >
        {weeks.map((week, weekIndex) => (
          <div key={weekIndex} className="grid gap-[2px]">
            {week.map((day, dayIndex) =>
              day ? (
                <div
                  key={dayIndex}
                  className={`aspect-square w-full rounded-[2px] ${levels[day.level]}`}
                  data-date={day.date}
                  data-count={day.count}
                  onPointerOver={() => {
                    setHovered({
                      count: day.count,
                      date: day.date,
                      title: `${day.count} contribution${day.count !== 1 ? "s" : ""} · ${format(day.date)}`,
                    });
                  }}
                />
              ) : (
                <div key={dayIndex} className="aspect-square w-full" />
              ),
            )}
          </div>
        ))}
      </div>
      {hovered && (
        <div className="bg-foreground text-background pointer-events-none absolute top-0 left-1/2 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded px-2 py-1 text-xs">
          {hovered.title}
        </div>
      )}
    </div>
  );
}

const ICONS = {
  github: GitHubIcon,
  twitter: XIcon,
  bluesky: BlueSkyIcon,
  linkedin: LinkedInIcon,
  mail: MailIcon,
} as const;

type Social = {
  name: string;
  href: string;
  handle: string;
  icon: keyof typeof ICONS;
  accent?: string;
};

const ITEMS: Social[] = [
  { name: "GitHub", href: "https://github.com/Zarl-Prog", handle: "Zarl-Prog", icon: "github" },
  { name: "X", href: "https://x.com/Asimdevv", handle: "@Asimdevv", icon: "twitter" },
  {
    name: "BlueSky",
    href: "https://bsky.app/profile/asimdev.bsky.social",
    handle: "@asimdev.bsky.social",
    icon: "bluesky",
  },
  {
    name: "LinkedIn",
    href: "https://linkedin.com/in/asimwork",
    handle: "asimwork",
    icon: "linkedin",
  },
  { name: "Mail", href: `mailto:${EMAIL}`, handle: EMAIL, icon: "mail" },
];

type Profile = {
  avatar?: string;
  displayName?: string;
  description?: string;
};

function useProfileLoader() {
  const [github, setGithub] = useState<Contributions>();
  const [bluesky, setBluesky] = useState<Profile>();

  useEffect(() => {
    let active = true;
    fetchContributions(GITHUB_USER)
      .then((c) => active && setGithub(c))
      .catch(() => undefined);
    fetch(`https://api.bsky.app/xrpc/app.bsky.actor.getProfile?actor=${BLUESKY_HANDLE}`)
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (p) =>
          active &&
          p &&
          setBluesky({ avatar: p.avatar, displayName: p.displayName, description: p.description }),
      )
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  return { github, bluesky };
}

export default function SocialLinks() {
  const [open, setOpen] = useState(false);
  const [contentIndex, setContentIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { github, bluesky } = useProfileLoader();

  const isHoveringContainer = useRef(false);
  const isHoveringPopup = useRef(false);

  const close = useCallback(() => {
    if (!isHoveringContainer.current && !isHoveringPopup.current) setOpen(false);
  }, []);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(close, 400);
    return () => clearTimeout(t);
  }, [open, close, contentIndex]);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* ignore */
    }
  };

  const activeItem = ITEMS[contentIndex];
  const popupWidth = activeItem?.icon === "github" ? "w-[18rem]" : "w-[16rem]";

  return (
    <div
      className="relative inline-flex"
      ref={containerRef}
      role="presentation"
      onPointerLeave={() => {
        isHoveringContainer.current = false;
        close();
      }}
      onPointerEnter={() => (isHoveringContainer.current = true)}
    >
      <div className="flex items-center gap-1">
        {ITEMS.map((item, index) => {
          const Icon = ICONS[item.icon];
          return (
            <a
              key={item.name}
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={item.name}
              title={item.name}
              className="text-foreground hover:text-accent p-2 transition-all hover:rotate-6"
              onPointerEnter={() => {
                isHoveringContainer.current = true;
                setContentIndex(index);
                setOpen(true);
              }}
            >
              <Icon />
            </a>
          );
        })}
      </div>

      {open && activeItem && (
        <div
          className="absolute bottom-[calc(100%+0.75rem)] left-1/2 z-40 -translate-x-1/2"
          onPointerEnter={() => (isHoveringPopup.current = true)}
          onPointerLeave={() => {
            isHoveringPopup.current = false;
            close();
          }}
        >
          <div
            className={`bg-muted ring-border shadow-foreground/10 flex flex-col overflow-hidden rounded-xl shadow-2xl ring-1 backdrop-blur-sm ${popupWidth}`}
          >
            {activeItem.icon === "github" && (
              <div className="flex flex-col gap-3 p-4">
                <div className="flex items-center gap-3">
                  <img
                    src={`https://github.com/${GITHUB_USER}.png`}
                    alt=""
                    className="size-10 rounded-full"
                    loading="lazy"
                  />
                  <div className="flex flex-col">
                    <span className="font-semibold">Zarl-Prog</span>
                    <span className="text-muted text-sm">
                      {github
                        ? `${github.total.toLocaleString()} contributions this year`
                        : "GitHub"}
                    </span>
                  </div>
                </div>
                {github ? (
                  <ContributionGraph weeks={github.weeks} />
                ) : (
                  <div className="bg-background h-20 animate-pulse rounded" />
                )}
              </div>
            )}

            {activeItem.icon === "twitter" && (
              <>
                <div className="h-16 w-full bg-gradient-to-br from-slate-700 via-slate-600 to-slate-800" />
                <div className="-mt-6 px-4 pb-4">
                  <img
                    src={`https://unavatar.io/x/${X_HANDLE}`}
                    alt=""
                    className="bg-muted ring-border size-12 rounded-full ring-2"
                    loading="lazy"
                  />
                  <div className="mt-2 flex items-center justify-between">
                    <div className="flex flex-col">
                      <span className="font-semibold">Asimdevv</span>
                      <span className="text-muted text-sm">@{X_HANDLE}</span>
                    </div>
                    <a
                      href={`https://x.com/${X_HANDLE}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-foreground text-background hover:bg-foreground/90 rounded-full px-3 py-1 text-sm transition-colors"
                    >
                      Follow
                    </a>
                  </div>
                  <span className="text-muted block pt-2 text-sm">
                    AI Engineer · building in public
                  </span>
                </div>
              </>
            )}

            {activeItem.icon === "bluesky" && (
              <div className="flex flex-col gap-3 p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <img
                      src={bluesky?.avatar ?? `https://unavatar.io/bluesky/${BLUESKY_HANDLE}`}
                      alt=""
                      className="size-10 rounded-full"
                      loading="lazy"
                    />
                    <div className="flex flex-col">
                      <span className="font-semibold">{bluesky?.displayName ?? "Asim"}</span>
                      <span className="text-muted text-sm">@{BLUESKY_HANDLE}</span>
                    </div>
                  </div>
                  <a
                    href={activeItem.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-foreground text-background hover:bg-foreground/90 rounded-full px-3 py-1 text-sm transition-colors"
                  >
                    Follow
                  </a>
                </div>
                {bluesky?.description && (
                  <span className="text-muted text-sm">{bluesky.description}</span>
                )}
              </div>
            )}

            {activeItem.icon === "linkedin" && (
              <>
                <div className="h-16 w-full bg-gradient-to-br from-[#0A66C2] to-[#0a66c280]" />
                <div className="flex flex-col gap-1 p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <img
                        src={`https://unavatar.io/linkedin/${LINKEDIN_ID}`}
                        alt=""
                        className="bg-muted ring-border size-12 rounded-full ring-2"
                        loading="lazy"
                      />
                      <div className="flex flex-col">
                        <span className="font-semibold">Asim</span>
                        <span className="text-muted text-sm">AI Engineer · Developer</span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-2 flex justify-end">
                    <a
                      href={activeItem.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-[#0A66C2] hover:brightness-110 rounded-full px-3 py-1 text-sm text-white transition-[filter] dark:bg-[#71B7FB] dark:text-black"
                    >
                      Connect
                    </a>
                  </div>
                </div>
              </>
            )}

            {activeItem.icon === "mail" && (
              <div className="flex flex-col gap-3 p-4">
                <span className="font-semibold">Get in touch</span>
                <div className="bg-background flex items-center justify-between gap-2 rounded-lg px-3 py-2">
                  <span className="truncate text-sm">{EMAIL}</span>
                  <button
                    type="button"
                    onClick={copyEmail}
                    className="bg-foreground text-background hover:bg-foreground/90 shrink-0 rounded-md px-2 py-1 text-xs transition-colors"
                  >
                    {copied ? "Copied!" : "Copy"}
                  </button>
                </div>
                <a
                  href={`mailto:${EMAIL}`}
                  className="text-muted text-center text-sm hover:text-accent"
                >
                  or compose an email
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
