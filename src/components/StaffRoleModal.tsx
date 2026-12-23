"use client";

import { useEffect } from "react";
import { Briefcase, CheckCircle2, User, X } from "lucide-react";
import { StaffMember } from "@/lib/types";
import StaffAvatar from "./StaffAvatar";

interface StaffRoleModalProps {
  member: StaffMember | null;
  onClose: () => void;
}

export default function StaffRoleModal({
  member,
  onClose,
}: StaffRoleModalProps) {
  useEffect(() => {
    if (!member) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [member, onClose]);

  if (!member) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="staff-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white shadow-2xl ring-1 ring-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top gradient banner */}
        <div className="h-24 sm:h-28 bg-gradient-to-r from-slate-900 via-indigo-950 to-indigo-900 relative">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close staff profile"
            className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25 focus:outline-none focus:ring-2 focus:ring-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-6 pb-8 sm:px-8">
          {/* Avatar & identity */}
          <div className="-mt-14 sm:-mt-16 flex flex-col sm:flex-row sm:items-end gap-4 sm:gap-6">
            <StaffAvatar
              name={member.name}
              photoUrl={member.photoUrl}
              size="xl"
              className="ring-4 ring-white"
            />
            <div className="pb-1">
              <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200">
                {member.department}
              </span>
              <h2
                id="staff-modal-title"
                className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900"
              >
                {member.name}
              </h2>
              <p className="mt-0.5 inline-flex items-center gap-1.5 text-sm sm:text-base font-medium text-indigo-600">
                <Briefcase className="h-4 w-4 shrink-0" />
                {member.role}
              </p>
            </div>
          </div>

          {/* Biography */}
          <div className="mt-7 space-y-6">
            <section className="rounded-2xl bg-slate-50 p-5 ring-1 ring-slate-200/70">
              <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                <User className="h-4 w-4 text-indigo-600" />
                Biography
              </h3>
              <p className="mt-2.5 text-sm sm:text-base leading-relaxed text-slate-700 whitespace-pre-line">
                {member.biography}
              </p>
            </section>

            {/* What they do in the company */}
            <section>
              <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                <Briefcase className="h-4 w-4 text-amber-600" />
                What They Do at BrainwealthInvention
              </h3>
              {member.responsibilities.length > 0 ? (
                <ul className="mt-3 space-y-2.5">
                  {member.responsibilities.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-3 text-sm sm:text-base text-slate-700 shadow-xs"
                    >
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-slate-500 italic">
                  Role responsibilities will be updated soon.
                </p>
              )}
            </section>
          </div>

          <div className="mt-8 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            >
              Close Profile
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
