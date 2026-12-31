import { cookies } from 'next/headers';
import {
  PRUEBAWEB_COOKIE_NAME,
  verifyPruebaWebCookie,
} from '@/lib/pruebaweb-auth';
import {
  PruebaWebLoginGate,
  PruebaWebLogoutBadge,
} from '@/components/pruebaweb/PruebaWebLoginGate';
import Header from '@/components/ui/Header';
import Footer from '@/components/ui/Footer';
import ChatBotWidget from '@/components/ui/ChatBotWidget';
import ParallaxController from '@/components/ui/ParallaxController';
import Hero from '@/components/sections/Hero';
import AmazonDeals from '@/components/sections/AmazonDeals';
import TrackingSearch from '@/components/sections/TrackingSearch';
import Rates from '@/components/sections/Rates';
import QuoteCalculator from '@/components/sections/QuoteCalculator';
import HowItWorksPrueba from '@/components/pruebaweb/HowItWorksPrueba';
import CorporateClients from '@/components/sections/CorporateClients';
import ContactSection from '@/components/sections/ContactSection';
import DailyDealsSection from '@/components/sections/DailyDealsSection';
import LocationMap from '@/components/sections/LocationMap';

export const dynamic = 'force-dynamic';

export default async function PruebaWebPage() {
  const cookieStore = cookies();
  const token = cookieStore.get(PRUEBAWEB_COOKIE_NAME)?.value;
  const isAuthorized = await verifyPruebaWebCookie(token);

  if (!isAuthorized) {
    return <PruebaWebLoginGate />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />
      <div className="flex-1 relative z-10 bg-white pt-[72px] sm:pt-[88px]">
        <ParallaxController />
        <Hero />
        <AmazonDeals />
        <TrackingSearch />
        <Rates />
        <QuoteCalculator />
        <HowItWorksPrueba />
        <CorporateClients />
        <ContactSection />
        <DailyDealsSection />
        <LocationMap />
      </div>
      <Footer />
      <ChatBotWidget />
      <PruebaWebLogoutBadge />
    </div>
  );
}
