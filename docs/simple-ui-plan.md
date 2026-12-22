# Simple UI plan

A second, much simpler UI for the portfolio, next to the current one ("classic").
References studied: marclou.com (fixed profile column, proof first, cards) and
shabirkhan.rabtx.dev (fact-filled intro, one featured project, plain sentences, serif/hand titles).

## How it works

- Two UIs: `simple` (new) and `classic` (the current site, unchanged).
- Which one a visitor sees: their own choice (cookie `ui`), else the default set in /admin
  (table `SiteSetting`, key `default_ui`), else `simple`.
- The new UI has a "See old UI" button, the old one a "See new UI" button. Both are a plain
  `<form method="post" action="/api/ui">`, so they work without JavaScript and do a full reload.
- `<html data-ui="simple|classic">` tells CSS and client code which UI is on.

## Rules

- Never import from `src/app/_components` in simple components, and never change how classic looks.
- No new packages. No GSAP, framer-motion or Lenis in simple components. Server components unless
  a hook is really needed.
- Every fact comes from `src/lib/data.ts`, `src/content/hero.ts` or this file. Invent nothing.
- Colours only through the existing tokens (`background`, `foreground`, `muted-foreground`,
  `primary`, `primary-foreground`), so dark and light themes both work.
- Green (`primary`) is rare: the portrait circle, the "after" bars, live dots, the activity graph
  and hover. Everything else is neutral.
- No cursor-* utilities (the site has its own cursor). No em dashes in copy.
- `.grid` gets a global 25px gap from 768px up (globals.css): every grid here sets its own `gap-*`
  AND `md:gap-*`.
- Links that leave the site: `target="_blank" rel="noopener noreferrer"`.
- Keyboard: every link and button has
  `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary`. Tap targets are at
  least 44px high on phones (`min-h-11`).

## Shared look

- Body: Roboto Flex (already the default). Section titles: `font-name italic text-3xl` (Instrument
  Serif), weight normal. Never use `font-anton` here.
- Card: `rounded-2xl border border-foreground/10 bg-foreground/[0.03]`, padding `p-5`.
  Hover on linked cards: `transition-colors hover:border-foreground/25 hover:bg-foreground/[0.05]`.
- Small text: `text-sm text-muted-foreground`. Dates and numbers: `tabular-nums`.
- Pill: `inline-flex items-center rounded-full bg-foreground/[0.07] px-2.5 py-1 text-xs font-medium`.
- Section: `<section id aria-labelledby>`, title row `mb-5 flex items-baseline justify-between`,
  optional count or link on the right in small muted text.

## Page (SimpleHome)

Wrapper: `mx-auto w-full max-w-[1080px] px-5 sm:px-8 lg:grid lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-16`.

- Left, `SimpleProfile`: on lg `sticky top-0 h-svh overflow-y-auto no-scrollbar py-14 flex flex-col`.
  On phones a normal block with `pt-10 pb-12`.
- Right: `flex flex-col gap-16 pb-20 lg:py-14`, in this order: SimpleResults, SimpleProjects,
  SimpleExperience, SimpleOpenSource, SimpleActivity, SimpleStack, SimpleContact.

### SimpleProfile

1. Row: portrait and, on the right, the theme toggle (`<ThemeToggle size={44} />`).
   Portrait: `relative size-24 overflow-hidden rounded-full bg-primary` with
   `<Image src="/hero/hero_portrate.png" alt="Portrait of Husnain Maroof" fill sizes="96px" priority className="object-cover object-top scale-110" />`.
2. `<h1>` "Husnain Maroof", `mt-5 text-[28px] font-semibold tracking-tight leading-tight`.
   Under it "Full-stack developer in Islamabad, Pakistan" in `text-muted-foreground`.
3. Status line: `size-2 rounded-full bg-primary` dot plus "Available for remote projects", text-sm.
4. The `SIMPLE_INTRO` paragraphs: `mt-6 space-y-4 text-[15px] leading-relaxed text-muted-foreground`,
   bold parts in `<strong className="font-semibold text-foreground">`.
5. Actions, `mt-7 flex flex-wrap gap-2`: "Email me" (`bg-foreground text-background`, mailto with
   GENERAL_INFO.email) and "Resume" (`border border-foreground/15`, `/resume`). Both
   `inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-medium`.
6. Text links GitHub, LinkedIn, Upwork: `mt-5 flex flex-wrap gap-x-5 text-sm text-muted-foreground`,
   each `inline-flex min-h-11 items-center lg:min-h-8 hover:text-foreground`.
7. Bottom on lg (`mt-8 lg:mt-auto lg:pt-8`): `<UiSwitch to="classic" />`.

### SimpleResults (the signature card)

Marc Lou opens with a revenue chart. This opens with what got faster: before and after bars from real
work. Card with an `<h2>` "What got faster" (`text-xl font-semibold tracking-tight`) and on the right a
small legend: a `bg-foreground/25` square "Before", a `bg-primary` square "After".
One row per `SIMPLE_RESULTS` item (`space-y-7 mt-7`): label (font-medium) and, muted, the context;
then two bars stacked `gap-1.5`. Each bar is a flex row: a track `flex-1` holding a bar
`h-3 rounded-full` with `style={{ width: before% }}` (before is always 100%, after is
`Math.max(3, after / before * 100)`), and at the right `w-20 shrink-0 text-right text-sm tabular-nums`
with the value text; the after value is `font-semibold text-foreground`, the before one muted.
Bars are `aria-hidden`; the values are real text. Bars grow in once with the CSS class
`simple-bar` (see Shell).

### SimpleProjects

Title "Projects", right: the count. First project (Crispies) is a wide featured card, the rest a
`grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-4`.
Every card is an `<article>` with a relative wrapper: image on top (`next/image`, project.thumbnail,
`aspect-[16/10] object-cover object-top`, inside `overflow-hidden rounded-t-2xl border-b border-foreground/10`),
then `p-5`: title row (h3 `font-semibold`, year right in muted tabular-nums), the line from
`SIMPLE_PROJECTS[slug].line` (`mt-1.5 text-sm leading-relaxed text-muted-foreground`), then a row with
the fact pill (when there is one) and the "Live site" link (when liveUrl).
The whole card links to `/projects/<slug>`: the h3 holds a `next/link` `<Link>` with
`after:absolute after:inset-0 after:rounded-2xl`; the "Live site" link is `relative z-10`.
Featured: same card with the image `aspect-[16/9]`, title `text-2xl`, line `text-base`, plus the first
six techStack names as pills.

### SimpleExperience

Title "Experience". An `<ol>` over MY_EXPERIENCE: a vertical line on the left
(`relative border-l border-foreground/10 pl-6`), a `size-2.5` dot per job (green for the job whose
duration ends in "Present", else `bg-foreground/30`). Row: company `font-semibold` and the duration
right in muted text-sm; title muted; then `SIMPLE_EXPERIENCE[company]` as one paragraph
(text-[15px] leading-relaxed). Then `<details>` "More details" listing `highlights` as bullets.

### SimpleOpenSource

Title "Open source", right: "N merged" counted from OPEN_SOURCE group `merged`. A list
(`divide-y divide-foreground/10`), one row per item: project name linking to href (font-medium), the
status pill (group merged: `bg-primary/15 text-primary`; others the neutral pill), and the summary
(text-sm muted, `mt-1`). Show the first 6, the rest inside `<details>` "Show all".

### SimpleActivity (async server component)

`const data = await getContributions()`; returns null when null. Card: h2 "GitHub activity"
(`text-xl font-semibold tracking-tight`), on the right "{total} contributions in the last year",
then the calendar: `overflow-x-auto no-scrollbar`, inner `grid grid-flow-col grid-rows-7 gap-[3px] md:gap-[3px] w-max`,
each day `size-[10px] rounded-[2px]` coloured by level: 0 `bg-foreground/[0.07]`, 1 `bg-primary/30`,
2 `bg-primary/50`, 3 `bg-primary/75`, 4 `bg-primary`. The calendar is `role="img"` with an aria-label
giving the total. Pad the first column with empty cells so each row is one weekday (Sunday first).

### SimpleStack

Title "Stack". For each MY_STACK group a row: the group name (muted, capitalised, `w-24`) and its tools as
`flex flex-wrap gap-2` pills with the 16px logo (`next/image`, alt="") and the name.

### SimpleContact

`<footer id="contact">` with `border-t border-foreground/10 pt-10`: title "Let's talk" (font-name italic
text-4xl), "Have a project in mind? Email me and I will reply." muted, the email as a large link
(`text-xl sm:text-2xl font-medium break-all underline-offset-4 hover:underline`), then a small muted row:
"© {year} Husnain Maroof", Privacy link, and `<LocalTime />` (client, "Islamabad 14:05", Asia/Karachi,
empty until mounted, updates every 30s). On phones also `<UiSwitch to="classic" />` (`lg:hidden`).

## Project page (SimpleProject)

`mx-auto w-full max-w-[760px] px-5 sm:px-8 py-10`. Top row: "← Husnain Maroof" link to `/`, and
`<ThemeToggle size={44} />` right. Then h1 `mt-10 text-4xl font-semibold tracking-tight` with the year right,
the line from SIMPLE_PROJECTS, buttons "Live site" (filled) and "Source" (outline) when present, the first
image large (priority), then "About" and "My role" (font-name italic text-3xl) with `parse(project.description)`
and `parse(project.role)` from html-react-parser inside `markdown-text text-[15px] leading-relaxed`,
"Built with" pills, the other images stacked (`space-y-4`, rounded-2xl, bordered, width 1200 height 750,
`h-auto w-full`), and at the end a link to the next project in PROJECTS (wrapping round).

## Shell

- `src/app/layout.tsx` becomes async and reads `getUiMode()`. `<html data-ui={ui}>`; for simple it also
  sets `data-preloaded="true"` and `data-preloader-stage="done"` (there is no preloader, and other code waits for it).
- Classic body: exactly what is there today, plus `<ClassicUiSwitch />`.
- Simple body, inside ThemeProvider: `<SimpleHomeLink />`, `<main>{children}</main>`,
  `<VisitTracker liveHosts={LIVE_HOSTS} />`. No SmoothScroll, SiteNav, Footer, Preloader,
  ParticleBackground, Onee, SocialsLink, StickyEmail or PerfMode.
- `src/app/template.tsx`: in simple mode there is no page wipe (skip the timeline when
  `document.documentElement.dataset.ui === 'simple'`; CSS hides `.page-transition` from the first paint).
- globals.css, at the end:

```css
/* Simple UI: no page-change wipe, bars that grow in once. */
html[data-ui='simple'] .page-transition { display: none; }
.simple-bar { transform-origin: left; }
@media (prefers-reduced-motion: no-preference) {
    .simple-bar { animation: simple-bar 0.9s cubic-bezier(0.22, 1, 0.36, 1) both; }
}
@keyframes simple-bar { from { transform: scaleX(0); } }
```

- `SimpleHomeLink` (client): on every page except `/`, `/projects/*` and `/admin`, a fixed top-left
  "← Home" link (`fixed left-4 top-4 z-50 print:hidden`, card look with solid `bg-background`).
- `ClassicUiSwitch` (client): on `/` only, `fixed left-6 top-4 z-[51] hidden md:block`; phones and
  tablets get the switch in the classic Footer's bottom row.

## Admin

New tab "Site" with "Default UI": two option cards (New UI, Old UI) with one line each, the current one
marked "Live now", and a Save button. It says that visitors who picked a UI themselves keep their choice.

## Changes after the first review (these win over the text above)

- Width: `--side` in `globals.css`. 180px of space on each side, less below 1360px; then the content stops at `--page` and stays centred: 77.5rem, up to 92rem on tall screens so a project card fills the height. Above 1920px wide the root font size grows with the screen, so use rem, not px, for text.
- Removed: the "Available" line, the second and third intro paragraphs, and the SimpleResults card.
- Home page: from the owner's drawing (`SimpleHome.tsx`). Info (no card) and the map stay fixed on the left. On the right: the
  projects slider, the GitHub year beside a video, then every project one after another (`SimpleProjects.tsx`: one line about it, three facts from `ProjectFacts.tsx`, a
  picture gallery), experience, open source, stack and contact.
- Projects slider (`ProjectSlider.tsx`): moves every 5 seconds, holds under the pointer, stops for good once someone uses it. One dot per project (`SliderDots.tsx`).
  Device pictures are cutouts without their white background (`public/projects/cutouts`), set as `picture` in `simple.ts`.
- Project cards stack like in the classic UI (`CardStack.tsx`): a card pins, the next one slides over it while it shrinks and fades.
  Reduced motion or a card taller than the screen turns this off. 
  Their pictures (`ShotGallery.tsx`, also in the case study) are picked from small ones below; the picked one grows out of its small picture as a circle.
- Screens (`public/projects/shots`, listed as `shots` in `simple.ts`) are all 1600x1000, made from `public/projects/images`.
- Case study (`SimpleProject.tsx`): facts fixed on the left, the story on the right. `lib/case-study.ts` splits the text in `data.ts`.
- Map (`MapBox.tsx`): our own drawing of Islamabad's sector grid, so no map service sees the visitors. It opens Google Maps
  on a click, and `MapClock.tsx` compares the time there with the visitor's.
- Video (`VideoBox.tsx`): set `SIMPLE_VIDEO` in `simple.ts`. Until then it shows a reel of project screens.
- The classic UI's falling dots (`ParticleBackground`) run behind the page as snow, except in the admin: bigger and brighter here, and kept (half of them) in lite mode.
- Wheel scrolling glides with Lenis like in the classic UI (`SmoothWheel.tsx`), except in the admin, on weak devices and with reduced motion.
- Let's talk (`SimpleContact.tsx`, `ContactLetter.tsx`): the visitor picks what they need (`CONTACT_NEEDS` in `simple.ts`) and the email starts itself. Nothing is sent from the site.
- `Toolbar.tsx`: the sections (icon and label) and the theme switch. It floats at the bottom: on the left under the map on wide screens, in the middle with an email button on smaller ones. Resume is a button in the info above.
- The resume opens (and "Home" goes back) as a circle growing out of the link, like the theme switch (`RevealLink.tsx`, `lib/reveal.ts`).
- Pages without the toolbar (resume, privacy) have the theme switch top right. Colours change at once, without a fade, inside the growing circle.
- `CookiePopup.tsx` (both UIs) asks once. `analytics/Tracking.tsx` loads the visit stats, Google Analytics and Hotjar only after Accept (`lib/consent.ts`).
- "See old UI" / "See new UI" swap the UI in place under the same circle on the home page (`UiSwitch.tsx`), without the loading screen. A theme button sits beside it in the bottom-left corner.
- Soft dots fade out from the top edge behind the left column, like marclou.com (`TopDots.tsx`).
- The simple UI opens with a signature that writes itself (`SignatureIntro.tsx`, strokes in `src/content/signature.ts`), on every open or refresh; the classic UI keeps `<Preloader />`.
- Text font of the simple UI: Geist. The Roboto Flex file in `src/fonts` has one weight only.
