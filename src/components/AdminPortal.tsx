"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Edit3,
  Lock,
  LogOut,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { StaffMember } from "@/lib/types";
import type { StorageMode } from "@/lib/storage";
import StaffAvatar from "./StaffAvatar";

interface AdminPortalProps {
  initialAuthenticated: boolean;
  initialStaff: StaffMember[];
  storageMode: StorageMode;
  usingDefaultPassword: boolean;
}

interface StaffFormState {
  name: string;
  role: string;
  department: string;
  photoUrl: string;
  biography: string;
  responsibilitiesText: string;
}

const EMPTY_FORM: StaffFormState = {
  name: "",
  role: "",
  department: "",
  photoUrl: "",
  biography: "",
  responsibilitiesText: "",
};

async function resizeImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file."));
      img.onload = () => {
        const maxDim = 400;
        let { width, height } = img;
        if (width > height && width > maxDim) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else if (height > maxDim) {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas not supported."));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export default function AdminPortal({
  initialAuthenticated,
  initialStaff,
  storageMode,
  usingDefaultPassword,
}: AdminPortalProps) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [staff, setStaff] = useState<StaffMember[]>(initialStaff);
  const [editingMember, setEditingMember] = useState<StaffMember | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [form, setForm] = useState<StaffFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteMember, setConfirmDeleteMember] =
    useState<StaffMember | null>(null);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Invalid admin passcode.");
        return;
      }
      setAuthenticated(true);
      setPassword("");
      const staffRes = await fetch("/api/staff", { cache: "no-store" });
      if (staffRes.ok) {
        const staffData = await staffRes.json();
        if (Array.isArray(staffData.staff)) {
          setStaff(staffData.staff);
        }
      }
    } catch {
      setAuthError("Network error while signing in.");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthenticated(false);
  }

  function openAddModal() {
    setEditingMember(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setIsFormOpen(true);
  }

  function openEditModal(member: StaffMember) {
    setEditingMember(member);
    setForm({
      name: member.name,
      role: member.role,
      department: member.department,
      photoUrl: member.photoUrl,
      biography: member.biography,
      responsibilitiesText: member.responsibilities.join("\n"),
    });
    setFormError("");
    setIsFormOpen(true);
  }

  async function handlePhotoUpload(file: File | undefined) {
    if (!file) return;
    setFormError("");
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      setForm((prev) => ({ ...prev, photoUrl: dataUrl }));
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Could not process image."
      );
    }
  }

  async function handleSaveStaff(e: FormEvent) {
    e.preventDefault();
    setFormError("");

    const responsibilities = form.responsibilitiesText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    if (!form.name.trim() || !form.role.trim() || !form.biography.trim()) {
      setFormError("Please fill in Name, Role, and Biography.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        role: form.role.trim(),
        department: form.department.trim() || "General",
        photoUrl: form.photoUrl.trim(),
        biography: form.biography.trim(),
        responsibilities,
      };

      const url = editingMember
        ? `/api/staff/${editingMember.id}`
        : "/api/staff";
      const method = editingMember ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        if (res.status === 401) {
          setAuthenticated(false);
        }
        setFormError(data.error || "Failed to save staff member.");
        return;
      }

      if (editingMember) {
        setStaff((prev) =>
          prev.map((m) => (m.id === editingMember.id ? data.member : m))
        );
      } else {
        setStaff((prev) => [data.member, ...prev]);
      }
      setIsFormOpen(false);
    } catch {
      setFormError("Network error while saving.");
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!confirmDeleteMember) return;
    const targetId = confirmDeleteMember.id;
    setDeletingId(targetId);
    try {
      const res = await fetch(`/api/staff/${targetId}`, { method: "DELETE" });
      if (res.ok) {
        setStaff((prev) => prev.filter((m) => m.id !== targetId));
        setConfirmDeleteMember(null);
      } else if (res.status === 401) {
        setAuthenticated(false);
        setConfirmDeleteMember(null);
      }
    } finally {
      setDeletingId(null);
    }
  }

  if (!authenticated) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-4 py-12">
        <div className="w-full max-w-md rounded-3xl border border-white/10 bg-white p-8 shadow-2xl">
          <div className="flex items-center justify-between">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <Lock className="h-6 w-6" />
            </div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Directory
            </Link>
          </div>

          <h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-900">
            Admin Access Only
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Sign in with the BrainwealthInvention admin passcode to add, edit,
            or remove staff profiles.
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
              >
                Admin Passcode
              </label>
              <input
                id="admin-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin passcode"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            {authError && (
              <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 ring-1 ring-red-200">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
            >
              {authLoading ? "Verifying..." : "Unlock Admin Portal"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Bar */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">
                BrainwealthInvention Admin
              </h1>
              <p className="text-xs text-slate-500">
                Manage staff profiles, photos, roles &amp; biographies
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Public Directory
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-red-50 hover:text-red-700 hover:border-red-200"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Environment / Storage Advisories */}
        {(usingDefaultPassword || storageMode === "ephemeral") && (
          <div className="mb-6 space-y-3">
            {storageMode === "ephemeral" && (
              <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs sm:text-sm text-amber-900">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                <div>
                  <p className="font-semibold">
                    Temporary Serverless Storage Active
                  </p>
                  <p className="mt-0.5 text-amber-800">
                    Connect an Upstash Redis / Vercel KV database in your Vercel
                    project settings (<code className="font-mono">KV_REST_API_URL</code>{" "}
                    &amp; <code className="font-mono">KV_REST_API_TOKEN</code>) so
                    added or removed staff persist permanently across deployments.
                  </p>
                </div>
              </div>
            )}
            {usingDefaultPassword && (
              <div className="flex items-start gap-3 rounded-2xl border border-indigo-200 bg-indigo-50 p-4 text-xs sm:text-sm text-indigo-950">
                <Lock className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
                <div>
                  <p className="font-semibold">Default Admin Passcode in Use</p>
                  <p className="mt-0.5 text-indigo-800">
                    Set the <code className="font-mono">ADMIN_PASSWORD</code>{" "}
                    environment variable in Vercel (or{" "}
                    <code className="font-mono">.env.local</code>) to secure your
                    admin portal with your own private passcode.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Action Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Staff Roster ({staff.length})
            </h2>
            <p className="text-sm text-slate-500">
              Only the admin can add, edit, or remove staff members.
            </p>
          </div>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Add New Staff
          </button>
        </div>

        {/* Staff List */}
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          {staff.map((member) => (
            <div
              key={member.id}
              className="flex items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex min-w-0 items-start gap-4">
                <StaffAvatar
                  name={member.name}
                  photoUrl={member.photoUrl}
                  size="md"
                />
                <div className="min-w-0">
                  <h3 className="truncate text-base font-bold text-slate-900">
                    {member.name}
                  </h3>
                  <p className="truncate text-sm font-medium text-indigo-600">
                    {member.role}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {member.department} &middot; {member.responsibilities.length}{" "}
                    responsibilities
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEditModal(member)}
                  aria-label={`Edit ${member.name}`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                >
                  <Edit3 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteMember(member)}
                  aria-label={`Remove ${member.name}`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </main>

      {/* Add / Edit Modal */}
      {isFormOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">
                {editingMember ? "Edit Staff Member" : "Add New Staff Member"}
              </h2>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveStaff} className="mt-6 space-y-5">
              {/* Photo Upload + Preview */}
              <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center">
                <StaffAvatar
                  name={form.name || "BW"}
                  photoUrl={form.photoUrl}
                  size="lg"
                />
                <div className="flex-1 space-y-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs ring-1 ring-slate-200 transition hover:bg-slate-100">
                    <Upload className="h-4 w-4 text-indigo-600" />
                    <span>Upload Photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handlePhotoUpload(e.target.files?.[0])}
                    />
                  </label>
                  {form.photoUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, photoUrl: "" }))
                      }
                      className="ml-2 text-xs font-medium text-red-600 hover:underline"
                    >
                      Remove photo
                    </button>
                  )}
                  <input
                    type="url"
                    value={
                      form.photoUrl.startsWith("data:") ? "" : form.photoUrl
                    }
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, photoUrl: e.target.value }))
                    }
                    placeholder="Or paste an image URL (https://...)"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder="e.g. Jane Doe"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Department
                  </label>
                  <input
                    type="text"
                    value={form.department}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        department: e.target.value,
                      }))
                    }
                    placeholder="e.g. Engineering"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Role / Job Title *
                </label>
                <input
                  type="text"
                  required
                  value={form.role}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, role: e.target.value }))
                  }
                  placeholder="e.g. Senior Product Engineer"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Biography *
                </label>
                <textarea
                  rows={3}
                  required
                  value={form.biography}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, biography: e.target.value }))
                  }
                  placeholder="Write a short biography of this staff member..."
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  What They Do in the Company (one item per line)
                </label>
                <textarea
                  rows={4}
                  value={form.responsibilitiesText}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      responsibilitiesText: e.target.value,
                    }))
                  }
                  placeholder={
                    "Leads product architecture\nMentors junior developers\nCollaborates with design and operations"
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              {formError && (
                <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 ring-1 ring-red-200">
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingMember
                    ? "Save Changes"
                    : "Add Staff Member"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteMember && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl">
            <h2 className="text-lg font-bold text-slate-900">
              Remove Staff Member?
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Are you sure you want to remove{" "}
              <span className="font-semibold text-slate-900">
                {confirmDeleteMember.name}
              </span>{" "}
              ({confirmDeleteMember.role}) from BrainwealthInvention?
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmDeleteMember(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingId === confirmDeleteMember.id}
                onClick={handleConfirmDelete}
                className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deletingId === confirmDeleteMember.id
                  ? "Removing..."
                  : "Remove Staff"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
