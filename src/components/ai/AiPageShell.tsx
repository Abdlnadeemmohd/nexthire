"use client";

import React from "react";
import { TopAppBar } from "@/components/layout/TopAppBar";
import { SidebarNav } from "@/components/layout/SidebarNav";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { useAuth } from "@/context/AuthContext";

export function AiPageShell({
  icon,
  title,
  subtitle,
  requiredPortal,
  children,
}: {
  icon: string;
  title: string;
  subtitle: string;
  requiredPortal?: "seeker" | "recruiter" | "admin";
  children: React.ReactNode;
}) {
  const { user } = useAuth();
  const portal = user?.role === "PLATFORM_ADMIN" ? "admin" : user?.role === "JOB_SEEKER" ? "seeker" : "recruiter";
  return (
    <ProtectedRoute requiredPortal={requiredPortal}>
      <TopAppBar />
      <div className="flex bg-surface min-h-screen pt-16">
        <SidebarNav portal={portal} />
        <div className="flex-1 min-w-0 lg:pl-[270px] flex flex-col min-h-[calc(100vh-4rem)]">
          <main className="flex-1 p-4 sm:p-6 md:p-10 space-y-6 max-w-[1400px] w-full">
            <div>
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-2xl" aria-hidden="true">{icon}</span>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-on-surface">{title}</h1>
              </div>
              <p className="text-on-surface-variant text-sm mt-1">{subtitle}</p>
            </div>
            {children}
          </main>
        </div>
      </div>
    </ProtectedRoute>
  );
}
