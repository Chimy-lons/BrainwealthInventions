import Image from "next/image";
import Link from "next/link";
import StaffDirectory from "@/components/StaffDirectory";

export default function Home() {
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
          <nav className="flex items-center gap-5 text-sm sm:gap-7">
            <a
              href="#about"
              className="text-neutral-300 transition-colors hover:text-white"
            >
              About
            </a>
            <a
              href="#staff"
              className="text-neutral-300 transition-colors hover:text-white"
            >
              Staff
            </a>
            <Link
              href="/admin"
              className="border border-white bg-white px-4 py-1.5 font-medium text-black transition-colors hover:bg-neutral-200"
            >
              Admin Portal
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero / Company Write-up (Black) */}
        <section id="about" className="border-b border-white/15 bg-black">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-neutral-400">
              BrainwealthInventions &bull; Tech Coaching
            </p>
            <h1 className="mt-5 max-w-3xl text-3xl font-bold tracking-tight text-white sm:text-5xl sm:leading-[1.1]">
              Real-world AI and technology skills that create income, careers,
              and innovation.
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-relaxed text-neutral-300 sm:text-lg">
              Brainwealth Tech Coaching is driving an innovative transformation
              in online learning for industries, professionals, and young
              learners. We provide structured, step-by-step coaching designed to
              build real-world, productive skills in AI and technology: skills
              that create income, careers, and innovation.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <a
                href="#staff"
                className="inline-flex items-center justify-center bg-white px-6 py-3 text-sm font-semibold text-black transition-colors hover:bg-neutral-200"
              >
                Meet Our Staff
              </a>
              <Link
                href="/admin"
                className="inline-flex items-center justify-center border border-white/30 px-6 py-3 text-sm font-semibold text-white transition-colors hover:border-white"
              >
                Admin Login
              </Link>
            </div>
          </div>
        </section>

        {/* Staff Directory (White) */}
        <section id="staff" className="bg-white text-black">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
            <div className="mb-12 flex flex-col justify-between gap-4 border-b border-black/15 pb-6 sm:flex-row sm:items-end">
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.2em] text-neutral-500">
                  Team Directory
                </p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-black sm:text-3xl">
                  Our Staff
                </h2>
              </div>
              <Link
                href="/admin"
                className="self-start border border-black px-4 py-2 text-xs font-semibold uppercase tracking-wider text-black transition-colors hover:bg-black hover:text-white sm:self-auto"
              >
                Manage Staff (Admin)
              </Link>
            </div>

            <StaffDirectory />
          </div>
        </section>
      </main>

      {/* Footer (Black) */}
      <footer className="border-t border-white/15 bg-black text-white">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 text-sm sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Image
              src="/logo.jpg"
              alt="Brainwealth Inventions"
              width={36}
              height={36}
              className="h-9 w-9 rounded-full object-cover"
            />
            <div>
              <p className="font-semibold text-white">BrainwealthInventions</p>
              <p className="mt-0.5 text-xs text-neutral-400">
                &copy; 2026 BrainwealthInventions. All rights reserved.
              </p>
            </div>
          </div>
          <a
            href="https://brainwealthltd.com"
            target="_blank"
            rel="noopener noreferrer"
            className="border border-white/30 px-4 py-2 font-mono text-xs text-white transition-colors hover:border-white hover:bg-white hover:text-black"
          >
            brainwealthltd.com
          </a>
        </div>
      </footer>
    </div>
  );
}
