import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { SIMPLE_PROJECTS } from '@/content/simple';
import { parseCaseStudy } from '@/lib/case-study';
import { PROJECTS } from '@/lib/data';
import { cn } from '@/lib/utils';
import { BOX, FOCUS } from './box';
import CardStack from './CardStack';
import ProjectFacts from './ProjectFacts';
import ShotGallery from './ShotGallery';

const ACTION = `inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors sm:min-h-10 ${FOCUS}`;

/** Every project, one card after another: what it does, then its screens. */
export default function SimpleProjects() {
    return (
        <section id="projects" aria-labelledby="projects-title">
            <h2
                id="projects-title"
                className="mb-6 font-name text-3xl font-normal italic"
            >
                Projects
            </h2>
            <CardStack>
                {PROJECTS.map((project) => {
                    const { line, facts, picture, shots } =
                        SIMPLE_PROJECTS[project.slug];
                    const [role] = parseCaseStudy(project.role).paragraphs;
                    return (
                        <article
                            key={project.slug}
                            className={cn(
                                BOX,
                                'flex flex-col p-4 sm:p-7 xl:px-10 xl:py-7',
                            )}
                        >
                            <div>
                                <div className="grid gap-x-8 gap-y-1 md:gap-x-8 md:gap-y-1 xl:grid-cols-[1fr_auto]">
                                    <div>
                                        <p className="text-[0.8125rem] leading-5 text-muted-foreground">
                                            {role} · {project.year}
                                        </p>
                                        <h3 className="mt-0.5 text-2xl font-semibold tracking-tight xl:text-[1.75rem] xl:leading-9">
                                            {project.title}
                                        </h3>
                                    </div>
                                    <p className="leading-relaxed text-foreground/80 xl:col-span-2 xl:row-start-2">
                                        {line}
                                    </p>
                                    <div className="mt-3 flex flex-wrap gap-2 xl:col-start-2 xl:row-start-1 xl:mt-0 xl:self-start">
                                        <Link
                                            href={`/projects/${project.slug}`}
                                            className={`${ACTION} bg-foreground text-background hover:bg-foreground/85`}
                                        >
                                            Case study
                                            <span className="sr-only">
                                                {` of ${project.title}`}
                                            </span>
                                        </Link>
                                        {project.liveUrl && (
                                            <a
                                                href={project.liveUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className={`${ACTION} border border-foreground/15 hover:border-foreground/30 hover:bg-foreground/[0.06]`}
                                            >
                                                Live site
                                                <ArrowUpRight
                                                    aria-hidden
                                                    className="size-3.5 text-muted-foreground"
                                                />
                                                <span className="sr-only">
                                                    {` of ${project.title}, opens in a new tab`}
                                                </span>
                                            </a>
                                        )}
                                    </div>
                                </div>
                                <ProjectFacts facts={facts} className="my-5" />
                            </div>

                            <ShotGallery
                                main={picture}
                                shots={shots}
                                title={project.title}
                                className="mt-auto"
                                // The whole card fits the screen (above the toolbar where that
                                // floats in the middle), so it can stack.
                                frameClassName="xl:max-h-[max(13rem,calc(100svh-21.25rem))] lg:max-xl:max-h-[max(13rem,calc(100svh-24.5rem))] sm:max-lg:max-h-[max(18rem,calc(100svh-28.75rem))]"
                            />
                        </article>
                    );
                })}
            </CardStack>
        </section>
    );
}
