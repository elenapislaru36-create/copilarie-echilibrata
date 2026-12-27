import { AgeSelector } from "@/components/AgeSelector";
import { DailyChecklist } from "@/components/DailyChecklist";
import { Disclaimer } from "@/components/Disclaimer";
import { Faq } from "@/components/Faq";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { Pillars } from "@/components/Pillars";
import { Principles } from "@/components/Principles";
import { RequestForm } from "@/components/RequestForm";
import { Services } from "@/components/Services";
import { Sources } from "@/components/Sources";
import { StageExplorer } from "@/components/StageExplorer";
import { StageProvider } from "@/components/StageProvider";
import { VoiceAssistant } from "@/components/VoiceAssistant";
import { defaultLocale, getDictionary } from "@/lib/i18n";

export default function HomePage() {
  const { meta, ui, stages, categories, principles, services, faq, sources } = getDictionary(defaultLocale);

  const voiceAgentId = process.env.NEXT_PUBLIC_VOICE_AGENT_ID;

  return (
    <>
      <a href="#continut" className="skip-link">
        {ui.skipLink}
      </a>
      <Header
        siteName={meta.siteName}
        nav={ui.nav}
        navLabel={ui.navLabel}
        menuOpen={ui.menuOpen}
        menuClose={ui.menuClose}
      />
      <main id="continut">
        <StageProvider>
          <Hero copy={ui.hero} />
          <AgeSelector copy={ui.ageSelector} stages={stages} />
          <Pillars copy={ui.pillars} categories={categories} />
          <Principles copy={ui.principles} principles={principles} />
          <StageExplorer copy={ui.explorer} stages={stages} categories={categories} />
          <DailyChecklist copy={ui.checklist} stages={stages} />
        </StageProvider>
        <Services copy={ui.services} services={services} />
        <Faq copy={ui.faq} items={faq} />
        <RequestForm copy={ui.request} />
        <Sources copy={ui.sources} items={sources} />
        <Disclaimer copy={ui.disclaimer} />
      </main>
      <Footer siteName={meta.siteName} copy={ui.footer} nav={ui.nav} stages={stages} />
      {voiceAgentId && <VoiceAssistant agentId={voiceAgentId} copy={ui.voice} />}
    </>
  );
}
