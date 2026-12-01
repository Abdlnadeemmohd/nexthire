"use client";

import React, { useEffect, useState } from "react";
import { TopAppBar } from "@/components/layout/TopAppBar";
import { SidebarNav } from "@/components/layout/SidebarNav";
import { Footer } from "@/components/layout/Footer";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import Link from "next/link";
import { MobileScrollableChips } from "@/components/ui/MobileInteractionUtils";
import { useAuth } from "@/context/AuthContext";
import { exportToCSV } from "@/lib/utils";

export default function AccountSettingsPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<"security" | "notifications" | "danger">("security");

  // Security Form
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordMsg, setPasswordMsg] = useState("");

  const [passwordOk, setPasswordOk] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  // Notification preferences (stored via /api/notifications/preferences)
  const [emailEnabled, setEmailEnabled] = useState<boolean | null>(null);
  const [digestFrequency, setDigestFrequency] = useState("WEEKLY");
  const [prefsMsg, setPrefsMsg] = useState("");

  useEffect(() => {
    fetch("/api/notifications/preferences", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.preferences) {
          setEmailEnabled(!!data.preferences.emailEnabled);
          setDigestFrequency(data.preferences.digestFrequency || "WEEKLY");
        } else {
          setPrefsMsg("Could not load your notification settings.");
        }
      })
      .catch(() => setPrefsMsg("Could not load your notification settings."));
  }, []);

  const savePreferences = async (update: { emailEnabled?: boolean; digestFrequency?: string }) => {
    setPrefsMsg("");
    try {
      const res = await fetch("/api/notifications/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(update),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error);
      setEmailEnabled(!!data.preferences.emailEnabled);
      setDigestFrequency(data.preferences.digestFrequency);
      setPrefsMsg("Saved.");
    } catch {
      setPrefsMsg("Could not save. Please try again.");
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordOk(false);
    if (newPassword !== confirmPassword) {
      setPasswordMsg("New passwords do not match.");
      return;
    }
    setSavingPassword(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || "Could not update your password.");
      setPasswordOk(true);
      setPasswordMsg(data.message);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      setPasswordMsg(err.message);
    } finally {
      setSavingPassword(false);
    }
  };

  const handleExportData = () => {
    const accountData = [
      {
        id: user?.id,
        name: user?.name,
        email: user?.email,
        role: user?.role,
        status: user?.status,
        country: user?.country,
        exportDate: new Date().toISOString(),
      },
    ];
    exportToCSV(accountData, `NextHire_Account_Data_${user?.email}`);
  };

  return (
    <ProtectedRoute>
      <TopAppBar />

      <div className="flex bg-surface min-h-screen pt-16">
        <SidebarNav portal={user?.role === "PLATFORM_ADMIN" ? "admin" : user?.role === "RECRUITER" ? "recruiter" : "seeker"} />

        <div className="flex-1 min-w-0 lg:pl-[270px] flex flex-col min-h-[calc(100vh-4rem)]">
          <main className="flex-1 p-6 md:p-10 space-y-8 max-w-[1600px] w-full">
            {/* Header */}
            <div>
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-2xl">settings</span>
                <h1 className="font-display text-3xl font-bold text-on-surface">
                  Account & System Settings
                </h1>
              </div>
              <p className="text-on-surface-variant text-sm font-body-md mt-1">
                Manage authentication credentials, role-specific notification preferences, and privacy controls.
              </p>
            </div>

          {/* Settings Tabs */}
          <MobileScrollableChips
            items={[
              { id: "security", label: "Password & Security", icon: "shield" },
              { id: "notifications", label: "Notification Preferences", icon: "notifications" },
              { id: "danger", label: "Data Privacy & Deletion", icon: "delete_forever" },
            ]}
            activeId={activeTab}
            onChange={(id) => setActiveTab(id as any)}
            ariaLabel="Settings category tabs"
          />

          {/* Security Tab */}
          {activeTab === "security" && (
            <div className="glass-card rounded-2xl p-8 border border-outline-variant/20 max-w-2xl space-y-6">
              <h3 className="font-headline-sm text-xl font-bold text-on-surface">
                Change Password
              </h3>

              {passwordMsg && (
                <div className={`p-3 rounded-xl text-xs font-bold ${
                  passwordOk
                    ? "bg-tertiary-container/30 text-tertiary"
                    : "bg-error-container/40 text-error"
                }`}>
                  {passwordMsg}
                </div>
              )}

              <form onSubmit={handlePasswordChange} className="space-y-4 text-xs font-body-sm">
                <div className="space-y-1">
                  <label className="block font-label-md font-bold uppercase text-on-surface-variant">Current Password</label>
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full p-3 bg-surface border border-outline-variant/30 rounded-xl"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="block font-label-md font-bold uppercase text-on-surface-variant">New Password</label>
                    <input
                      type="password"
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full p-3 bg-surface border border-outline-variant/30 rounded-xl"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block font-label-md font-bold uppercase text-on-surface-variant">Confirm New Password</label>
                    <input
                      type="password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full p-3 bg-surface border border-outline-variant/30 rounded-xl"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={savingPassword}
                  className="px-6 py-2.5 bg-primary text-on-primary font-label-md font-bold rounded-full text-xs hover:bg-primary-container shadow-md disabled:opacity-60"
                >
                  {savingPassword ? "Updating…" : "Update Password"}
                </button>
              </form>
            </div>
          )}

          {/* Notifications Tab */}
          {activeTab === "notifications" && (
            <div className="glass-card rounded-2xl p-8 border border-outline-variant/20 max-w-2xl space-y-6">
              <h3 className="font-headline-sm text-xl font-bold text-on-surface">
                Notification Alert Settings
              </h3>

              <div className="space-y-4 text-xs font-body-sm">
                <label className="flex items-center justify-between gap-4 p-4 bg-surface rounded-xl border border-outline-variant/20">
                  <span>
                    <span className="block font-bold text-on-surface text-sm">Email notifications</span>
                    <span className="block text-on-surface-variant text-xs">Application updates, recruiter messages and other activity by email. Security emails are always sent.</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={!!emailEnabled}
                    disabled={emailEnabled === null}
                    onChange={(e) => savePreferences({ emailEnabled: e.target.checked })}
                    className="w-5 h-5 text-primary rounded border-outline-variant cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between gap-4 p-4 bg-surface rounded-xl border border-outline-variant/20">
                  <span>
                    <span className="block font-bold text-on-surface text-sm">Digest frequency</span>
                    <span className="block text-on-surface-variant text-xs">How often to receive a summary email.</span>
                  </span>
                  <select
                    value={digestFrequency}
                    disabled={emailEnabled === null}
                    onChange={(e) => savePreferences({ digestFrequency: e.target.value })}
                    className="p-2 bg-surface border border-outline-variant/40 rounded-lg text-xs"
                  >
                    <option value="INSTANT">Instant</option>
                    <option value="DAILY">Daily</option>
                    <option value="WEEKLY">Weekly</option>
                    <option value="NONE">Never</option>
                  </select>
                </label>
                {prefsMsg && <p role="status" className="text-xs text-on-surface-variant">{prefsMsg}</p>}
              </div>
            </div>
          )}

          {/* Danger Zone Tab */}
          {activeTab === "danger" && (
            <div className="glass-card rounded-2xl p-8 border border-error/30 max-w-2xl space-y-6 bg-error-container/10">
              <div className="space-y-1">
                <h3 className="font-headline-sm text-xl font-bold text-error flex items-center gap-2">
                  <span className="material-symbols-outlined">warning</span> Data Privacy & Permanent Deletion
                </h3>
                <p className="text-xs text-on-surface-variant">
                  Download a copy of your personal account data or permanently erase your profile from NextHire.
                </p>
              </div>

              <div className="p-4 bg-surface rounded-xl border border-outline-variant/20 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h4 className="font-bold text-on-surface text-xs">Export Account Data</h4>
                  <p className="text-xs text-on-surface-variant">Download a CSV/JSON file of all your applications, resume profile info, and settings.</p>
                </div>
                <button
                  onClick={handleExportData}
                  className="px-5 py-2 bg-surface-container-high hover:bg-primary-container/20 text-primary font-label-md font-bold text-xs rounded-full flex items-center gap-1.5 shadow-xs"
                >
                  <span className="material-symbols-outlined text-base">download</span>
                  Export Data
                </button>
              </div>

              <div className="p-4 bg-error-container/30 rounded-xl border border-error/30 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h4 className="font-bold text-error text-xs">Delete Account</h4>
                  <p className="text-xs text-on-surface-variant">Account deletion is handled by our support team. Once deleted, your profile, resume and application history cannot be recovered.</p>
                </div>
                <Link
                  href="/contact?category=ACCOUNT"
                  className="px-5 py-2 bg-error text-on-error font-label-md font-bold text-xs rounded-full hover:opacity-90 shadow-md"
                >
                  Request account deletion
                </Link>
              </div>
            </div>
          )}
        </main>
          <Footer />
        </div>
      </div>

    </ProtectedRoute>
  );
}
