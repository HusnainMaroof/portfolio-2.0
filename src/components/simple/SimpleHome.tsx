import MapBox from './MapBox';
import ProjectSlider from './ProjectSlider';
import SimpleActivity from './SimpleActivity';
import SimpleContact from './SimpleContact';
import SimpleExperience from './SimpleExperience';
import SimpleOpenSource from './SimpleOpenSource';
import SimpleProfile from './SimpleProfile';
import SimpleProjects from './SimpleProjects';
import SimpleStack from './SimpleStack';
import Toolbar from './Toolbar';
import TopDots from './TopDots';
import VideoBox from './VideoBox';

/**
 * Home page of the simple UI. On wide screens the info and the map stay in
 * place on the left while the work scrolls past on the right.
 */
export default function SimpleHome() {
    return (
        // --side (globals.css) is the space on each side.
        <div className="w-full px-4 sm:px-5 lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-8 lg:px-[var(--side)] xl:grid-cols-[18rem_minmax(0,1fr)] xl:gap-12">
            <aside className="no-scrollbar relative isolate pb-8 pt-6 lg:sticky lg:top-0 lg:-mx-2 lg:flex lg:h-svh lg:flex-col lg:gap-5 lg:overflow-y-auto lg:px-2 lg:pb-[5.875rem] lg:pt-6">
                <TopDots />
                <SimpleProfile />
                <MapBox className="hidden lg:block lg:max-h-52 lg:min-h-[7.5rem] lg:flex-1" />
            </aside>

            <div className="min-w-0 pb-32 lg:pb-6 lg:pt-6">
                <div className="grid grid-cols-2 gap-3 sm:gap-4 md:gap-4 lg:grid-cols-[minmax(0,1fr)_13rem] xl:grid-cols-[minmax(0,1fr)_15rem]">
                    <ProjectSlider className="col-span-2" />
                    <SimpleActivity className="col-span-2 lg:col-span-1" />
                    <MapBox className="lg:hidden" />
                    <VideoBox className="lg:min-h-60" />
                </div>

                <div className="mt-24 flex flex-col gap-24">
                    <SimpleProjects />
                    <SimpleExperience />
                    <SimpleOpenSource />
                    <SimpleStack />
                    <SimpleContact />
                </div>
            </div>
            <Toolbar onHome />
        </div>
    );
}
