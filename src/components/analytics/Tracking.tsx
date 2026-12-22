'use client';

import Script from 'next/script';
import { useConsent } from './useConsent';
import VisitTracker from './VisitTracker';

/** Everything that watches a visit. Nothing here loads before "Accept". */
export default function Tracking({ liveHosts }: { liveHosts: string[] }) {
    if (useConsent() !== 'yes') return null;

    return (
        <>
            <VisitTracker liveHosts={liveHosts} />
            {/* lazyOnload: after the page and its own scripts, so these never
                compete with the first load. GA4 records page changes in the
                app on its own. */}
            <Script
                src="https://www.googletagmanager.com/gtag/js?id=G-MHLY1LNGY5"
                strategy="lazyOnload"
            />
            <Script id="google-analytics" strategy="lazyOnload">
                {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','G-MHLY1LNGY5');`}
            </Script>
            <Script id="hotjar" strategy="lazyOnload">
                {`(function(h,o,t,j,a,r){
                h.hj=h.hj||function(){(h.hj.q=h.hj.q||[]).push(arguments)};
                h._hjSettings={hjid:6380611,hjsv:6};
                a=o.getElementsByTagName('head')[0];
                r=o.createElement('script');r.async=1;
                r.src=t+h._hjSettings.hjid+j+h._hjSettings.hjsv;
                a.appendChild(r);
            })(window,document,'https://static.hotjar.com/c/hotjar-','.js?sv=');`}
            </Script>
        </>
    );
}
