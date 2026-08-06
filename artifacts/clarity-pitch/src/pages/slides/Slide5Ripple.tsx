export default function Slide5Ripple() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-paper">
      <div className="absolute left-[7vw] top-[9vh] flex items-center gap-[1vw]">
        <div className="w-[3vw] h-[2px] bg-brass" />
        <p className="font-body font-semibold uppercase tracking-[0.28em] text-[1.5vw] text-accent">
          The demo moment
        </p>
      </div>

      <h2 className="absolute left-[7vw] top-[15.5vh] font-display font-medium text-[3.4vw] leading-[1.1] tracking-tight text-primary w-[74vw]">
        One update. Four surfaces. Zero seams.
      </h2>

      <div className="absolute left-[7vw] right-[7vw] top-[31vh] grid grid-cols-4 gap-x-[1.8vw]">
        <div className="border-t-[3px] border-[#c09a58] pt-[2.4vh]">
          <p className="font-display font-light text-[3.4vw] leading-none text-[#c09a58]">
            01
          </p>
          <p className="mt-[1.6vh] font-body font-semibold text-[1.8vw] leading-[1.3] text-primary">
            Linda closes the gap
          </p>
          <p className="mt-[1.2vh] font-body text-[1.75vw] leading-[1.45] text-muted">
            Four guided steps to add her daughter as backup beneficiary. A
            confirmation number on the spot.
          </p>
        </div>
        <div className="border-t-[3px] border-[#c09a58] pt-[2.4vh]">
          <p className="font-display font-light text-[3.4vw] leading-none text-[#c09a58]">
            02
          </p>
          <p className="mt-[1.6vh] font-body font-semibold text-[1.8vw] leading-[1.3] text-primary">
            Her Today page flips
          </p>
          <p className="mt-[1.2vh] font-body text-[1.75vw] leading-[1.45] text-muted">
            &ldquo;Needs attention&rdquo; becomes &ldquo;protected.&rdquo; The
            contract story updates itself.
          </p>
        </div>
        <div className="border-t-[3px] border-[#c09a58] pt-[2.4vh]">
          <p className="font-display font-light text-[3.4vw] leading-none text-[#c09a58]">
            03
          </p>
          <p className="mt-[1.6vh] font-body font-semibold text-[1.8vw] leading-[1.3] text-primary">
            Robert&rsquo;s queue clears
          </p>
          <p className="mt-[1.2vh] font-body text-[1.75vw] leading-[1.45] text-muted">
            The gap leaves his attention list. The context arrived with her
            consent, not by surveillance.
          </p>
        </div>
        <div className="border-t-[3px] border-[#c09a58] pt-[2.4vh]">
          <p className="font-display font-light text-[3.4vw] leading-none text-[#c09a58]">
            04
          </p>
          <p className="mt-[1.6vh] font-body font-semibold text-[1.8vw] leading-[1.3] text-primary">
            Governance sees it all
          </p>
          <p className="mt-[1.2vh] font-body text-[1.75vw] leading-[1.45] text-muted">
            The audit log records actor, channel, and time — automatically,
            for every mutation.
          </p>
        </div>
      </div>

      <div className="absolute left-[7vw] right-[7vw] bottom-[14vh] bg-primary/[0.04] border border-primary/10 rounded-md px-[2.4vw] py-[2.4vh]">
        <p className="font-body text-[1.8vw] leading-[1.45] text-primary">
          This is the pitch in one motion: understanding and action on the
          same rail — no batch jobs, no silos, no re-explaining.
        </p>
      </div>

      <div className="absolute bottom-[5vh] left-[7vw] right-[7vw] flex items-center justify-between border-t border-primary/15 pt-[2vh]">
        <p className="font-body uppercase tracking-[0.2em] text-[1.5vw] text-muted/80">
          Brighthouse Clarity · Concept prototype
        </p>
        <p className="font-body uppercase tracking-[0.2em] text-[1.5vw] text-muted/80">
          All data synthetic — 05
        </p>
      </div>
    </div>
  );
}
