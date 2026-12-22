import Banner from './_components/Banner';
// import ClientProof from './_components/ClientProof';
// import Approach from './_components/Approach';
import Experiences from './_components/Experiences';
import Skills from './_components/Skills';
import SelectedWork from './_components/SelectedWork';
import SimpleHome from '@/components/simple/SimpleHome';
import { PROJECTS } from '@/lib/data';
import { getUiMode } from '@/lib/server/ui-mode';
// import { TESTIMONIAL_SHOTS } from '@/lib/testimonials';

export default async function Home() {
    if ((await getUiMode()) === 'simple') return <SimpleHome />;

    const hasProjects = PROJECTS.length > 0;
    // const hasTestimonials = TESTIMONIAL_SHOTS.length > 0;

    return (
        <div className="page-">
            {/* Shared containing block: the hero sticks here while the project
                panels slide up over it. */}
            <div className="relative">
                <Banner />
                {/* <Approach /> */}
                {hasProjects && <SelectedWork />}
            </div>
            <Skills />
            <Experiences />
            {/* {hasTestimonials && hasProjects && <ClientProof />} */}
        </div>
    );
}
