"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Briefcase, Search, Sparkles, Users } from "lucide-react";
import { StaffMember } from "@/lib/types";
import StaffAvatar from "./StaffAvatar";
import StaffRoleModal from "./StaffRoleModal";

interface StaffDirectoryProps {
  initialStaff: StaffMember[];
}

export default function StaffDirectory({ initialStaff }: StaffDirectoryProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDept, setSelectedDept] = useState("All");
  const [selectedMember, setSelectedMember] = useState<StaffMember | null>(
    null
  );

  const departments = useMemo(() => {
    const depts = Array.from(
      new Set(initialStaff.map((s) => s.department).filter(Boolean))
    );
    return ["All", ...depts];
  }, [initialStaff]);

  const filteredStaff = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return initialStaff.filter((member) => {
      const matchesDept =
        selectedDept === "All" || member.department === selectedDept;
      if (!matchesDept) return false;
      if (!q) return true;
      return (
        member.name.toLowerCase().includes(q) ||
        member.role.toLowerCase().includes(q) ||
        member.department.toLowerCase().includes(q) ||
        member.biography.toLowerCase().includes(q)
      );
    });
  }, [initialStaff, searchQuery, selectedDept]);

  return (
    <>
      {/* Hero Header */}
      <header className="relative overflow-hidden bg-slate-950 text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-indigo-600/30 via-slate-950 to-slate-950"
        />
        <div className="relative mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3.5 py-1 text-xs font-semibold tracking-wide text-indigo-200">
                <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                <span>BrainwealthInvention Team Directory</span>
              </div>
              <h1 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
                Meet the Minds Behind{" "}
                <span className="bg-gradient-to-r from-indigo-300 via-white to-amber-200 bg-clip-text text-transparent">
                  BrainwealthInvention
                </span>
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
                Explore our team profiles below. Click on any staff
                member&apos;s role to read their biography and learn what they
                do in the company.
              </p>
            </div>

            <div className="inline-flex items-center gap-3 self-start rounded-2xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur-sm md:self-auto">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xl font-bold leading-none text-white">
                  {initialStaff.length}
                </p>
                <p className="mt-1 text-xs text-slate-300">Team Members</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {/* Search & Department Filter */}
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name or role..."
              aria-label="Search staff by name or role"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Filter by department"
          >
            {departments.map((dept) => {
              const active = selectedDept === dept;
              return (
                <button
                  key={dept}
                  type="button"
                  onClick={() => setSelectedDept(dept)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-slate-900 text-white shadow-xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900"
                  }`}
                >
                  {dept}
                </button>
              );
            })}
          </div>
        </div>

        {/* Staff Grid */}
        {filteredStaff.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <Users className="mx-auto h-10 w-10 text-slate-300" />
            <h2 className="mt-3 text-lg font-semibold text-slate-900">
              No matching staff found
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Try clearing your search or selecting a different department.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredStaff.map((member) => (
              <article
                key={member.id}
                className="group flex flex-col rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs transition duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-lg"
              >
                <div className="flex items-start gap-4">
                  <StaffAvatar
                    name={member.name}
                    photoUrl={member.photoUrl}
                    size="lg"
                  />
                  <div className="min-w-0 flex-1">
                    <span className="inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                      {member.department}
                    </span>
                    <h2 className="mt-1.5 truncate text-lg font-bold text-slate-900">
                      {member.name}
                    </h2>
                  </div>
                </div>

                {/* Clickable Role Button */}
                <button
                  type="button"
                  onClick={() => setSelectedMember(member)}
                  className="mt-4 flex w-full items-center justify-between gap-2 rounded-2xl border border-indigo-200/80 bg-indigo-50/70 px-4 py-2.5 text-left transition hover:border-indigo-400 hover:bg-indigo-100/80 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <span className="flex min-w-0 items-center gap-2 text-sm font-semibold text-indigo-800">
                    <Briefcase className="h-4 w-4 shrink-0 text-indigo-600" />
                    <span className="truncate">{member.role}</span>
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-indigo-600 transition group-hover:translate-x-0.5">
                    Bio
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </button>

                {/* Short Bio Preview */}
                <p className="mt-4 line-clamp-3 flex-1 text-sm leading-relaxed text-slate-600">
                  {member.biography}
                </p>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
                  <span>
                    {member.responsibilities.length} key{" "}
                    {member.responsibilities.length === 1
                      ? "responsibility"
                      : "responsibilities"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedMember(member)}
                    className="font-semibold text-slate-600 hover:text-indigo-600 transition"
                  >
                    Read role details &rarr;
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      <StaffRoleModal
        member={selectedMember}
        onClose={() => setSelectedMember(null)}
      />
    </>
  );
}
