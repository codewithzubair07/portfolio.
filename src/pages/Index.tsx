import React, { useState, useEffect } from "react";
import { Navbar } from "../components/Navbar";
import { Hero } from "../components/Hero";
import { SelectedWorks } from "../components/SelectedWorks";
import { OpenSourceContributor } from "../components/OpenSourceContributor";
import { SkillsArsenal } from "../components/SkillsArsenal";
import { Journal } from "../components/Journal";
import { Vlogs } from "../components/Vlogs";
import { Explorations } from "../components/Explorations";
import { Stats } from "../components/Stats";
import { Footer } from "../components/Footer";
import { ResumeModal } from "../components/ResumeModal";
import { CommandPalette } from "../components/CommandPalette";
import { LoadingScreen } from "../components/LoadingScreen";
import { pixelAudio } from "../utils/pixelAudio";

export const Index: React.FC = () => {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isResumeOpen, setIsResumeOpen] = useState<boolean>(false);
  const [isPaletteOpen, setIsPaletteOpen] = useState<boolean>(false);
  const [activeSection, setActiveSection] = useState<string>("work");
  const [isDark, setIsDark] = useState<boolean>(false);
  const [soundOn, setSoundOn] = useState<boolean>(true);

  // Sync dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add("dark");
    else root.classList.remove("dark");
  }, [isDark]);

  // Global Ctrl+K / Cmd+K launcher shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsPaletteOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Track active section on scroll
  useEffect(() => {
    const sections = ["work", "opensource", "skills", "journal", "vlogs", "explorations"];
    const handleScroll = () => {
      const scrollPos = window.scrollY + 220;
      let current = "work";
      for (const id of sections) {
        const el = document.getElementById(id);
        if (el && scrollPos >= el.offsetTop) {
          current = id;
        }
      }
      setActiveSection(current);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    pixelAudio.setEnabled(next);
  };

  return (
    <div className="relative min-h-screen bg-px-bg text-px-ink">
      {isLoading && <LoadingScreen onComplete={() => setIsLoading(false)} />}

      <Navbar
        activeSection={activeSection}
        isDark={isDark}
        soundOn={soundOn}
        onToggleTheme={() => setIsDark((d) => !d)}
        onToggleSound={toggleSound}
        onOpenResume={() => setIsResumeOpen(true)}
        onOpenPalette={() => setIsPaletteOpen(true)}
      />

      <main className="w-full">
        <Hero
          isDark={isDark}
          onSeeWorks={() => {
            const el = document.getElementById("work");
            if (el) el.scrollIntoView({ behavior: "smooth" });
          }}
          onReachOut={() => {
            const el = document.getElementById("contact");
            if (el) el.scrollIntoView({ behavior: "smooth" });
          }}
          onOpenResume={() => setIsResumeOpen(true)}
        />

        <SelectedWorks />
        <OpenSourceContributor />
        <SkillsArsenal />
        <Journal />
        <Vlogs />
        <Explorations />
        <Stats />
        <Footer />
      </main>

      <ResumeModal
        isOpen={isResumeOpen}
        onClose={() => setIsResumeOpen(false)}
      />

      {isPaletteOpen && (
        <CommandPalette
          isOpen={isPaletteOpen}
          onClose={() => setIsPaletteOpen(false)}
          isDark={isDark}
          soundOn={soundOn}
          onToggleTheme={() => setIsDark((d) => !d)}
          onToggleSound={toggleSound}
          onOpenResume={() => setIsResumeOpen(true)}
        />
      )}
    </div>
  );
};

export default Index;
