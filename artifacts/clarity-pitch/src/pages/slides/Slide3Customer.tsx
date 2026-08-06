export default function Slide3Customer() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-paper">
      <div className="absolute left-[7vw] top-[10vh] flex items-center gap-[1vw]">
        <div className="w-[3vw] h-[2px] bg-brass" />
        <p className="font-body font-semibold uppercase tracking-[0.28em] text-[1.5vw] text-accent">
          A Tuesday in August 2026
        </p>
      </div>

      <div className="absolute left-[7vw] top-[19vh] w-[44vw]">
        <h2 className="font-display font-medium text-[4.2vw] leading-[1.08] tracking-tight text-primary" style={{ textWrap: 'balance' }}>
          Linda is fine. She just doesn&rsquo;t know it.
        </h2>
        <p className="mt-[4vh] font-body text-[2vw] leading-[1.5] text-primary">
          Linda Walker, 68. Retired teacher, widowed, one daughter. Her index
          is down since her outcome period began — and today her 10% shield
          absorbs every point of it.
        </p>
        <p className="mt-[3vh] font-body text-[2vw] leading-[1.5] text-muted">
          Today she would call. Clarity answers before she asks — and surfaces
          the one thing that actually needs her attention: no backup
          beneficiary on file.
        </p>
      </div>

      <div className="absolute right-[7vw] top-[19vh] w-[34vw] bg-primary rounded-md px-[2.6vw] py-[4.5vh] flex flex-col gap-[3.6vh]">
        <div>
          <p className="font-display font-medium text-[3.6vw] leading-none text-[#fcfbf9]">
            $421,850
          </p>
          <p className="mt-[1vh] font-body uppercase tracking-[0.14em] text-[1.5vw] text-[#fcfbf9]/60">
            Contract value
          </p>
        </div>
        <div className="border-t border-[#fcfbf9]/15 pt-[3vh]">
          <p className="font-display font-medium text-[3.6vw] leading-none text-[#c09a58]">
            $468,000
          </p>
          <p className="mt-[1vh] font-body uppercase tracking-[0.14em] text-[1.5vw] text-[#fcfbf9]/60">
            Protected income base — unchanged
          </p>
        </div>
        <div className="border-t border-[#fcfbf9]/15 pt-[3vh] flex items-end gap-[1.6vw]">
          <div>
            <p className="font-display font-medium text-[3.6vw] leading-none text-[#fcfbf9]">
              −7.4%
            </p>
            <p className="mt-[1vh] font-body uppercase tracking-[0.14em] text-[1.5vw] text-[#fcfbf9]/60">
              Index since period start
            </p>
          </div>
          <div className="pb-[0.4vh]">
            <p className="font-display font-medium text-[3.6vw] leading-none text-[#5eead4]">
              $0
            </p>
            <p className="mt-[1vh] font-body uppercase tracking-[0.14em] text-[1.5vw] text-[#fcfbf9]/60">
              Impact — 10% shield held
            </p>
          </div>
        </div>
      </div>

      <div className="absolute bottom-[5vh] left-[7vw] right-[7vw] flex items-center justify-between border-t border-primary/15 pt-[2vh]">
        <p className="font-body uppercase tracking-[0.2em] text-[1.5vw] text-muted/80">
          Brighthouse Clarity · Concept prototype
        </p>
        <p className="font-body uppercase tracking-[0.2em] text-[1.5vw] text-muted/80">
          All data synthetic — 03
        </p>
      </div>
    </div>
  );
}
