const capabilities = [
  {
    index: "01",
    title: "AI Systems & Agents",
    description:
      "Production LLM workflows, retrieval pipelines, and domain-specific automation built for reliability and measurable ROI.",
  },
  {
    index: "02",
    title: "Custom Software",
    description:
      "Full-stack web applications, APIs, and internal platforms engineered with clean architecture and long-term maintainability.",
  },
  {
    index: "03",
    title: "Technical Advisory",
    description:
      "Architecture reviews, AI readiness assessments, and hands-on engineering leadership for growing product teams.",
  },
];

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b border-[#e4e4e7]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
          <a
            href="#"
            className="text-sm font-semibold tracking-tight text-[#111111]"
          >
            Brainwealth Inventions
          </a>
          <nav className="flex items-center gap-6 text-sm text-[#52525b]">
            <a
              href="#capabilities"
              className="transition-colors hover:text-[#111111]"
            >
              Capabilities
            </a>
            <a
              href="#approach"
              className="transition-colors hover:text-[#111111]"
            >
              Approach
            </a>
            <a
              href="#contact"
              className="font-medium text-[#111111] transition-opacity hover:opacity-70"
            >
              Contact
            </a>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="border-b border-[#e4e4e7]">
          <div className="mx-auto max-w-5xl px-6 py-24 sm:py-32">
            <p className="mb-6 font-mono text-xs uppercase tracking-[0.16em] text-[#52525b]">
              AI &amp; Software Consulting
            </p>
            <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-[#111111] sm:text-5xl sm:leading-[1.12]">
              Applied AI and software systems, engineered for clarity.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-[#52525b] sm:text-lg">
              Brainwealth Inventions partners with teams to design, build, and
              ship practical software and intelligent workflows without
              unnecessary complexity.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <a
                href="#contact"
                className="inline-flex items-center justify-center bg-[#111111] px-5 py-2.5 text-sm font-medium text-[#fafaf9] transition-opacity hover:opacity-85"
              >
                Start a conversation
              </a>
              <a
                href="#capabilities"
                className="inline-flex items-center justify-center border border-[#e4e4e7] bg-white px-5 py-2.5 text-sm font-medium text-[#111111] transition-colors hover:border-[#111111]"
              >
                View capabilities
              </a>
            </div>
          </div>
        </section>

        {/* Capabilities */}
        <section id="capabilities" className="border-b border-[#e4e4e7]">
          <div className="mx-auto max-w-5xl px-6 py-20">
            <div className="mb-12 flex items-baseline justify-between">
              <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-[#52525b]">
                Capabilities
              </h2>
              <span className="font-mono text-xs text-[#52525b]">01 — 03</span>
            </div>
            <div className="grid grid-cols-1 gap-px bg-[#e4e4e7] border border-[#e4e4e7] md:grid-cols-3">
              {capabilities.map((item) => (
                <div key={item.index} className="bg-[#fafaf9] p-8">
                  <span className="font-mono text-xs text-[#52525b]">
                    {item.index}
                  </span>
                  <h3 className="mt-4 text-lg font-semibold tracking-tight text-[#111111]">
                    {item.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#52525b]">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Approach */}
        <section id="approach" className="border-b border-[#e4e4e7]">
          <div className="mx-auto grid max-w-5xl grid-cols-1 gap-8 px-6 py-20 md:grid-cols-12">
            <div className="md:col-span-4">
              <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-[#52525b]">
                Approach
              </h2>
            </div>
            <div className="space-y-4 md:col-span-8">
              <p className="text-lg font-medium leading-relaxed text-[#111111]">
                We focus on durable engineering over hype. Every engagement
                starts with the actual bottleneck and ends with working,
                maintainable software in production.
              </p>
              <p className="text-sm leading-relaxed text-[#52525b]">
                Whether integrating language models into existing operations or
                building a new product from zero, we work directly with your
                team in tight, transparent iterations.
              </p>
            </div>
          </div>
        </section>

        {/* Contact */}
        <section id="contact">
          <div className="mx-auto grid max-w-5xl grid-cols-1 gap-8 px-6 py-20 md:grid-cols-12">
            <div className="md:col-span-4">
              <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-[#52525b]">
                Contact
              </h2>
            </div>
            <div className="md:col-span-8">
              <p className="text-lg font-medium text-[#111111]">
                Have a project or technical challenge in mind?
              </p>
              <p className="mt-2 text-sm text-[#52525b]">
                Reach out directly and we will respond within one business day.
              </p>
              <a
                href="mailto:hello@brainwealthinventions.com"
                className="mt-6 inline-block border-b border-[#111111] pb-0.5 font-mono text-sm text-[#111111] transition-opacity hover:opacity-70"
              >
                hello@brainwealthinventions.com
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#e4e4e7]">
        <div className="mx-auto flex max-w-5xl flex-col justify-between gap-2 px-6 py-6 text-xs text-[#52525b] sm:flex-row sm:items-center">
          <span>Brainwealth Inventions</span>
          <span className="font-mono">
            &copy; {new Date().getFullYear()} All rights reserved.
          </span>
        </div>
      </footer>
    </div>
  );
}
