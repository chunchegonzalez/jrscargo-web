import Hero from '@/components/sections/Hero';
import AmazonDeals from '@/components/sections/AmazonDeals';
import TrackingSearch from '@/components/sections/TrackingSearch';
import Rates from '@/components/sections/Rates';
import QuoteCalculator from '@/components/sections/QuoteCalculator';
import HowItWorks from '@/components/sections/HowItWorks';
import CorporateClients from '@/components/sections/CorporateClients';
import ContactSection from '@/components/sections/ContactSection';
import DailyDealsSection from '@/components/sections/DailyDealsSection';
import LocationMap from '@/components/sections/LocationMap';
import ParallaxController from '@/components/ui/ParallaxController';

export default function Home() {
  return (
    <>
      <ParallaxController />
      <Hero />
      <AmazonDeals />
      <TrackingSearch />
      <Rates />
      <QuoteCalculator />
      <HowItWorks />
      <CorporateClients />
      <ContactSection />
      <DailyDealsSection />
      <LocationMap />
    </>
  );
}
