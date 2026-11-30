import React, { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { Navbar } from "../components/Navbar";
import { Vlogs } from "../components/Vlogs";
import { Footer } from "../components/Footer";
import { ResumeModal } from "../components/ResumeModal";
import { CommandPalette } from "../components/CommandPalette";
import { pixelAudio } from "../utils/pixelAudio";

export const VlogsPage: React.FC = () => {
  const { vlogId } = useParams<{ vlogId?: string }>();
  const [isResumeOpen, setIsResumeOpen] = useState<boolean>(false);
  const [isPaletteOpen, setIsPaletteOpen] = useState<boolean>(false);
  const [isDark, setIsDark] = useState<boolean>(() =>
    document.documentElement.classList.contains("dark")
  );
  const [soundOn, setSoundOn] = useState<boolean>(() => pixelAudio.enabled);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add("dark");
    else root.classList.remove("dark");
  }, [isDark]);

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

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    pixelAudio.setEnabled(next);
  };

  return (
    <div className="relative min-h-screen bg-px-bg text-px-ink">
      <Navbar
        activeSection="vlogs"
        isDark={isDark}
        soundOn={soundOn}
        onToggleTheme={() => setIsDark((d) => !d)}
        onToggleSound={toggleSound}
        onOpenResume={() => setIsResumeOpen(true)}
        onOpenPalette={() => setIsPaletteOpen(true)}
      />

      <main className="w-full">
        <Vlogs standalone={true} initialVlogId={vlogId} />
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

export default VlogsPage;
