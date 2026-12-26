"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import {
  STAFF_STATUSES,
  type StaffMember,
  type StaffStatus,
} from "@/lib/staff-store";

function escapeCsvCell(value: string): string {
  const escaped = value.replace(/"/g, '""');
  return `"${escaped}"`;
}

async function resizeImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error("Invalid image file"));
      img.onload = () => {
        const maxSize = 480;
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas not supported"));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export default function AdminPage() {
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  // Login state
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  // Staff management state
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loadingStaff, setLoadingStaff] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState<StaffStatus>("Available");
  const [activeDays, setActiveDays] = useState<number>(5);
  const [referenceNote, setReferenceNote] = useState("");
  const [photo, setPhoto] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | StaffStatus>("All");
  const [sheetDirty, setSheetDirty] = useState(false);
  const [savingSheet, setSavingSheet] = useState(false);
  const [sendingEmailId, setSendingEmailId] = useState<string | null>(null);
  const [emailDraft, setEmailDraft] = useState<{
    to: string;
    subject: string;
    body: string;
    gmailComposeUrl: string;
    mailtoUrl: string;
  } | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);

  async function loadStaff() {
    setLoadingStaff(true);
    try {
      const res = await fetch("/api/staff", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { staff?: StaffMember[] };
        setStaff(data.staff ?? []);
      }
    } finally {
      setLoadingStaff(false);
    }
  }

  useEffect(() => {
    async function checkSession() {
      try {
        const res = await fetch("/api/auth/session", { cache: "no-store" });
        const data = (await res.json()) as { authenticated?: boolean };
        const isAuthed = Boolean(data.authenticated);
        setAuthenticated(isAuthed);
        if (isAuthed) {
          await loadStaff();
        }
      } finally {
        setCheckingAuth(false);
      }
    }
    checkSession();
  }, []);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setLoginError(data.error || "Invalid password.");
        return;
      }
      setPassword("");
      setAuthenticated(true);
      await loadStaff();
    } catch {
      setLoginError("Network error while signing in.");
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setAuthenticated(false);
    setStaff([]);
    setActionMessage(null);
    setActionError(null);
  }

  async function handlePhotoFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setActionError(null);
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      setPhoto(dataUrl);
    } catch {
      setActionError("Could not process image. Please try another photo.");
    }
  }

  function resetForm() {
    setEditingId(null);
    setName("");
    setEmail("");
    setPhone("");
    setRole("");
    setStatus("Available");
    setActiveDays(5);
    setReferenceNote("");
    setPhoto("");
  }

  function startEdit(member: StaffMember) {
    setActionMessage(null);
    setActionError(null);
    setEditingId(member.id);
    setName(member.name);
    setEmail(member.email ?? "");
    setPhone(member.phone);
    setRole(member.role);
    setStatus(member.status ?? "Available");
    setActiveDays(member.activeDays ?? 5);
    setReferenceNote(member.referenceNote ?? "");
    setPhoto(member.photo ?? "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSubmitStaff(e: FormEvent) {
    e.preventDefault();
    setActionMessage(null);
    setActionError(null);
    setSubmitting(true);

    try {
      const isEditing = Boolean(editingId);
      const res = await fetch("/api/staff", {
        method: isEditing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isEditing
            ? {
                id: editingId,
                name,
                email,
                phone,
                role,
                status,
                activeDays,
                referenceNote,
                photo,
              }
            : {
                name,
                email,
                phone,
                role,
                status,
                activeDays,
                referenceNote,
                photo,
              }
        ),
      });
      const data = (await res.json()) as {
        member?: StaffMember;
        error?: string;
      };

      if (!res.ok || !data.member) {
        setActionError(
          data.error ||
            (isEditing
              ? "Could not update staff member."
              : "Could not add staff member.")
        );
        return;
      }

      if (isEditing) {
        setStaff((prev) =>
          prev.map((item) => (item.id === data.member!.id ? data.member! : item))
        );
        setActionMessage(`${data.member.name} has been updated.`);
      } else {
        setStaff((prev) => [...prev, data.member!]);
        setActionMessage(`${data.member.name} has been added as #${staff.length + 1}.`);
      }

      resetForm();
    } catch {
      setActionError(
        editingId
          ? "Network error while updating staff member."
          : "Network error while adding staff member."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusChange(member: StaffMember, nextStatus: StaffStatus) {
    setActionMessage(null);
    setActionError(null);

    try {
      const res = await fetch("/api/staff", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: member.id, status: nextStatus }),
      });
      const data = (await res.json()) as {
        member?: StaffMember;
        error?: string;
      };

      if (!res.ok || !data.member) {
        setActionError(data.error || "Could not update staff status.");
        return;
      }

      setStaff((prev) =>
        prev.map((item) => (item.id === data.member!.id ? data.member! : item))
      );
      setActionMessage(`${member.name} status set to ${nextStatus}.`);
    } catch {
      setActionError("Network error while updating staff status.");
    }
  }

  function updateSheetRow(
    id: string,
    patch: Partial<
      Pick<StaffMember, "email" | "phone" | "status" | "activeDays" | "referenceNote">
    >
  ) {
    setStaff((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
    setSheetDirty(true);
  }

  async function handleSaveSheet() {
    setActionMessage(null);
    setActionError(null);
    setSavingSheet(true);

    try {
      const res = await fetch("/api/staff", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sheetRows: staff.map((member) => ({
            id: member.id,
            email: member.email ?? "",
            phone: member.phone,
            status: member.status ?? "Available",
            activeDays: member.activeDays ?? 5,
            referenceNote: member.referenceNote ?? "",
          })),
        }),
      });
      const data = (await res.json()) as {
        staff?: StaffMember[];
        error?: string;
      };
      if (!res.ok || !data.staff) {
        setActionError(data.error || "Could not save spreadsheet changes.");
        return;
      }
      setStaff(data.staff);
      setSheetDirty(false);
      setActionMessage("Spreadsheet changes saved to database.");
    } catch {
      setActionError("Network error while saving spreadsheet.");
    } finally {
      setSavingSheet(false);
    }
  }

  async function handleSendStaffEmail(member: StaffMember) {
    setActionMessage(null);
    setActionError(null);
    setSendingEmailId(member.id);

    try {
      const res = await fetch("/api/staff/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: member.id,
          email: member.email ?? "",
          status: member.status ?? "Available",
          activeDays: member.activeDays ?? 5,
          referenceNote: member.referenceNote ?? "",
        }),
      });
      const data = (await res.json()) as {
        mode?: "sent" | "draft";
        to?: string;
        subject?: string;
        body?: string;
        mailtoUrl?: string;
        gmailComposeUrl?: string;
        error?: string;
      };

      if (!res.ok) {
        setActionError(data.error || "Could not send staff email.");
        return;
      }

      if (data.mode === "sent") {
        setActionMessage(`Email sent directly to ${data.to}.`);
      } else if (data.to && data.subject && data.body) {
        setCopiedEmail(false);
        setEmailDraft({
          to: data.to,
          subject: data.subject,
          body: data.body,
          gmailComposeUrl: data.gmailComposeUrl ?? "",
          mailtoUrl: data.mailtoUrl ?? "",
        });
      }
    } catch {
      setActionError("Network error while preparing email.");
    } finally {
      setSendingEmailId(null);
    }
  }

  function handleExportSpreadsheet() {
    const rowsToExport =
      statusFilter === "All"
        ? staff
        : staff.filter((m) => (m.status ?? "Available") === statusFilter);

    const header = [
      "No.",
      "Name",
      "Role",
      "Email",
      "Phone Number",
      "Status",
      "Active Days (Mon-Fri)",
      "Reference Letter / Note",
    ];
    const lines = [
      header.map(escapeCsvCell).join(","),
      ...rowsToExport.map((member) => {
        const position = staff.findIndex((m) => m.id === member.id) + 1;
        return [
          String(position),
          member.name,
          member.role,
          member.email ?? "",
          member.phone,
          member.status ?? "Available",
          String(member.activeDays ?? 5),
          member.referenceNote ?? "",
        ]
          .map(escapeCsvCell)
          .join(",");
      }),
    ];

    const csvContent = "\uFEFF" + lines.join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const suffix =
      statusFilter === "All"
        ? "all"
        : statusFilter.toLowerCase().replace(/\s+/g, "-");
    link.href = url;
    link.download = `brainwealth-staff-${suffix}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  async function handleMoveStaff(fromIndex: number, toIndex: number) {
    if (
      toIndex < 0 ||
      toIndex >= staff.length ||
      fromIndex === toIndex ||
      reordering
    ) {
      return;
    }

    setActionMessage(null);
    setActionError(null);
    const previous = staff;
    const next = [...staff];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    setStaff(next);
    setReordering(true);

    try {
      const res = await fetch("/api/staff", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedIds: next.map((item) => item.id) }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setStaff(previous);
        setActionError(data.error || "Could not update display order.");
        return;
      }
      const data = (await res.json()) as { staff?: StaffMember[] };
      if (data.staff) {
        setStaff(data.staff);
      }
      setActionMessage(`${moved.name} moved to position #${toIndex + 1}.`);
    } catch {
      setStaff(previous);
      setActionError("Network error while updating display order.");
    } finally {
      setReordering(false);
    }
  }

  async function handleRemoveStaff(id: string, memberName: string) {
    setActionMessage(null);
    setActionError(null);

    try {
      const res = await fetch(`/api/staff?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setActionError(data.error || "Could not remove staff member.");
        return;
      }
      setStaff((prev) => prev.filter((item) => item.id !== id));
      if (editingId === id) {
        resetForm();
      }
      setActionMessage(`${memberName} has been removed.`);
    } catch {
      setActionError("Network error while removing staff member.");
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-black text-white">
      {/* Header */}
      <header className="border-b border-white/15 bg-black">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="flex items-center gap-3 text-base font-bold tracking-tight text-white sm:text-lg"
          >
            <Image
              src="/logo.jpg"
              alt="Brainwealth Inventions"
              width={40}
              height={40}
              priority
              className="h-10 w-10 rounded-full object-cover"
            />
            <span>BrainwealthInventions</span>
          </Link>
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="text-sm text-neutral-300 transition-colors hover:text-white"
            >
              &larr; Back to Site
            </Link>
            {authenticated && (
              <button
                type="button"
                onClick={handleLogout}
                className="border border-white/30 px-4 py-1.5 text-sm font-medium text-white transition-colors hover:border-white hover:bg-white hover:text-black"
              >
                Sign Out
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        {checkingAuth ? (
          <p className="font-mono text-sm text-neutral-400">
            Verifying admin session...
          </p>
        ) : !authenticated ? (
          <div className="mx-auto max-w-md border border-white/20 bg-neutral-950 p-8">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-neutral-400">
              Restricted Access
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-white">
              Admin Sign In
            </h1>
            <p className="mt-2 text-sm text-neutral-400">
              Only authorized administrators can add or remove staff members.
            </p>

            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="admin-password"
                  className="block font-mono text-xs uppercase tracking-wider text-neutral-300"
                >
                  Admin Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="mt-2 w-full border border-white/25 bg-black px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:border-white focus:outline-none"
                />
              </div>

              {loginError && (
                <p className="border border-white/30 bg-white/10 px-3 py-2 text-xs text-white">
                  {loginError}
                </p>
              )}

              <button
                type="submit"
                disabled={loggingIn}
                className="w-full bg-white px-5 py-2.5 text-sm font-semibold text-black transition-colors hover:bg-neutral-200 disabled:opacity-50"
              >
                {loggingIn ? "Signing in..." : "Sign In"}
              </button>
            </form>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            {/* Add Staff Form */}
            <section className="lg:col-span-5">
              <div className="border border-white/20 bg-neutral-950 p-6 sm:p-8">
                <p className="font-mono text-xs uppercase tracking-[0.2em] text-neutral-400">
                  Admin Controls
                </p>
                <h1 className="mt-2 text-2xl font-bold tracking-tight text-white">
                  {editingId ? "Edit Staff Member" : "Add Staff Member"}
                </h1>

                <form onSubmit={handleSubmitStaff} className="mt-6 space-y-4">
                  <div>
                    <label
                      htmlFor="staff-name"
                      className="block font-mono text-xs uppercase tracking-wider text-neutral-300"
                    >
                      Full Name
                    </label>
                    <input
                      id="staff-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Ada Lovelace"
                      className="mt-1.5 w-full border border-white/25 bg-black px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:border-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="staff-email"
                      className="block font-mono text-xs uppercase tracking-wider text-neutral-300"
                    >
                      Staff Email (Optional)
                    </label>
                    <input
                      id="staff-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g. staff@brainwealthltd.com"
                      className="mt-1.5 w-full border border-white/25 bg-black px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:border-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="staff-phone"
                      className="block font-mono text-xs uppercase tracking-wider text-neutral-300"
                    >
                      Phone Number
                    </label>
                    <input
                      id="staff-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="e.g. +234 800 000 0000"
                      className="mt-1.5 w-full border border-white/25 bg-black px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:border-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="staff-role"
                      className="block font-mono text-xs uppercase tracking-wider text-neutral-300"
                    >
                      Role
                    </label>
                    <input
                      id="staff-role"
                      type="text"
                      required
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      placeholder="e.g. Lead AI Coach"
                      className="mt-1.5 w-full border border-white/25 bg-black px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:border-white focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="staff-status"
                        className="block font-mono text-xs uppercase tracking-wider text-neutral-300"
                      >
                        Availability Status
                      </label>
                      <select
                        id="staff-status"
                        value={status}
                        onChange={(e) => setStatus(e.target.value as StaffStatus)}
                        className="mt-1.5 w-full border border-white/25 bg-black px-3.5 py-2.5 text-sm text-white focus:border-white focus:outline-none"
                      >
                        {STAFF_STATUSES.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="staff-active-days"
                        className="block font-mono text-xs uppercase tracking-wider text-neutral-300"
                      >
                        Active Days (Mon&ndash;Fri)
                      </label>
                      <select
                        id="staff-active-days"
                        value={activeDays}
                        onChange={(e) => setActiveDays(Number(e.target.value))}
                        className="mt-1.5 w-full border border-white/25 bg-black px-3.5 py-2.5 text-sm text-white focus:border-white focus:outline-none"
                      >
                        {[5, 4, 3, 2, 1, 0].map((d) => (
                          <option key={d} value={d}>
                            {d} {d === 1 ? "day" : "days"}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="staff-ref-note"
                      className="block font-mono text-xs uppercase tracking-wider text-neutral-300"
                    >
                      Reference Letter / Leave Note (Optional)
                    </label>
                    <input
                      id="staff-ref-note"
                      type="text"
                      value={referenceNote}
                      onChange={(e) => setReferenceNote(e.target.value)}
                      placeholder="e.g. REF-2026-014 (Approved sick leave)"
                      className="mt-1.5 w-full border border-white/25 bg-black px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:border-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="staff-photo-file"
                      className="block font-mono text-xs uppercase tracking-wider text-neutral-300"
                    >
                      Staff Photo (Optional)
                    </label>
                    <input
                      id="staff-photo-file"
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoFileChange}
                      className="mt-1.5 block w-full border border-white/25 bg-black px-3 py-2 text-xs text-neutral-300 file:mr-3 file:border-0 file:bg-white file:px-3 file:py-1 file:font-mono file:text-xs file:font-semibold file:text-black hover:file:bg-neutral-200"
                    />
                    <input
                      type="url"
                      value={photo.startsWith("data:") ? "" : photo}
                      onChange={(e) => setPhoto(e.target.value)}
                      placeholder="Or paste image URL (https://...)"
                      className="mt-2 w-full border border-white/25 bg-black px-3.5 py-2 text-xs text-white placeholder:text-neutral-600 focus:border-white focus:outline-none"
                    />
                    {photo && (
                      <div className="mt-3 flex items-center gap-4 border border-white/20 bg-black p-2.5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={photo}
                          alt="Preview"
                          className="max-h-20 w-auto border border-white/20 object-contain"
                        />
                        <button
                          type="button"
                          onClick={() => setPhoto("")}
                          className="border border-white/30 px-3 py-1 font-mono text-xs text-white hover:border-white hover:bg-white hover:text-black"
                        >
                          Clear Photo
                        </button>
                      </div>
                    )}
                  </div>

                  {actionError && (
                    <p className="border border-white/30 bg-white/10 px-3 py-2 text-xs text-white">
                      {actionError}
                    </p>
                  )}
                  {actionMessage && (
                    <p className="border border-white bg-white px-3 py-2 text-xs font-medium text-black">
                      {actionMessage}
                    </p>
                  )}

                  <div className="flex gap-3">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex-1 bg-white px-5 py-2.5 text-sm font-semibold text-black transition-colors hover:bg-neutral-200 disabled:opacity-50"
                    >
                      {submitting
                        ? editingId
                          ? "Saving..."
                          : "Adding..."
                        : editingId
                          ? "Save Changes"
                          : "Add Staff Member"}
                    </button>
                    {editingId && (
                      <button
                        type="button"
                        onClick={resetForm}
                        className="border border-white/30 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:border-white"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
              </div>
            </section>

            {/* Current Staff List */}
            <section className="lg:col-span-7">
              <div className="mb-6 flex flex-col justify-between gap-4 border-b border-white/15 pb-4 sm:flex-row sm:items-center">
                <h2 className="text-xl font-bold tracking-tight text-white">
                  Current Staff ({staff.length})
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Filter staff by status"
                    value={statusFilter}
                    onChange={(e) =>
                      setStatusFilter(e.target.value as "All" | StaffStatus)
                    }
                    className="border border-white/30 bg-black px-3 py-1.5 font-mono text-xs text-white focus:border-white focus:outline-none"
                  >
                    <option value="All">All Statuses</option>
                    {STAFF_STATUSES.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleExportSpreadsheet}
                    disabled={staff.length === 0}
                    className="border border-white bg-white px-4 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-black transition-colors hover:bg-neutral-200 disabled:opacity-40"
                  >
                    Download Excel
                  </button>
                </div>
              </div>

              {loadingStaff ? (
                <p className="font-mono text-sm text-neutral-400">
                  Loading staff...
                </p>
              ) : staff.length === 0 ? (
                <div className="border border-white/15 bg-neutral-950 p-8 text-center text-sm text-neutral-400">
                  No staff members yet. Use the form to add your first team
                  member.
                </div>
              ) : (
                <div className="space-y-4">
                  {staff.map((member, index) => (
                    <div
                      key={member.id}
                      className="flex flex-col justify-between gap-4 border border-white/20 bg-neutral-950 p-6 sm:flex-row sm:items-start"
                    >
                      <div className="flex items-start gap-4">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center border border-white/30 font-mono text-xs font-semibold text-white">
                          {index + 1}
                        </span>
                        {member.photo && (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={member.photo}
                            alt={member.name}
                            className="h-20 w-auto max-w-24 shrink-0 border border-white/25 bg-black object-contain"
                          />
                        )}
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-3">
                            <h3 className="text-lg font-semibold text-white">
                              {member.name}
                            </h3>
                            <span className="border border-white bg-white px-2 py-0.5 font-mono text-xs uppercase text-black">
                              {member.role}
                            </span>
                          </div>
                          <p className="font-mono text-xs text-neutral-400">
                            {member.phone}
                          </p>
                          <div className="pt-1">
                            <select
                              aria-label={`Availability status for ${member.name}`}
                              value={member.status ?? "Available"}
                              onChange={(e) =>
                                handleStatusChange(
                                  member,
                                  e.target.value as StaffStatus
                                )
                              }
                              className="border border-white/30 bg-black px-2.5 py-1 font-mono text-xs text-white focus:border-white focus:outline-none"
                            >
                              {STAFF_STATUSES.map((option) => (
                                <option key={option} value={option}>
                                  {option}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap shrink-0 items-center gap-2 self-start">
                        <select
                          aria-label={`Position for ${member.name}`}
                          value={index}
                          disabled={reordering}
                          onChange={(e) =>
                            handleMoveStaff(index, Number(e.target.value))
                          }
                          className="border border-white/40 bg-black px-2 py-1.5 font-mono text-xs text-white focus:border-white focus:outline-none disabled:opacity-40"
                        >
                          {staff.map((_, pos) => (
                            <option key={pos} value={pos}>
                              #{pos + 1}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => handleMoveStaff(index, index - 1)}
                          disabled={index === 0 || reordering}
                          title="Move up"
                          className="border border-white/40 px-2.5 py-1.5 font-mono text-xs text-white transition-colors hover:border-white hover:bg-white hover:text-black disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-white"
                        >
                          &uarr;
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveStaff(index, index + 1)}
                          disabled={index === staff.length - 1 || reordering}
                          title="Move down"
                          className="border border-white/40 px-2.5 py-1.5 font-mono text-xs text-white transition-colors hover:border-white hover:bg-white hover:text-black disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-white"
                        >
                          &darr;
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(member)}
                          className="border border-white/40 px-4 py-1.5 font-mono text-xs uppercase tracking-wider text-white transition-colors hover:border-white hover:bg-white hover:text-black"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleRemoveStaff(member.id, member.name)
                          }
                          className="border border-white/40 px-4 py-1.5 font-mono text-xs uppercase tracking-wider text-white transition-colors hover:border-white hover:bg-white hover:text-black"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Editable Staff Attendance & Leave Spreadsheet */}
            {staff.length > 0 && (
              <section className="lg:col-span-12 border border-white/20 bg-neutral-950 p-6 sm:p-8">
                <div className="mb-6 flex flex-col justify-between gap-4 border-b border-white/15 pb-4 sm:flex-row sm:items-center">
                  <div>
                    <p className="font-mono text-xs uppercase tracking-[0.2em] text-neutral-400">
                      Editable Before Export
                    </p>
                    <h2 className="mt-1 text-xl font-bold tracking-tight text-white">
                      Staff Attendance &amp; Leave Spreadsheet (Mon&ndash;Fri)
                    </h2>
                    <p className="mt-1 text-xs text-neutral-400">
                      Phone numbers and emails stay matched with the staff
                      database. Edit active days, status, or reference letters
                      below, save to database, send email notices, or export to
                      Excel.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSaveSheet}
                      disabled={!sheetDirty || savingSheet}
                      className="border border-white/40 px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:border-white hover:bg-white hover:text-black disabled:opacity-40"
                    >
                      {savingSheet
                        ? "Saving..."
                        : sheetDirty
                          ? "Save Sheet Changes"
                          : "Saved"}
                    </button>
                    <button
                      type="button"
                      onClick={handleExportSpreadsheet}
                      className="border border-white bg-white px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-black transition-colors hover:bg-neutral-200"
                    >
                      Download Excel
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[940px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/20 font-mono uppercase tracking-wider text-neutral-400">
                        <th className="py-3 pr-3">#</th>
                        <th className="py-3 pr-3">Name</th>
                        <th className="py-3 pr-3">Role</th>
                        <th className="py-3 pr-3">Email</th>
                        <th className="py-3 pr-3">Phone Number</th>
                        <th className="py-3 pr-3">Status</th>
                        <th className="py-3 pr-3">Mon&ndash;Fri Days</th>
                        <th className="py-3 pr-3">Reference Letter / Note</th>
                        <th className="py-3">Notify</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {(statusFilter === "All"
                        ? staff
                        : staff.filter(
                            (m) => (m.status ?? "Available") === statusFilter
                          )
                      ).map((member) => {
                        const position =
                          staff.findIndex((m) => m.id === member.id) + 1;
                        return (
                          <tr key={member.id} className="align-middle">
                            <td className="py-3 pr-3 font-mono text-neutral-400">
                              {position}
                            </td>
                            <td className="py-3 pr-3 font-semibold text-white">
                              {member.name}
                            </td>
                            <td className="py-3 pr-3 text-neutral-300">
                              {member.role}
                            </td>
                            <td className="py-3 pr-3">
                              <input
                                type="email"
                                aria-label={`Email for ${member.name}`}
                                value={member.email ?? ""}
                                onChange={(e) =>
                                  updateSheetRow(member.id, {
                                    email: e.target.value,
                                  })
                                }
                                placeholder="staff@email.com"
                                className="w-44 border border-white/20 bg-black px-2 py-1.5 font-mono text-xs text-white placeholder:text-neutral-600 focus:border-white focus:outline-none"
                              />
                            </td>
                            <td className="py-3 pr-3">
                              <input
                                type="tel"
                                aria-label={`Phone for ${member.name}`}
                                value={member.phone}
                                onChange={(e) =>
                                  updateSheetRow(member.id, {
                                    phone: e.target.value,
                                  })
                                }
                                className="w-36 border border-white/20 bg-black px-2 py-1.5 font-mono text-xs text-white focus:border-white focus:outline-none"
                              />
                            </td>
                            <td className="py-3 pr-3">
                              <select
                                aria-label={`Sheet status for ${member.name}`}
                                value={member.status ?? "Available"}
                                onChange={(e) =>
                                  updateSheetRow(member.id, {
                                    status: e.target.value as StaffStatus,
                                  })
                                }
                                className="border border-white/20 bg-black px-2 py-1.5 font-mono text-xs text-white focus:border-white focus:outline-none"
                              >
                                {STAFF_STATUSES.map((option) => (
                                  <option key={option} value={option}>
                                    {option}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="py-3 pr-3">
                              <select
                                aria-label={`Active days for ${member.name}`}
                                value={member.activeDays ?? 5}
                                onChange={(e) =>
                                  updateSheetRow(member.id, {
                                    activeDays: Number(e.target.value),
                                  })
                                }
                                className="border border-white/20 bg-black px-2 py-1.5 font-mono text-xs text-white focus:border-white focus:outline-none"
                              >
                                {[5, 4, 3, 2, 1, 0].map((d) => (
                                  <option key={d} value={d}>
                                    {d} / 5
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="py-3 pr-3">
                              <input
                                type="text"
                                aria-label={`Reference note for ${member.name}`}
                                value={member.referenceNote ?? ""}
                                onChange={(e) =>
                                  updateSheetRow(member.id, {
                                    referenceNote: e.target.value,
                                  })
                                }
                                placeholder="Letter ref / leave or sick note..."
                                className="w-full min-w-[190px] border border-white/20 bg-black px-2.5 py-1.5 text-xs text-white placeholder:text-neutral-600 focus:border-white focus:outline-none"
                              />
                            </td>
                            <td className="py-3">
                              <button
                                type="button"
                                onClick={() => handleSendStaffEmail(member)}
                                disabled={
                                  !member.email || sendingEmailId === member.id
                                }
                                title={
                                  member.email
                                    ? `Send notice to ${member.email}`
                                    : "Add staff email first"
                                }
                                className="border border-white/40 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-white transition-colors hover:border-white hover:bg-white hover:text-black disabled:opacity-30"
                              >
                                {sendingEmailId === member.id
                                  ? "Sending..."
                                  : "Send Email"}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      {emailDraft && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-lg border border-white/30 bg-neutral-950 p-6 text-white">
            <div className="flex items-start justify-between gap-4 border-b border-white/15 pb-4">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-neutral-400">
                  Staff Email Notice
                </p>
                <h3 className="mt-1 text-lg font-bold">
                  Send to {emailDraft.to}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEmailDraft(null)}
                className="border border-white/30 px-2.5 py-1 font-mono text-xs text-white hover:border-white hover:bg-white hover:text-black"
              >
                Close
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div>
                <span className="font-mono uppercase tracking-wider text-neutral-400">
                  Subject
                </span>
                <p className="mt-1 border border-white/15 bg-black p-2.5 text-white">
                  {emailDraft.subject}
                </p>
              </div>
              <div>
                <span className="font-mono uppercase tracking-wider text-neutral-400">
                  Message
                </span>
                <pre className="mt-1 whitespace-pre-wrap border border-white/15 bg-black p-3 font-sans text-xs leading-relaxed text-neutral-200">
                  {emailDraft.body}
                </pre>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <a
                href={emailDraft.gmailComposeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-white px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-black hover:bg-neutral-200"
              >
                Open in Gmail
              </a>
              <a
                href={emailDraft.mailtoUrl}
                className="border border-white/40 px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-white hover:border-white hover:bg-white hover:text-black"
              >
                Open Mail App
              </a>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(
                    `To: ${emailDraft.to}\nSubject: ${emailDraft.subject}\n\n${emailDraft.body}`
                  );
                  setCopiedEmail(true);
                }}
                className="border border-white/40 px-4 py-2 font-mono text-xs uppercase tracking-wider text-white hover:border-white"
              >
                {copiedEmail ? "Copied!" : "Copy Message"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
