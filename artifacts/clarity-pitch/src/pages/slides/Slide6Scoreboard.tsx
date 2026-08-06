export default function Slide6Scoreboard() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-paper">
      <div className="absolute left-[7vw] top-[9vh] flex items-center gap-[1vw]">
        <div className="w-[3vw] h-[2px] bg-brass" />
        <p className="font-body font-semibold uppercase tracking-[0.28em] text-[1.5vw] text-accent">
          The scoreboard — every figure simulated
        </p>
      </div>

      <h2 className="absolute left-[7vw] top-[15.5vh] font-display font-medium text-[3.4vw] leading-[1.1] tracking-tight text-primary w-[74vw]">
        What leadership would watch, defined before launch.
      </h2>

      <div className="absolute left-[7vw] right-[7vw] top-[32vh] grid grid-cols-4 gap-x-[2vw]">
        <div>
          <p className="font-display font-medium text-[5vw] leading-none text-teal">
            +41
          </p>
          <p className="mt-[1.4vh] font-body font-semibold text-[1.7vw] leading-[1.3] text-primary">
            points of comprehension lift
          </p>
          <p className="mt-[1vh] font-body text-[1.5vw] leading-[1.4] text-muted">
            Self-reported, cross-checked by quiz in pilot
          </p>
        </div>
        <div>
          <p className="font-display font-medium text-[5vw] leading-none text-teal">
            −27%
          </p>
          <p className="mt-[1.4vh] font-body font-semibold text-[1.7vw] leading-[1.3] text-primary">
            anxiety-driven call volume
          </p>
          <p className="mt-[1vh] font-body text-[1.5vw] leading-[1.4] text-muted">
            Measured in down-market weeks vs. control
          </p>
        </div>
        <div>
          <p className="font-display font-medium text-[5vw] leading-none text-teal">
            44%
          </p>
          <p className="mt-[1.4vh] font-body font-semibold text-[1.7vw] leading-[1.3] text-primary">
            of beneficiary gaps closed
          </p>
          <p className="mt-[1vh] font-body text-[1.5vw] leading-[1.4] text-muted">
            Within 30 days of the gap card being shown
          </p>
        </div>
        <div>
          <p className="font-display font-medium text-[5vw] leading-none text-teal">
            68%
          </p>
          <p className="mt-[1.4vh] font-body font-semibold text-[1.7vw] leading-[1.3] text-primary">
            digital completion of eligible requests
          </p>
          <p className="mt-[1vh] font-body text-[1.5vw] leading-[1.4] text-muted">
            Counted only when understanding is confirmed
          </p>
        </div>
      </div>

      <div className="absolute left-[7vw] right-[7vw] bottom-[14vh] bg-[#c09a58]/10 rounded-md px-[2.4vw] py-[2.4vh]">
        <p className="font-body text-[1.8vw] leading-[1.45] text-primary">
          The honest caveat: these are simulated targets, not results. Each has
          a formula, an instrument, and a falsifying condition. The live product
          draws the line on screen — a "Measured, not modeled" band reports only
          what signed-in users of this prototype have actually done.
        </p>
      </div>

      <div className="absolute bottom-[5vh] left-[7vw] right-[7vw] flex items-center justify-between border-t border-primary/15 pt-[2vh]">
        <p className="font-body uppercase tracking-[0.2em] text-[1.5vw] text-muted/80">
          Brighthouse Clarity · Concept prototype
        </p>
        <p className="font-body uppercase tracking-[0.2em] text-[1.5vw] text-muted/80">
          All data synthetic — 06
        </p>
      </div>
    </div>
  );
}
