export default function Slide8Path() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-paper">
      <div className="absolute left-[7vw] top-[9vh] flex items-center gap-[1vw]">
        <div className="w-[3vw] h-[2px] bg-brass" />
        <p className="font-body font-semibold uppercase tracking-[0.28em] text-[1.5vw] text-accent">
          Validation before investment
        </p>
      </div>

      <h2 className="absolute left-[7vw] top-[15.5vh] font-display font-medium text-[3.4vw] leading-[1.1] tracking-tight text-primary w-[76vw]">
        Three weeks of listening before two quarters of building.
      </h2>

      <div className="absolute left-[7vw] right-[7vw] top-[33vh]">
        <div className="relative h-[2px] bg-primary/15 mx-[1vw]">
          <div className="absolute left-0 -top-[0.7vh] w-[1.5vh] h-[1.5vh] rounded-full bg-[#c09a58]" />
          <div className="absolute left-1/2 -translate-x-1/2 -top-[0.7vh] w-[1.5vh] h-[1.5vh] rounded-full bg-[#c09a58]" />
          <div className="absolute right-0 -top-[0.7vh] w-[1.5vh] h-[1.5vh] rounded-full bg-primary" />
        </div>
        <div className="mt-[4vh] grid grid-cols-3 gap-x-[3vw]">
          <div>
            <p className="font-body font-semibold uppercase tracking-[0.18em] text-[1.5vw] text-accent">
              Weeks 1–3
            </p>
            <p className="mt-[1.4vh] font-display font-medium text-[2.3vw] leading-[1.15] text-primary">
              36 moderated interviews
            </p>
            <p className="mt-[1.4vh] font-body text-[1.7vw] leading-[1.45] text-muted">
              Owners 55–80, advisors, and service reps. Can kill or reshape
              the concept for the cost of incentives.
            </p>
          </div>
          <div>
            <p className="font-body font-semibold uppercase tracking-[0.18em] text-[1.5vw] text-accent">
              Days 1–90
            </p>
            <p className="mt-[1.4vh] font-display font-medium text-[2.3vw] leading-[1.15] text-primary">
              Randomized pilot, 500 owners
            </p>
            <p className="mt-[1.4vh] font-body text-[1.7vw] leading-[1.45] text-muted">
              Phased 20 → 150 → 500 behind a zero-mismatch reconciliation
              gate, with a matched control group.
            </p>
          </div>
          <div>
            <p className="font-body font-semibold uppercase tracking-[0.18em] text-[1.5vw] text-teal">
              Week 13
            </p>
            <p className="mt-[1.4vh] font-display font-medium text-[2.3vw] leading-[1.15] text-primary">
              Pre-registered readout
            </p>
            <p className="mt-[1.4vh] font-body text-[1.7vw] leading-[1.45] text-muted">
              Scale, iterate, or kill — against criteria that are already
              written down today.
            </p>
          </div>
        </div>
      </div>

      <div className="absolute bottom-[5vh] left-[7vw] right-[7vw] flex items-center justify-between border-t border-primary/15 pt-[2vh]">
        <p className="font-body uppercase tracking-[0.2em] text-[1.5vw] text-muted/80">
          Brighthouse Clarity · Concept prototype
        </p>
        <p className="font-body uppercase tracking-[0.2em] text-[1.5vw] text-muted/80">
          All data synthetic — 08
        </p>
      </div>
    </div>
  );
}
