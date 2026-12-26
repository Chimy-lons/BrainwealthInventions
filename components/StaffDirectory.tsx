"use client";

import { useEffect, useState } from "react";
import type { StaffMember } from "@/lib/staff-store";

export default function StaffDirectory() {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadStaff() {
      try {
        const res = await fetch("/api/staff", { cache: "no-store" });
        if (!res.ok) {
          throw new Error("Failed to load staff");
        }
        const data = (await res.json()) as { staff?: StaffMember[] };
        if (active) {
          setStaff(data.staff ?? []);
        }
      } catch {
        if (active) {
          setError("Unable to load staff directory right now.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    loadStaff();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-48 animate-pulse border border-black/15 bg-neutral-100 p-6"
          />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="border border-black bg-neutral-100 p-6 text-sm text-black">
        {error}
      </div>
    );
  }

  if (staff.length === 0) {
    return (
      <div className="border border-black/20 bg-neutral-50 p-10 text-center">
        <p className="text-base font-medium text-black">
          No staff members have been added yet.
        </p>
        <p className="mt-2 text-sm text-neutral-600">
          Authorized administrators can add and manage team members from the
          Admin Portal.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {staff.map((member) => {
        const initials = member.name
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 2)
          .map((part) => part[0]?.toUpperCase() ?? "")
          .join("");

        return (
          <article
            key={member.id}
            className="flex flex-col justify-between border border-black bg-white transition-colors hover:bg-neutral-50"
          >
            <div>
              {member.photo ? (
                <div className="w-full border-b border-black bg-neutral-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={member.photo}
                    alt={member.name}
                    className="block h-auto w-full"
                  />
                </div>
              ) : (
                <div className="flex aspect-[4/3] w-full items-center justify-center border-b border-black bg-black text-white">
                  <span className="font-mono text-2xl font-bold tracking-widest">
                    {initials || "BW"}
                  </span>
                </div>
              )}

              <div className="p-6 pb-0">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="text-xl font-semibold tracking-tight text-black">
                    {member.name}
                  </h3>
                  <span className="border border-black bg-black px-2.5 py-0.5 font-mono text-xs uppercase tracking-wider text-white">
                    {member.role}
                  </span>
                </div>
                {member.referenceNote && (
                  <div className="mt-4 border-l-2 border-black bg-neutral-50 px-3 py-2">
                    <span className="block font-mono text-[10px] uppercase tracking-wider text-neutral-500">
                      Leave / Notice Message
                    </span>
                    <p className="mt-1 text-xs leading-relaxed text-black">
                      {member.referenceNote}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="m-6 mt-6 flex items-end justify-between gap-4 border-t border-black/15 pt-4">
              <div>
                <span className="block font-mono text-[11px] uppercase tracking-wider text-neutral-500">
                  Phone
                </span>
                <a
                  href={`tel:${member.phone.replace(/\s+/g, "")}`}
                  className="mt-1 inline-block font-mono text-sm font-medium text-black underline-offset-4 hover:underline"
                >
                  {member.phone}
                </a>
              </div>
              <span className="border border-black/30 px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-wider text-black">
                {member.status ?? "Available"}
              </span>
            </div>
          </article>
        );
      })}
    </div>
  );
}
