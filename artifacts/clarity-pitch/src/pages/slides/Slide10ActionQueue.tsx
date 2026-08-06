export default function Slide10ActionQueue() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-[#fcfbf9]">
      {/* Kicker */}
      <div className="absolute left-[7vw] top-[9vh] flex items-center gap-[1vw]">
        <div className="w-[2.4vw] h-[2px] bg-[#8a6829]" />
        <p className="font-body font-semibold uppercase tracking-[0.22em] text-[1.5vw] text-[#8a6829]">
          What the dashboard is for
        </p>
      </div>
      <h2 className="absolute left-[7vw] top-[14.5vh] font-display font-medium text-[3.6vw] leading-[1.1] tracking-tight text-primary">
        Every signal ends in an assignment.
      </h2>

      {/* Action rows: signal → action, owner, impact */}
      <div className="absolute left-[7vw] right-[7vw] top-[25.5vh] flex flex-col gap-[1.8vh]">
        <div className="grid grid-cols-[10fr_46fr_36fr] gap-x-[2.6vw] items-start border-t-[2px] border-primary/15 pt-[1.6vh]">
          <p className="font-display font-medium text-[2.6vw] leading-none text-[#8a6829]">92</p>
          <div>
            <p className="font-body text-[1.6vw] leading-[1.35] text-muted">
              Verification causes 61% of digital drop-off
            </p>
            <p className="mt-[0.6vh] font-body font-semibold text-[1.8vw] leading-[1.3] text-primary">
              Pilot in-session verification for address and bank changes
            </p>
          </div>
          <div>
            <p className="font-body uppercase tracking-[0.14em] text-[1.5vw] text-muted">
              Service Ops + Security
            </p>
            <p className="mt-[0.6vh] font-body font-semibold text-[1.7vw] leading-[1.3] text-[#0f5f59]">
              +14 pts digital completion
            </p>
          </div>
        </div>
        <div className="grid grid-cols-[10fr_46fr_36fr] gap-x-[2.6vw] items-start border-t-[2px] border-primary/15 pt-[1.6vh]">
          <p className="font-display font-medium text-[2.6vw] leading-none text-[#8a6829]">88</p>
          <div>
            <p className="font-body text-[1.6vw] leading-[1.35] text-muted">
              31% of contracts lack a backup beneficiary
            </p>
            <p className="mt-[0.6vh] font-body font-semibold text-[1.8vw] leading-[1.3] text-primary">
              Statement insert + a gap flag in every advisor queue
            </p>
          </div>
          <div>
            <p className="font-body uppercase tracking-[0.14em] text-[1.5vw] text-muted">
              Lifecycle + Distribution
            </p>
            <p className="mt-[0.6vh] font-body font-semibold text-[1.7vw] leading-[1.3] text-[#0f5f59]">
              12,000+ gaps closed in a year
            </p>
          </div>
        </div>
        <div className="grid grid-cols-[10fr_46fr_36fr] gap-x-[2.6vw] items-start border-t-[2px] border-primary/15 pt-[1.6vh]">
          <p className="font-display font-medium text-[2.6vw] leading-none text-[#8a6829]">81</p>
          <div>
            <p className="font-body text-[1.6vw] leading-[1.35] text-muted">
              Shield timing is the top comprehension gap
            </p>
            <p className="mt-[0.6vh] font-body font-semibold text-[1.8vw] leading-[1.3] text-primary">
              Ship the one-line timing explanation to every surface
            </p>
          </div>
          <div>
            <p className="font-body uppercase tracking-[0.14em] text-[1.5vw] text-muted">
              Content + Compliance
            </p>
            <p className="mt-[0.6vh] font-body font-semibold text-[1.7vw] leading-[1.3] text-[#0f5f59]">
              −35% repeat questions
            </p>
          </div>
        </div>
      </div>

      {/* Channel strip */}
      <div className="absolute left-[7vw] right-[7vw] bottom-[11vh] bg-primary rounded-[0.4vw] px-[2.4vw] py-[1.8vh]">
        <p className="font-body text-[1.6vw] leading-[1.5] text-[#fcfbf9]">
          <span className="font-semibold uppercase tracking-[0.14em] text-[#c09a58]">
            The channel is the customer, too
          </span>{' '}
          — 2,847 advisors active · assisted completion 81% vs. 68% · share
          response 1.4 days.
        </p>
      </div>

      {/* Footer */}
      <div className="absolute left-[7vw] right-[7vw] bottom-[4.5vh] flex justify-between border-t border-primary/10 pt-[1.6vh]">
        <p className="font-body uppercase tracking-[0.18em] text-[1.5vw] text-muted">
          Brighthouse Clarity · Concept prototype
        </p>
        <p className="font-body uppercase tracking-[0.18em] text-[1.5vw] text-muted">
          All data synthetic — 08
        </p>
      </div>
    </div>
  );
}
