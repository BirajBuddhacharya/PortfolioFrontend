import Link from "next/link";

const mono = "var(--font-jetbrains-mono), monospace";
const heading = "var(--font-space-grotesk), sans-serif";

export function NotFoundView({ withHeader = false }: { withHeader?: boolean }) {
  return (
    <div
      style={{
        background: "var(--bg)",
        color: "var(--text)",
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {withHeader && (
        <header className="max-w-[1180px] w-full mx-auto px-7 pt-[34px]">
          <Link
            href="/"
            className="text-[15px] font-semibold"
            style={{ fontFamily: heading, letterSpacing: "-0.03em" }}
          >
            Biraj Buddhacharya<span style={{ color: "var(--accent-coral)" }}>.</span>
          </Link>
        </header>
      )}

      <main className="flex-1 flex flex-col justify-center max-w-[1180px] w-full mx-auto px-7 py-[80px]">
        <h1
          className="relative m-0 max-w-[16ch] select-none"
          style={{
            fontFamily: heading,
            fontSize: "clamp(80px, 6.4vw, 108px)",
            lineHeight: 1,
            letterSpacing: "-0.04em",
            fontWeight: 600,
          }}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-45"
            style={{ color: "#FF6B6B", transform: "translate(-2px, 0)" }}
          >
            404
          </span>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-35"
            style={{ color: "#38BDF8", transform: "translate(2px, 0)" }}
          >
            404
          </span>
          <span className="relative">404</span>
        </h1>
        <p
          className="mt-[22px] mb-0 max-w-[52ch] text-[16px] leading-[1.7]"
          style={{ color: "var(--dim)" }}
        >
          This page doesn&apos;t exist or was moved.
        </p>

        <div className="flex flex-wrap gap-[10px] mt-[34px]">
          <Link
            href="/"
            className="px-5 py-[12px] rounded-[10px] text-[12.5px] font-semibold"
            style={{
              background: "var(--accent-coral)",
              color: "var(--accent-coral-fg)",
              fontFamily: mono,
            }}
          >
            Home
          </Link>
          <Link
            href="/projects"
            className="px-5 py-[12px] rounded-[10px] text-[12.5px] border border-[var(--border-strong)]"
            style={{ color: "var(--text)", fontFamily: mono }}
          >
            Back to work
          </Link>
          <Link
            href="/contact"
            className="px-5 py-[12px] rounded-[10px] text-[12.5px] border border-[var(--border-strong)]"
            style={{ color: "var(--text)", fontFamily: mono }}
          >
            Contact
          </Link>
        </div>
      </main>
    </div>
  );
}
