import type { ReactNode } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Github } from 'lucide-react';
import Link from 'next/link';
import { SIMPLE_PROJECTS } from '@/content/simple';
import { parseCaseStudy, type CaseStudyItem } from '@/lib/case-study';
import { PROJECTS } from '@/lib/data';
import { cn } from '@/lib/utils';
import type { IProject } from '@/types';
import { BOX, FOCUS } from './box';
import DevicePicture from './DevicePicture';
import ProjectFacts from './ProjectFacts';
import ShotGallery from './ShotGallery';
import Toolbar from './Toolbar';
import TopDots from './TopDots';

const BUTTON = `inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors ${FOCUS}`;
const LABEL = 'text-sm text-muted-foreground';

function Section({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section>
            <h2 className="mb-6 font-name text-3xl font-normal italic">
                {title}
            </h2>
            {children}
        </section>
    );
}

/** What it does: short blocks, two to a row. */
function Features({ items }: { items: CaseStudyItem[] }) {
    return (
        <ul className="grid gap-x-10 gap-y-7 sm:grid-cols-2 md:gap-x-10 md:gap-y-7">
            {items.map(({ name, text }) => (
                <li key={text} className="border-t border-foreground/15 pt-4">
                    {name && <h3 className="font-semibold">{name}</h3>}
                    <p
                        className={cn(
                            'text-[0.9375rem] leading-relaxed text-muted-foreground',
                            name && 'mt-1.5',
                        )}
                    >
                        {text}
                    </p>
                </li>
            ))}
        </ul>
    );
}

/** How it was built, or what I did: one row each. */
function Rows({ items }: { items: CaseStudyItem[] }) {
    return (
        <ul className={cn(BOX, 'divide-y divide-foreground/10 px-5 sm:px-6')}>
            {items.map(({ name, text }) => (
                <li
                    key={text}
                    className="flex flex-col gap-x-6 gap-y-1 py-4 text-[0.9375rem] leading-relaxed sm:flex-row"
                >
                    {name && (
                        <h3 className="shrink-0 font-semibold sm:w-36">
                            {name}
                        </h3>
                    )}
                    <p className="text-muted-foreground">{text}</p>
                </li>
            ))}
        </ul>
    );
}

/** Case study of the simple UI: facts stay on the left, the story scrolls. */
export default function SimpleProject({ project }: { project: IProject }) {
    const { line, facts, picture, shots } = SIMPLE_PROJECTS[project.slug];
    const about = parseCaseStudy(project.description);
    const role = parseCaseStudy(project.role);
    const [features, ...details] = about.lists;
    const index = PROJECTS.findIndex(({ slug }) => slug === project.slug);
    const next = PROJECTS[(index + 1) % PROJECTS.length];
    const nextText = SIMPLE_PROJECTS[next.slug];

    return (
        // Same columns and side space as the home page.
        <article className="w-full px-4 sm:px-5 lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-8 lg:px-[var(--side)] xl:grid-cols-[18rem_minmax(0,1fr)] xl:gap-12">
            <header className="relative isolate pb-10 pt-6 lg:sticky lg:top-0 lg:flex lg:h-svh lg:flex-col lg:pb-[5.875rem]">
                <TopDots />
                <div className="no-scrollbar lg:-mx-2 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:px-2">
                    <Link
                        href="/#projects"
                        className={`-ml-1 inline-flex min-h-11 items-center gap-2 rounded-md px-1 text-sm text-muted-foreground transition-colors hover:text-foreground ${FOCUS}`}
                    >
                        <ArrowLeft aria-hidden className="size-4" />
                        All projects
                    </Link>

                    <h1 className="mt-5 text-4xl font-semibold leading-tight tracking-tight">
                        {project.title}
                    </h1>
                    <p className="mt-3 leading-relaxed text-muted-foreground">
                        {line}
                    </p>

                    {(project.liveUrl || project.sourceCode) && (
                        <div className="mt-6 flex flex-wrap gap-2">
                            {project.liveUrl && (
                                <a
                                    href={project.liveUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={`${BUTTON} bg-foreground text-background hover:bg-foreground/85`}
                                >
                                    Live site
                                    <ArrowUpRight size={16} aria-hidden />
                                    <span className="sr-only">
                                        , opens in a new tab
                                    </span>
                                </a>
                            )}
                            {project.sourceCode && (
                                <a
                                    href={project.sourceCode}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={`${BUTTON} border border-foreground/15 hover:border-foreground/30`}
                                >
                                    <Github size={16} aria-hidden />
                                    Source
                                    <span className="sr-only">
                                        , opens in a new tab
                                    </span>
                                </a>
                            )}
                        </div>
                    )}

                    <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-foreground/10 pt-6 md:gap-x-6 md:gap-y-5 lg:grid-cols-1">
                        {role.paragraphs[0] && (
                            <div>
                                <dt className={LABEL}>My role</dt>
                                <dd className="mt-0.5 font-medium">
                                    {role.paragraphs[0]}
                                </dd>
                            </div>
                        )}
                        <div>
                            <dt className={LABEL}>Year</dt>
                            <dd className="mt-0.5 font-medium tabular-nums">
                                {project.year}
                            </dd>
                        </div>
                        <div className="col-span-full">
                            <dt className={LABEL}>Built with</dt>
                            <dd className="mt-2">
                                <ul className="flex flex-wrap gap-1.5">
                                    {project.techStack.map((tech) => (
                                        <li
                                            key={tech}
                                            className="rounded-full bg-foreground/[0.07] px-2.5 py-1 text-xs font-medium"
                                        >
                                            {tech}
                                        </li>
                                    ))}
                                </ul>
                            </dd>
                        </div>
                    </dl>
                </div>
            </header>

            <div className="min-w-0 pb-32 lg:pt-6">
                <ShotGallery
                    main={picture}
                    shots={shots}
                    title={project.title}
                    priority
                />

                <ProjectFacts
                    facts={facts}
                    className={cn(BOX, 'mt-4 p-5 sm:p-6')}
                />

                <div className="mt-20 flex flex-col gap-20">
                    <Section title="About">
                        <div className="max-w-3xl space-y-4 text-lg leading-relaxed">
                            {about.paragraphs.map((paragraph) => (
                                <p key={paragraph}>{paragraph}</p>
                            ))}
                        </div>
                    </Section>

                    {features && (
                        <Section title="What it does">
                            <Features items={features.items} />
                        </Section>
                    )}
                    {details.map(({ title, items }) => (
                        <Section
                            key={title}
                            title={
                                title === 'Technical Highlights'
                                    ? 'How it is built'
                                    : title
                            }
                        >
                            <Rows items={items} />
                        </Section>
                    ))}
                    {role.lists.length > 0 && (
                        <Section title="What I did">
                            {role.lists.map(({ title, items }) => (
                                <Rows key={title} items={items} />
                            ))}
                        </Section>
                    )}

                    <Link
                        href={`/projects/${next.slug}`}
                        className={cn(
                            BOX,
                            FOCUS,
                            'group flex flex-col transition-colors hover:border-foreground/25 sm:flex-row sm:items-center',
                        )}
                    >
                        <span className="flex-1 p-6 sm:p-8">
                            <span className={LABEL}>Next project</span>
                            <span className="mt-1 flex items-center gap-2 text-2xl font-semibold tracking-tight">
                                {next.title}
                                <ArrowRight
                                    aria-hidden
                                    className="size-5 text-muted-foreground transition-transform duration-200 group-hover:translate-x-1"
                                />
                            </span>
                            <span className="mt-2 block text-[0.9375rem] leading-relaxed text-muted-foreground">
                                {nextText.line}
                            </span>
                        </span>
                        <span className="relative order-first aspect-[16/10] shrink-0 overflow-hidden sm:order-none sm:w-1/2">
                            <DevicePicture
                                picture={nextText.picture}
                                title={next.title}
                                priority={false}
                            />
                        </span>
                    </Link>
                </div>
            </div>
            <Toolbar />
        </article>
    );
}
