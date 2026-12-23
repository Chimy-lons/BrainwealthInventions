import Link from "next/link";
import { ExternalLink, Globe, ShieldCheck } from "lucide-react";

const WEBSITE_URL =
  process.env.NEXT_PUBLIC_COMPANY_WEBSITE || "https://brainwealthinvention.com";

export default function Footer() {
  const displayUrl = WEBSITE_URL.replace(/^https?:\/\//, "").replace(/\/$/, "");

  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6 lg:px-8">
        <div className="flex flex-col items-center gap-1 sm:items-start">
          <p className="text-sm font-semibold text-slate-900">
            BrainwealthInvention
          </p>
          <p className="text-xs text-slate-500">
            &copy; {new Date().getFullYear()} BrainwealthInvention. All rights
            reserved.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
          <a
            href={WEBSITE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-medium text-indigo-700 transition hover:bg-indigo-100 hover:border-indigo-300"
          >
            <Globe className="h-4 w-4" />
            <span>{displayUrl}</span>
            <ExternalLink className="h-3.5 w-3.5 opacity-75" />
          </a>

          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition hover:text-slate-700"
            title="Admin access only"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Admin</span>
          </Link>
        </div>
      </div>
    </footer>
  );
}
