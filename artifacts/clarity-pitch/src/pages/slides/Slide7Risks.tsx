export default function Slide7Risks() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-paper">
      <div className="absolute left-[7vw] top-[9vh] flex items-center gap-[1vw]">
        <div className="w-[3vw] h-[2px] bg-brass" />
        <p className="font-body font-semibold uppercase tracking-[0.28em] text-[1.5vw] text-accent">
          Written before the pitch
        </p>
      </div>

      <h2 className="absolute left-[7vw] top-[15.5vh] font-display font-medium text-[3.4vw] leading-[1.1] tracking-tight text-primary w-[74vw]">
        The risk register is part of the product.
      </h2>

      <div className="absolute left-[7vw] right-[7vw] top-[27vh] flex flex-col gap-[2.6vh]">
        <div className="grid grid-cols-[38fr_54fr] gap-x-[3vw] border-t-[2px] border-primary/15 pt-[2.2vh]">
          <p className="font-display font-medium text-[2.2vw] leading-[1.2] text-primary">
            One wrong number ends trust
          </p>
          <p className="font-body text-[1.8vw] leading-[1.45] text-muted">
            One source for every figure, deterministic math, and a
            reconciliation gate before customers see a value.
          </p>
        </div>
        <div className="grid grid-cols-[38fr_54fr] gap-x-[3vw] border-t-[2px] border-primary/15 pt-[2.2vh]">
          <p className="font-display font-medium text-[2.2vw] leading-[1.2] text-primary">
            Education must never blur into advice
          </p>
          <p className="font-body text-[1.8vw] leading-[1.45] text-muted">
            A refusal boundary in the assistant, a copy review that rejects
            advice language before anything publishes, citations on every
            answer, and counsel review before pilot.
          </p>
        </div>
        <div className="grid grid-cols-[38fr_54fr] gap-x-[3vw] border-t-[2px] border-primary/15 pt-[2.2vh]">
          <p className="font-display font-medium text-[2.2vw] leading-[1.2] text-primary">
            Advisors must gain, not lose
          </p>
          <p className="font-body text-[1.8vw] leading-[1.45] text-muted">
            Advisors see consented context; the composer keeps them as the
            sender and confirms the read.
          </p>
        </div>
      </div>

      <div className="absolute left-[7vw] right-[7vw] bottom-[13vh] bg-primary rounded-md px-[2.4vw] py-[2.2vh]">
        <p className="font-body text-[1.7vw] leading-[1.5] text-[#fcfbf9]">
          <span className="font-semibold uppercase tracking-[0.14em] text-[#c09a58]">
            Pre-agreed kill criteria
          </span>
          <span className="text-[#fcfbf9]/90">
            {' '}
            — advice-boundary perception above 20% · comprehension lift under
            10 points after two copy iterations · any reconciliation mismatch.
          </span>
        </p>
      </div>

      <div className="absolute bottom-[5vh] left-[7vw] right-[7vw] flex items-center justify-between border-t border-primary/15 pt-[2vh]">
        <p className="font-body uppercase tracking-[0.2em] text-[1.5vw] text-muted/80">
          Brighthouse Clarity · Concept prototype
        </p>
        <p className="font-body uppercase tracking-[0.2em] text-[1.5vw] text-muted/80">
          All data synthetic — 09
        </p>
      </div>
    </div>
  );
}
