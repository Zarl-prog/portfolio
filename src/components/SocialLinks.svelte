<script lang="ts">
	import type { Attachment } from 'svelte/attachments';
	import { cubicOut } from 'svelte/easing';
	import { on } from 'svelte/events';
	import { Tween } from 'svelte/motion';
	import { onMount } from 'svelte';
	import { fade, fly } from 'svelte/transition';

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

	let open = $state(false);
	let contentIndex = $state(0);
	let direction = $state(0);
	let renderId = $state(0);
	let isInstant = false;
	let copied = $state(false);

	let graph = $state<GraphData>();
	let bluesky = $state<{ avatar?: string; displayName?: string; description?: string }>();
	let hoveredDay = $state<ContributionDay>();

	const levels = ['bg-accent/10', 'bg-accent/25', 'bg-accent/45', 'bg-accent/70', 'bg-accent'];

	const left = new Tween(0, { duration: 250, easing: cubicOut });
	const width = new Tween(0, { duration: 250, easing: cubicOut });
	const height = new Tween(0, { duration: 250, easing: cubicOut });

	const items = [
		{ label: 'GitHub', url: `https://github.com/${GITHUB_USER}`, icon: githubIcon, content: githubCard },
		{ label: 'X', url: `https://x.com/${X_HANDLE}`, icon: xIcon, content: xCard },
		{ label: 'BlueSky', url: `https://bsky.app/profile/${BLUESKY_HANDLE}`, icon: blueskyIcon, content: blueskyCard },
		{ label: 'LinkedIn', url: `https://linkedin.com/in/${LINKEDIN_ID}`, icon: linkedinIcon, content: linkedinCard },
		{ label: 'Mail', url: `mailto:${EMAIL}`, icon: mailIcon, content: mailCard },
	];

	const hover = (index: number): Attachment<HTMLAnchorElement> => (node) => {
		return on(node, 'pointerenter', (event) => {
			if (event.pointerType !== 'mouse') return;

			isInstant = !open;
			open = true;
			left.set(node.offsetLeft + node.offsetWidth / 2, isInstant ? { duration: 0 } : {});
			renderId += 1;

			const prevContentIndex = contentIndex;
			contentIndex = index;
			direction = Math.max(Math.min(contentIndex - prevContentIndex, 1), -1);
		});
	};

	const measure: Attachment<HTMLElement> = (node) => {
		width.set(node.offsetWidth, isInstant ? { duration: 0 } : {});
		height.set(node.offsetHeight, isInstant ? { duration: 0 } : {});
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
			const p = (await res.json()) as { avatar?: string; displayName?: string; description?: string };
			bluesky = { avatar: p.avatar, displayName: p.displayName, description: p.description };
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
</script>

<div
	class="relative inline-flex"
	onmouseleave={() => (open = false)}
	role="presentation"
>
	{#each items as item, index}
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
			transition:fade={{ duration: 120 }}
			class="bg-muted ring-border shadow-foreground/10 absolute bottom-[calc(100%+0.75rem)] z-40 flex translate-x-[-50%] items-end overflow-hidden rounded-xl shadow-2xl ring-1"
			style:left={left.current + 'px'}
			style:width={width.current + 'px'}
			style:height={height.current + 'px'}
		>
			{#key renderId}
				<div
					class="absolute"
					in:fly={{ x: 200 * direction, duration: 220 }}
					out:fly={{ x: 200 * -direction, duration: 220 }}
					{@attach measure}
				>
					{@render items[contentIndex]?.content()}
				</div>
			{/key}
		</div>
	{/if}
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
		<div class="flex items-center gap-3">
			<img
				src={`https://github.com/${GITHUB_USER}.png`}
				alt=""
				class="size-10 rounded-full"
				loading="lazy"
			/>
			<div class="flex flex-col">
				<span class="font-semibold">{GITHUB_USER}</span>
				<span class="text-muted text-sm">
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
					{#each graph.weeks as week (week)}
						<div class="grid gap-[2px]">
							{#each week as day (day?.date)}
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
	<div class="h-16 w-full bg-linear-to-br from-slate-700 via-slate-600 to-slate-800"></div>
	<div class="-mt-6 p-3">
		<div class="flex items-center justify-between">
			<div class="flex items-center gap-3">
				<img
					src={`https://unavatar.io/x/${X_HANDLE}`}
					alt=""
					class="bg-muted ring-border size-12 rounded-full ring-2"
					loading="lazy"
				/>
				<div class="flex flex-col">
					<span class="font-semibold">Asimdevv</span>
					<span class="text-muted text-sm">@{X_HANDLE}</span>
				</div>
			</div>
			<a
				href={`https://x.com/${X_HANDLE}`}
				target="_blank"
				rel="noopener noreferrer"
				class="bg-foreground text-background hover:bg-foreground/90 rounded-full px-3 py-1 text-sm transition-colors"
			>
				Follow
			</a>
		</div>
		<span class="text-muted block pt-2 text-sm">AI Engineer · building in public</span>
	</div>
{/snippet}

{#snippet blueskyCard()}
	<div class="flex flex-col gap-3 p-3">
		<div class="flex items-center justify-between">
			<div class="flex items-center gap-3">
				<img
					src={bluesky?.avatar ?? `https://unavatar.io/bluesky/${BLUESKY_HANDLE}`}
					alt=""
					class="size-10 rounded-full"
					loading="lazy"
				/>
				<div class="flex flex-col">
					<span class="font-semibold">{bluesky?.displayName ?? 'Asim'}</span>
					<span class="text-muted text-sm">@{BLUESKY_HANDLE}</span>
				</div>
			</div>
			<a
				href={`https://bsky.app/profile/${BLUESKY_HANDLE}`}
				target="_blank"
				rel="noopener noreferrer"
				class="bg-foreground text-background hover:bg-foreground/90 rounded-full px-3 py-1 text-sm transition-colors"
			>
				Follow
			</a>
		</div>
		{#if bluesky?.description}
			<span class="text-muted text-sm">{bluesky.description}</span>
		{/if}
	</div>
{/snippet}

{#snippet linkedinCard()}
	<div class="h-16 w-full bg-linear-to-br from-[#0A66C2] to-[#0a66c280]"></div>
	<div class="flex flex-col gap-1 p-3">
		<div class="flex items-center gap-3">
			<img
				src={`https://unavatar.io/linkedin/${LINKEDIN_ID}`}
				alt=""
				class="bg-muted ring-border size-12 rounded-full ring-2"
				loading="lazy"
			/>
			<div class="flex flex-col">
				<span class="font-semibold">Asim</span>
				<span class="text-muted text-sm">AI Engineer · Developer</span>
			</div>
		</div>
		<div class="flex justify-end pt-2">
			<a
				href={`https://linkedin.com/in/${LINKEDIN_ID}`}
				target="_blank"
				rel="noopener noreferrer"
				class="bg-[#0A66C2] hover:brightness-110 rounded-full px-3 py-1 text-sm text-white transition-[filter] dark:bg-[#71B7FB] dark:text-black"
			>
				Connect
			</a>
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
			class="text-muted text-center text-sm hover:text-accent"
		>
			or compose an email
		</a>
	</div>
{/snippet}
