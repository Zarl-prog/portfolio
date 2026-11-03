<script lang="ts">
	import type { Attachment } from 'svelte/attachments';
	import { cubicOut } from 'svelte/easing';
	import { on } from 'svelte/events';
	import { onMount } from 'svelte';
	import { Tween } from 'svelte/motion';
	import { fade, type TransitionConfig } from 'svelte/transition';

	const GITHUB_USER = 'Zarl-Prog';
	const X_HANDLE = 'Asimdevv';
	const BLUESKY_HANDLE = 'asimdev.bsky.social';
	const LINKEDIN_ID = 'asimwork';
	const EMAIL = 'asimworks.dev@gmail.com';

	type ContributionDay = { date: string; count: number; level: 0 | 1 | 2 | 3 | 4 };
	type ContributionWeek = (ContributionDay | undefined)[];
	type GraphData = { total: number; weeks: ContributionWeek[] };
	type ContributionsResponse = {
		total: Record<string, number>;
		contributions: ContributionDay[];
	};
	type BlueskyProfile = {
		avatar?: string;
		banner?: string;
		displayName?: string;
		description?: string;
		followersCount?: number;
		followsCount?: number;
	};

	let open = $state(false);
	let contentIndex = $state(0);
	let direction = $state(0);
	let renderId = $state(0);
	let copied = $state(false);
	let isInstant = true;

	const left = new Tween(0, { duration: 300, easing: cubicOut });
	const width = new Tween(0, { duration: 300, easing: cubicOut });
	const height = new Tween(0, { duration: 300, easing: cubicOut });

	let graph = $state<GraphData>();
	let bluesky = $state<BlueskyProfile>();
	let hoveredDay = $state<ContributionDay>();

	// The BlueSky API returns the handle as the display name when none is set.
	const blueskyName = $derived(
		bluesky?.displayName && bluesky.displayName !== BLUESKY_HANDLE ? bluesky.displayName : 'Asim',
	);

	const levels = ['bg-accent/10', 'bg-accent/25', 'bg-accent/45', 'bg-accent/70', 'bg-accent'];

	const items = [
		{ label: 'GitHub', url: `https://github.com/${GITHUB_USER}`, width: 'w-[19rem]', widthPx: 304, icon: githubIcon, content: githubCard },
		{ label: 'X', url: `https://x.com/${X_HANDLE}`, width: 'w-[17rem]', widthPx: 272, icon: xIcon, content: xCard },
		{ label: 'BlueSky', url: `https://bsky.app/profile/${BLUESKY_HANDLE}`, width: 'w-[17rem]', widthPx: 272, icon: blueskyIcon, content: blueskyCard },
		{ label: 'LinkedIn', url: `https://linkedin.com/in/${LINKEDIN_ID}`, width: 'w-[17rem]', widthPx: 272, icon: linkedinIcon, content: linkedinCard },
		{ label: 'Mail', url: `mailto:${EMAIL}`, width: 'w-[17rem]', widthPx: 272, icon: mailIcon, content: mailCard },
	];

	// Centers the popup on an icon, but clamps that center so the card (using the wider
	// of the outgoing and incoming widths) stays inside the viewport while it animates.
	function clampCenter(index: number, node: HTMLAnchorElement) {
		const center = node.offsetLeft + node.offsetWidth / 2;
		const host = node.parentElement?.getBoundingClientRect();
		if (!host) return center;

		const margin = 8;
		const half = Math.max(items[index].widthPx, width.current) / 2;
		const min = margin + half - host.left;
		const max = window.innerWidth - margin - half - host.left;

		return max <= min ? min : Math.min(Math.max(center, min), max);
	}

	const hover = (index: number): Attachment<HTMLAnchorElement> => (node) =>
		on(node, 'pointerenter', (event) => {
			if (event.pointerType !== 'mouse') return;

			const prevContentIndex = contentIndex;
			isInstant = !open;
			open = true;
			left.set(clampCenter(index, node), isInstant ? { duration: 0 } : {});
			renderId += 1;
			contentIndex = index;
			direction = Math.max(Math.min(index - prevContentIndex, 1), -1);
		});

	// Keeps the popup sized to whatever the active card actually renders, including the
	// GitHub graph appearing after it is fetched.
	const measure: Attachment<HTMLElement> = (node) => {
		const apply = () => {
			width.set(node.offsetWidth, isInstant ? { duration: 0 } : {});
			height.set(node.offsetHeight, isInstant ? { duration: 0 } : {});
		};

		apply();

		const observer = new ResizeObserver(apply);
		observer.observe(node);

		return () => observer.disconnect();
	};

	onMount(() => {
		fetchContributions();
		fetchBluesky();
	});

	async function fetchContributions() {
		try {
			const res = await fetch(
				`https://github-contributions-api.jogruber.de/v4/${GITHUB_USER}?y=last`,
			);
			if (!res.ok) throw new Error(`GitHub contributions responded with ${res.status}`);
			const data = (await res.json()) as ContributionsResponse;
			graph = toGraph(data);
		} catch {
			/* ignore */
		}
	}

	async function fetchBluesky() {
		try {
			const res = await fetch(
				`https://api.bsky.app/xrpc/app.bsky.actor.getProfile?actor=${BLUESKY_HANDLE}`,
			);
			if (!res.ok) return;
			const p = (await res.json()) as BlueskyProfile;
			bluesky = {
				avatar: p.avatar,
				banner: p.banner,
				displayName: p.displayName,
				description: p.description,
				followersCount: p.followersCount,
				followsCount: p.followsCount,
			};
		} catch {
			/* ignore */
		}
	}

	function toGraph({ total, contributions }: ContributionsResponse): GraphData {
		const startDate = new Date(`${contributions[0]?.date ?? '1970-01-01'}T00:00:00Z`);
		const weeks: ContributionWeek[] = [];
		let week: ContributionWeek = Array.from({ length: startDate.getUTCDay() });

		for (const day of contributions) {
			week.push(day);
			if (week.length === 7) {
				weeks.push(week);
				week = [];
			}
		}
		if (week.length > 0) {
			weeks.push([...week, ...Array.from<undefined>({ length: 7 - week.length })]);
		}

		return { total: total.lastYear ?? 0, weeks };
	}

	function formatDay(date: string) {
		return new Intl.DateTimeFormat('en', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(
			new Date(date + 'T00:00:00Z'),
		);
	}

	async function copyEmail() {
		try {
			await navigator.clipboard.writeText(EMAIL);
			copied = true;
			setTimeout(() => (copied = false), 1500);
		} catch {
			/* ignore */
		}
	}

	type FlyWithBlurParams = {
		delay?: number;
		duration?: number;
		easing?: (t: number) => number;
		x?: number;
		opacity?: number;
	};

	// fly-style slide with a short blur, used to swap card content in the direction of travel.
	function flyWithBlur(
		node: Element,
		{ delay = 0, duration = 400, easing = cubicOut, x = 0, opacity = 0 }: FlyWithBlurParams = {},
	): TransitionConfig {
		const style = getComputedStyle(node);
		const targetOpacity = Number.parseFloat(style.opacity);
		const transform = style.transform === 'none' ? '' : style.transform;
		const od = targetOpacity * (1 - opacity);

		return {
			delay,
			duration,
			easing,
			css: (t, u) => `
				transform: ${transform} translate(${(1 - t) * x}px, 0);
				opacity: ${targetOpacity - od * u};
				filter: blur(${u * 2}px);`,
		};
	}
</script>

<div
	class="relative inline-flex"
	onmouseleave={() => (open = false)}
	role="presentation"
>
	{#each items as item, index (item.label)}
		<a
			class="text-foreground hover:text-accent z-10 p-2 transition-all hover:rotate-6"
			href={item.url}
			target="_blank"
			rel="noopener noreferrer"
			aria-label={item.label}
			{@attach hover(index)}
		>
			{@render item.icon()}
		</a>
	{/each}

	{#if open}
		<div
			transition:fade={{ duration: 150 }}
			class="bg-muted ring-border shadow-foreground/10 absolute bottom-[calc(100%+0.5rem)] z-40 translate-x-[-50%] overflow-hidden rounded-xl shadow-2xl ring-1"
			style:left={left.current + 'px'}
			style:width={width.current + 'px'}
			style:height={height.current + 'px'}
			role="presentation"
		>
			{#key renderId}
				<div
					class="absolute text-left"
					in:flyWithBlur={{ x: 200 * direction, duration: 300 }}
					out:flyWithBlur={{ x: 200 * -direction, duration: 300 }}
					{@attach measure}
				>
					<div class="{items[contentIndex].width} max-w-[calc(100vw-1rem)]">
						{@render items[contentIndex]?.content()}
					</div>
				</div>
			{/key}
		</div>
	{/if}
	<!-- Pointer bridge: keeps the card open while moving from an icon into it. -->
	<div class="absolute inset-0 -top-2"></div>
</div>

{#snippet githubIcon()}
	<svg
		width="24"
		height="24"
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		stroke-width="2"
		stroke-linecap="round"
		stroke-linejoin="round"
	>
		<path
			d="M9 19c-4.3 1.4 -4.3 -2.5 -6 -3m12 5v-3.5c0 -1 .1 -1.4 -.5 -2c2.8 -.3 5.5 -1.4 5.5 -6a4.6 4.6 0 0 0 -1.3 -3.2a4.2 4.2 0 0 0 -.1 -3.2s-1.1 -.3 -3.5 1.3a12.3 12.3 0 0 0 -6.2 0c-2.4 -1.6 -3.5 -1.3 -3.5 -1.3a4.2 4.2 0 0 0 -.1 3.2a4.6 4.6 0 0 0 -1.3 3.2c0 4.6 2.7 5.7 5.5 6c-.6 .6 -.6 1.2 -.5 2v3.5"
		/>
	</svg>
{/snippet}

{#snippet xIcon()}
	<svg
		width="24"
		height="24"
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		stroke-width="2"
		stroke-linecap="round"
		stroke-linejoin="round"
	>
		<path d="M4 4l11.733 16h4.267l-11.733 -16z" />
		<path d="M4 20l6.768 -6.768m2.46 -2.46l6.772 -6.772" />
	</svg>
{/snippet}

{#snippet blueskyIcon()}
	<svg
		width="24"
		height="24"
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		stroke-width="2"
		stroke-linecap="round"
		stroke-linejoin="round"
	>
		<path
			d="M12 11.5c-.87-1.69-3.24-4.84-5.44-6.4-2.1-1.48-2.89-1.24-3.42-1.01-.62.27-.72 1.17-.72 1.72 0 .55.3 4.52.5 5.18.65 2.19 2.97 2.93 5.1 2.69.11-.02.22-.03.33-.04-.11.01-.22.03-.33.04-3.13.47-5.91 1.61-2.26 5.67 4.01 4.15 5.5-.89 6.26-3.45.76 2.56 1.64 7.42 6.19 3.45 3.41-3.45.94-5.2-2.19-5.67-.11-.01-.22-.03-.33-.04.11.01.22.02.33.04 2.14.24 4.45-.5 5.1-2.69.2-.66.5-4.63.5-5.18 0-.55-.11-1.49-.72-1.77-.53-.24-1.33-.5-3.44.99-2.2 1.56-4.57 3.71-5.44 6.4Z"
			stroke-width="1.815"
		/>
	</svg>
{/snippet}

{#snippet linkedinIcon()}
	<svg
		width="24"
		height="24"
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		stroke-width="2"
		stroke-linecap="round"
		stroke-linejoin="round"
	>
		<path d="M8 11v5" />
		<path d="M8 8v.01" />
		<path d="M12 16v-5" />
		<path d="M16 16v-3a2 2 0 1 0 -4 0" />
		<path d="M3 7a4 4 0 0 1 4 -4h10a4 4 0 0 1 4 4v10a4 4 0 0 1 -4 4h-10a4 4 0 0 1 -4 -4z" />
	</svg>
{/snippet}

{#snippet mailIcon()}
	<svg
		width="24"
		height="24"
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		stroke-width="2"
		stroke-linecap="round"
		stroke-linejoin="round"
	>
		<path d="M3 7a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-10z" />
		<path d="M3 7l9 6l9 -6" />
	</svg>
{/snippet}

{#snippet githubCard()}
	<div class="flex flex-col gap-3 p-3">
					<div class="flex min-w-0 items-center gap-3">
				<img
					src={`https://github.com/${GITHUB_USER}.png`}
					alt=""
					class="size-10 shrink-0 rounded-full"
					loading="lazy"
				/>
				<div class="flex min-w-0 flex-col">
					<span class="truncate font-semibold">{GITHUB_USER}</span>
				<span class="text-foreground/60 text-sm">
					{#if graph}
						{graph.total.toLocaleString()} contributions this year
					{:else}
						GitHub
					{/if}
				</span>
			</div>
		</div>
		{#if graph}
			<div class="relative" onpointerleave={() => (hoveredDay = undefined)} role="presentation">
				<div
					class="grid grid-flow-col gap-[2px]"
					style:grid-template-columns={`repeat(${graph.weeks.length}, minmax(0, 1fr))`}
				>
					{#each graph.weeks as week, weekIndex (weekIndex)}
						<div class="grid gap-[2px]">
							{#each week as day, dayIndex (day?.date ?? `pad-${weekIndex}-${dayIndex}`)}
								{#if day}
									<div
										class="aspect-square w-full rounded-[2px] {levels[day.level]}"
										onpointerover={() => (hoveredDay = day)}
									></div>
								{:else}
									<div class="aspect-square w-full"></div>
								{/if}
							{/each}
						</div>
					{/each}
				</div>
				{#if hoveredDay}
					<div
						class="bg-foreground text-background pointer-events-none absolute top-0 left-1/2 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded px-2 py-1 text-xs"
					>
						{hoveredDay.count} contribution{hoveredDay.count !== 1 ? 's' : ''} · {formatDay(hoveredDay.date)}
					</div>
				{/if}
			</div>
		{:else}
			<div class="bg-background h-20 animate-pulse rounded"></div>
		{/if}
	</div>
{/snippet}

{#snippet xCard()}
	<div class="relative">
		<img src="/x-banner.webp" alt="" class="h-24 w-full object-cover" loading="lazy" />
		<div class="bg-muted absolute top-24 left-3 -translate-y-1/2 rounded-full p-0.5">
			<img src="/profile.webp" alt="" class="size-14 rounded-full object-cover" loading="lazy" />
		</div>
	</div>
	<div class="flex flex-col p-3 pt-9">
		<div class="flex min-w-0 items-start justify-between gap-3">
			<div class="flex min-w-0 flex-col">
				<span class="flex min-w-0 items-center gap-1 font-semibold">
					<span class="truncate">Asim</span>
					{@render verifiedBadge('text-[#1d9bf0]')}
				</span>
				<span class="truncate text-foreground/60 text-sm">@{X_HANDLE}</span>
			</div>
			<a
				href={`https://x.com/${X_HANDLE}`}
				target="_blank"
				rel="noopener noreferrer"
				class="bg-foreground text-background hover:bg-foreground/90 shrink-0 rounded-full px-3 py-1 text-sm transition-colors"
			>
				Follow
			</a>
		</div>
		<span class="text-foreground/60 block pt-2 text-sm">AI Engineer · building in public</span>
	</div>
{/snippet}

{#snippet blueskyCard()}
	<div class="relative">
		{#if bluesky?.banner}
			<img
				src={bluesky.banner}
				alt=""
				class="h-[6rem] w-full object-cover"
				loading="lazy"
			/>
		{:else}
			<!-- Bluesky's default sky banner, drawn with gradients instead of an asset. -->
			<div
				class="relative h-[6rem] w-full overflow-hidden bg-[linear-gradient(180deg,#79c3ef_0%,#9cd7f6_55%,#cbeafa_100%)]"
				aria-hidden="true"
			>
				<div class="absolute -top-3 left-5 h-9 w-24 rounded-full bg-white/60 blur-[7px]"></div>
				<div class="absolute top-7 right-2 h-7 w-16 rounded-full bg-white/50 blur-[7px]"></div>
				<div class="absolute -bottom-2 left-1/3 h-8 w-20 rounded-full bg-white/40 blur-[9px]"></div>
			</div>
		{/if}
		<div class="bg-muted absolute top-[6rem] left-3 -translate-y-1/2 rounded-full p-[2px]">
			<img
				src={bluesky?.avatar ?? '/AnimePFPF.jpg'}
				alt=""
				class="size-12 rounded-full object-cover"
				loading="lazy"
			/>
		</div>
	</div>
	<div class="flex flex-col gap-1 px-3 pt-7 pb-3">
		<div class="flex min-w-0 items-start justify-between gap-2">
			<div class="flex min-w-0 flex-col">
				<span class="truncate text-base leading-tight font-semibold">{blueskyName}</span>
				<span class="text-foreground/50 truncate text-xs">@{BLUESKY_HANDLE}</span>
			</div>
			<a
				href={`https://bsky.app/profile/${BLUESKY_HANDLE}`}
				target="_blank"
				rel="noopener noreferrer"
				class="mt-0.5 shrink-0 rounded-full bg-[#1083fe] px-3 py-1 text-xs font-semibold text-white transition-[filter] hover:brightness-110"
			>
				Follow
			</a>
		</div>
		{#if bluesky?.description}
			<span class="text-foreground/80 line-clamp-2 text-xs leading-snug">{bluesky.description}</span>
		{/if}
		{#if bluesky?.followersCount !== undefined}
			<span class="text-foreground/50 text-xs">
				{bluesky.followersCount.toLocaleString()} followers
				<span aria-hidden="true">·</span>
				{bluesky.followsCount?.toLocaleString() ?? 0} following
			</span>
		{/if}
	</div>
{/snippet}

{#snippet verifiedBadge(color: string)}
	<svg
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		stroke-width="2"
		stroke-linecap="round"
		stroke-linejoin="round"
		class="size-[1em] shrink-0 -translate-y-px {color}"
		aria-label="Verified"
		role="img"
	>
		<path
			d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"
		/>
		<path d="m9 12 2 2 4-4" />
	</svg>
{/snippet}

{#snippet linkedinCard()}
	<div class="relative">
		<img
			src="/linkedin-banner.webp"
			alt=""
			class="h-[6rem] w-full object-cover object-center"
			loading="lazy"
		/>
		<div
			class="bg-muted absolute top-[6rem] left-3 -translate-y-1/2 rounded-full p-[2px]"
		>
			<img
				src="/linkedin-profile.webp"
				alt=""
				class="size-12 rounded-full object-cover"
				loading="lazy"
			/>
		</div>
	</div>
	<div class="flex flex-col gap-1 px-3 pt-7 pb-3">
		<div class="flex min-w-0 items-start justify-between gap-2">
			<span class="truncate text-base leading-tight font-semibold">Asim Junaidi</span>
			<svg
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				stroke-linejoin="round"
				class="text-foreground/60 mt-1 size-3.5 shrink-0"
				aria-hidden="true"
			>
				<path d="M10 5a2 2 0 1 1 4 0a7 7 0 0 1 4 6v3a4 4 0 0 0 2 3h-16a4 4 0 0 0 2 -3v-3a7 7 0 0 1 4 -6" />
				<path d="M9 17v1a3 3 0 0 0 6 0v-1" />
			</svg>
		</div>
		<span class="text-foreground/80 text-xs leading-snug">
			Future AI Engineer | Software Development | Open Source Learner
		</span>
		<span class="text-foreground/50 text-xs">
			India <span aria-hidden="true">·</span>
			<a
				href={`https://linkedin.com/in/${LINKEDIN_ID}`}
				target="_blank"
				rel="noopener noreferrer"
				class="text-[#0A66C2] font-semibold hover:underline dark:text-[#71B7FB]"
			>
				Contact info
			</a>
		</span>
		<div class="mt-2.5 flex items-center gap-2">
			<a
				href={`https://linkedin.com/in/${LINKEDIN_ID}`}
				target="_blank"
				rel="noopener noreferrer"
				class="flex items-center gap-1 rounded-full bg-[#0A66C2] px-2.5 py-1 text-xs font-semibold text-white transition-[filter] hover:brightness-110"
			>
				<svg
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
					stroke-linejoin="round"
					class="size-3.5"
					aria-hidden="true"
				>
					<path d="M10 14l11 -11" />
					<path d="M21 3l-6.5 18a.55 .55 0 0 1 -1 0l-3.5 -7l-7 -3.5a.55 .55 0 0 1 0 -1l18 -6.5" />
				</svg>
				Message
			</a>
			<a
				href={`https://linkedin.com/in/${LINKEDIN_ID}`}
				target="_blank"
				rel="noopener noreferrer"
				class="flex items-center gap-1 rounded-full border border-[#0A66C2] px-2.5 py-1 text-xs font-semibold text-[#0A66C2] transition-colors hover:bg-[#0A66C2]/10 dark:border-[#71B7FB] dark:text-[#71B7FB] dark:hover:bg-[#71B7FB]/10"
			>
				<svg
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
					stroke-linejoin="round"
					class="size-3.5"
					aria-hidden="true"
				>
					<path d="M12 5v14" />
					<path d="M5 12h14" />
				</svg>
				Follow
			</a>
			<span class="border-border text-foreground/80 rounded-full border px-2.5 py-1 text-xs font-semibold">
				More
			</span>
		</div>
	</div>
{/snippet}

{#snippet mailCard()}
	<div class="flex flex-col gap-3 p-3">
		<span class="font-semibold">Get in touch</span>
		<div class="bg-background flex items-center justify-between gap-2 rounded-lg px-3 py-2">
			<span class="truncate text-sm">{EMAIL}</span>
			<button
				type="button"
				onclick={copyEmail}
				class="bg-foreground text-background hover:bg-foreground/90 shrink-0 rounded-md px-2 py-1 text-xs transition-colors"
			>
				{copied ? 'Copied!' : 'Copy'}
			</button>
		</div>
		<a
			href={`mailto:${EMAIL}`}
			class="text-foreground/60 text-center text-sm hover:text-accent"
		>
			or compose an email
		</a>
	</div>
{/snippet}
