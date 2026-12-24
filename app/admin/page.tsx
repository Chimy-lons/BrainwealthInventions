"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import type { StaffMember } from "@/lib/staff-store";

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
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("");
  const [photo, setPhoto] = useState("");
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
    setPhone("");
    setRole("");
    setPhoto("");
  }

  function startEdit(member: StaffMember) {
    setActionMessage(null);
    setActionError(null);
    setEditingId(member.id);
    setName(member.name);
    setPhone(member.phone);
    setRole(member.role);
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
            ? { id: editingId, name, phone, role, photo }
            : { name, phone, role, photo }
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
              <div className="mb-6 flex items-baseline justify-between border-b border-white/15 pb-4">
                <h2 className="text-xl font-bold tracking-tight text-white">
                  Current Staff ({staff.length})
                </h2>
                <span className="font-mono text-xs text-neutral-400">
                  Admin View
                </span>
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
          </div>
        )}
      </main>
    </div>
  );
}
