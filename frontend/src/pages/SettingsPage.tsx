import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, KeyRound, LogOut, Moon, Sun, User as UserIcon } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";
import { useToast } from "../contexts/ToastContext";
import { api, getErrorMessage } from "../services/api";
import { User } from "../types";

const AVATAR_SWATCHES = [
  "#6366f1",
  "#7c3aed",
  "#2563eb",
  "#0d9488",
  "#d97706",
  "#e11d48",
];

export function SettingsPage() {
  const { user, setUser, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.full_name || "");
  const [avatarColor, setAvatarColor] = useState(user?.avatar_color || "#6366f1");
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [changingPw, setChangingPw] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { data } = await api.put<User>("/auth/profile", {
        full_name: fullName,
        avatar_color: avatarColor,
      });
      setUser(data);
      showToast("Profile updated.", "success");
    } catch (err) {
      showToast(getErrorMessage(err, "Could not update profile."), "error");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      showToast("New password and confirmation do not match.", "error");
      return;
    }
    setChangingPw(true);
    try {
      await api.post("/auth/change-password", {
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      showToast("Password changed successfully.", "success");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      showToast(getErrorMessage(err, "Password update failed."), "error");
    } finally {
      setChangingPw(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900 dark:text-white">
          Profile & Settings
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Manage your personal details, password, and theme preferences.
        </p>
      </div>

      {/* Profile Card */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-soft">
        <div className="flex items-center gap-2.5 mb-5">
          <UserIcon className="w-5 h-5 text-violet-600 dark:text-violet-400" />
          <h2 className="text-base font-bold text-navy-900 dark:text-white">
            Personal Profile
          </h2>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Full Name
              </label>
              <input
                required
                minLength={2}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-navy-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Email Address
              </label>
              <input
                disabled
                value={user?.email || ""}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-sm text-slate-500 cursor-not-allowed"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Avatar Accent
            </label>
            <div className="flex items-center gap-2.5">
              {AVATAR_SWATCHES.map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  onClick={() => setAvatarColor(swatch)}
                  className={`w-8 h-8 rounded-full transition-transform ${
                    avatarColor === swatch
                      ? "ring-2 ring-offset-2 ring-violet-500 dark:ring-offset-slate-900 scale-110"
                      : ""
                  }`}
                  style={{ backgroundColor: swatch }}
                />
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="px-5 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold transition-colors disabled:opacity-60"
          >
            {savingProfile ? "Saving..." : "Save Profile"}
          </button>
        </form>
      </section>

      {/* Appearance */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-soft">
        <h2 className="text-base font-bold text-navy-900 dark:text-white mb-4">
          Appearance
        </h2>
        <div className="grid grid-cols-2 gap-3 max-w-sm">
          <button
            type="button"
            onClick={() => setTheme("light")}
            className={`flex items-center justify-center gap-2 py-3 rounded-xl border text-xs font-semibold transition-colors ${
              theme === "light"
                ? "border-violet-500 bg-violet-500/10 text-violet-700"
                : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
            }`}
          >
            <Sun className="w-4 h-4" />
            Light Mode
          </button>
          <button
            type="button"
            onClick={() => setTheme("dark")}
            className={`flex items-center justify-center gap-2 py-3 rounded-xl border text-xs font-semibold transition-colors ${
              theme === "dark"
                ? "border-violet-500 bg-violet-500/15 text-violet-300"
                : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
            }`}
          >
            <Moon className="w-4 h-4" />
            Dark Mode
          </button>
        </div>
      </section>

      {/* Change Password */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-soft">
        <div className="flex items-center gap-2.5 mb-5">
          <KeyRound className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          <h2 className="text-base font-bold text-navy-900 dark:text-white">
            Change Password
          </h2>
        </div>

        <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
          {[
            {
              label: "Current Password",
              value: currentPassword,
              onChange: setCurrentPassword,
              visible: showCurrentPassword,
              toggle: () => setShowCurrentPassword((s) => !s),
              placeholder: undefined,
            },
            {
              label: "New Password",
              value: newPassword,
              onChange: setNewPassword,
              visible: showNewPassword,
              toggle: () => setShowNewPassword((s) => !s),
              placeholder: "8+ chars, upper, lower, digit",
            },
            {
              label: "Confirm New Password",
              value: confirmPassword,
              onChange: setConfirmPassword,
              visible: showConfirmPassword,
              toggle: () => setShowConfirmPassword((s) => !s),
              placeholder: undefined,
            },
          ].map((field) => (
            <div key={field.label}>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {field.label}
              </label>
              <div className="relative">
                <input
                  type={field.visible ? "text" : "password"}
                  required
                  value={field.value}
                  onChange={(e) => field.onChange(e.target.value)}
                  placeholder={field.placeholder}
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-navy-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                />
                <button
                  type="button"
                  onClick={field.toggle}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  aria-label={field.visible ? `Hide ${field.label.toLowerCase()}` : `Show ${field.label.toLowerCase()}`}
                >
                  {field.visible ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          ))}
          <button
            type="submit"
            disabled={changingPw}
            className="px-5 py-2 rounded-xl bg-navy-900 dark:bg-violet-600 text-white text-xs font-semibold hover:opacity-90 transition-opacity disabled:opacity-60"
          >
            {changingPw ? "Updating..." : "Update Password"}
          </button>
        </form>
      </section>

      {/* Sign Out */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-navy-900 dark:text-white">
            Session
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Sign out of MY NOTEBOOK on this browser.
          </p>
        </div>
        <button
          onClick={handleLogout}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 text-xs font-semibold"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </section>
    </div>
  );
}
