export default function Slide4System() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-paper">
      <div className="absolute left-[7vw] top-[9vh] flex items-center gap-[1vw]">
        <div className="w-[3vw] h-[2px] bg-brass" />
        <p className="font-body font-semibold uppercase tracking-[0.28em] text-[1.5vw] text-accent">
          One data spine, four surfaces
        </p>
      </div>

      <h2 className="absolute left-[7vw] top-[15.5vh] font-display font-medium text-[3.4vw] leading-[1.1] tracking-tight text-primary w-[70vw]">
        Every number, from one source, on every screen.
      </h2>

      <div className="absolute left-[7vw] right-[7vw] top-[28vh] grid grid-cols-2 gap-x-[2.4vw] gap-y-[2.6vh]">
        <div className="bg-white rounded-md border border-primary/10 px-[2vw] py-[3vh] shadow-sm">
          <p className="font-body font-semibold uppercase tracking-[0.18em] text-[1.5vw] text-accent">
            Customer
          </p>
          <p className="mt-[1.4vh] font-body text-[2vw] leading-[1.45] text-primary">
            A plain-English contract story, a real AI assistant — grounded,
            cited, audited, and unable to advise — and guided actions with
            live trackers.
          </p>
        </div>
        <div className="bg-white rounded-md border border-primary/10 px-[2vw] py-[3vh] shadow-sm">
          <p className="font-body font-semibold uppercase tracking-[0.18em] text-[1.5vw] text-teal">
            Advisor
          </p>
          <p className="mt-[1.4vh] font-body text-[2vw] leading-[1.45] text-primary">
            An attention queue, consented shared context, and a composer that
            keeps the advisor as the sender — with a read receipt the moment
            the client opens it.
          </p>
        </div>
        <div className="bg-white rounded-md border border-primary/10 px-[2vw] py-[2.2vh] shadow-sm">
          <p className="font-body font-semibold uppercase tracking-[0.18em] text-[1.5vw] text-teal">
            Executive
          </p>
          <p className="mt-[1.4vh] font-body text-[2vw] leading-[1.45] text-primary">
            Comprehension lift, call deflection, and friction signals — with a
            live band reporting only what prototype visitors actually did.
          </p>
        </div>
        <div className="bg-white rounded-md border border-primary/10 px-[2vw] py-[2.2vh] shadow-sm">
          <p className="font-body font-semibold uppercase tracking-[0.18em] text-[1.5vw] text-accent">
            Governance
          </p>
          <p className="mt-[1.4vh] font-body text-[2vw] leading-[1.45] text-primary">
            A product-rule registry, a per-answer AI audit, a copy review that
            blocks advice language, and an append-only change log.
          </p>
        </div>
      </div>

      <div className="absolute bottom-[5vh] left-[7vw] right-[7vw] flex items-center justify-between border-t border-primary/15 pt-[2vh]">
        <p className="font-body uppercase tracking-[0.2em] text-[1.5vw] text-muted/80">
          Brighthouse Clarity · Concept prototype
        </p>
        <p className="font-body uppercase tracking-[0.2em] text-[1.5vw] text-muted/80">
          All data synthetic — 04
        </p>
      </div>
    </div>
  );
}
