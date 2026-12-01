"use client";

import React, { useState, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { CopilotChat, COPILOT_INFO, copilotKind } from "@/components/ai/CopilotChat";

export function AICopilotDrawer() {
  const pathname = usePathname();
  const isMessagesPage = pathname?.startsWith("/messages");
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [isFabVisible, setIsFabVisible] = useState(true);
  const [footerOffset, setFooterOffset] = useState(0);
  const lastScrollY = useRef(0);

  useEffect(() => {
    let rafId: number;

    const updatePositionAndVisibility = () => {
      const currentScrollY = window.scrollY;

      // 1. Calculate dynamic elevation when scrolling into footer or avoided regions
      const footer = document.querySelector("footer") || document.querySelector("[data-avoid-copilot]");
      if (footer) {
        const footerRect = footer.getBoundingClientRect();
        const viewportHeight = window.innerHeight;
        // Check if top of footer has entered the viewport
        if (footerRect.top < viewportHeight) {
          const overlap = Math.max(0, viewportHeight - footerRect.top);
          setFooterOffset(overlap);
        } else {
          setFooterOffset(0);
        }
      } else {
        setFooterOffset(0);
      }

      // 2. Hide on rapid scroll down only when NOT near the footer
      if (currentScrollY > lastScrollY.current && currentScrollY > 120) {
        const footer = document.querySelector("footer");
        const nearFooter = footer && footer.getBoundingClientRect().top < window.innerHeight + 120;
        if (!nearFooter) {
          setIsFabVisible(false);
        } else {
          setIsFabVisible(true);
        }
      } else {
        setIsFabVisible(true);
      }
      lastScrollY.current = currentScrollY;
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updatePositionAndVisibility);
    };

    const onResize = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updatePositionAndVisibility);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) setIsOpen(false);
    };

    // Initial position calculation on mount or route change
    updatePositionAndVisibility();

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, pathname]);

  const kind = copilotKind(user?.role);
  if (!user || !kind || pathname?.startsWith("/copilot") || pathname === "/mfa" || user.mfaPending) return null;
  const info = COPILOT_INFO[kind];

  return (
    <>
      {/* Compact Circular Floating Action Button (FAB) with Dynamic Safe-Area & Footer Elevation */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="Open NextHire AI Copilot"
        className={`fixed z-30 w-12 h-12 sm:w-13 sm:h-13 bg-gradient-to-tr from-primary via-primary-container to-tertiary text-on-primary rounded-full shadow-2xl hover:scale-110 active:scale-95 transition-all duration-300 flex items-center justify-center group touch-target focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 ${
          !isFabVisible || isOpen ? "opacity-0 pointer-events-none scale-75 translate-y-4" : "opacity-100 scale-100 translate-y-0"
        }`}
        style={{
          bottom: isMessagesPage
            ? "calc(6rem + env(safe-area-inset-bottom, 0px))"
            : footerOffset > 0
            ? `calc(1.5rem + env(safe-area-inset-bottom, 0px) + ${footerOffset}px)`
            : "calc(1.25rem + env(safe-area-inset-bottom, 0px))",
          right: "calc(1.25rem + env(safe-area-inset-right, 0px))",
          transition: "bottom 0.15s ease-out, transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.2s ease-out",
        }}
        title="Open NextHire AI Copilot"
      >
        <span className="material-symbols-outlined text-2xl group-hover:rotate-12 transition-transform select-none" aria-hidden="true">
          auto_awesome
        </span>
        <span className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-emerald-400 border-2 border-surface rounded-full" aria-hidden="true"></span>
      </button>

      {/* Right-Side Slide-Over Panel */}
      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden" role="dialog" aria-modal="true" aria-label="NextHire AI Copilot">
          {/* Backdrop Overlay */}
          <div
            onClick={() => setIsOpen(false)}
            className="absolute inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
            aria-hidden="true"
          />

          <div className="fixed inset-y-0 right-0 max-w-full flex pl-0 sm:pl-10">
            <div className="w-screen max-w-md bg-surface-container-lowest border-l border-outline-variant/30 shadow-2xl flex flex-col">
              {/* Drawer Header */}
              <div className="p-4 sm:p-5 border-b border-outline-variant/20 flex items-center justify-between bg-gradient-to-r from-primary/10 to-transparent">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-primary text-on-primary rounded-2xl shadow-xs">
                    <span className="material-symbols-outlined text-xl" aria-hidden="true">auto_awesome</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-on-surface">{info.title}</h3>
                    <p className="text-[11px] text-on-surface-variant">NextHire AI assistant</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close AI Copilot"
                  className="p-2 text-outline hover:text-on-surface rounded-full hover:bg-surface-container transition-colors focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <span className="material-symbols-outlined text-xl" aria-hidden="true">close</span>
                </button>
              </div>

              <div className="flex-1 min-h-0">
                <CopilotChat variant="drawer" />
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
