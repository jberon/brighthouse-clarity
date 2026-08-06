export default function Slide11Proof() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-paper">
      <div className="absolute left-[7vw] top-[7vh] flex items-center gap-[1vw]">
        <div className="w-[3vw] h-[2px] bg-brass" />
        <p className="font-body font-semibold uppercase tracking-[0.28em] text-[1.5vw] text-accent">
          The proof — every claim is a click
        </p>
      </div>

      <h2 className="absolute left-[7vw] top-[12.5vh] font-display font-medium text-[3vw] leading-[1.1] tracking-tight text-primary w-[74vw]">
        Don't take the deck's word for it.
      </h2>

      <div className="absolute left-[7vw] right-[7vw] top-[23.5vh] space-y-[1.5vh]">
        <div className="bg-white rounded-md border border-primary/10 px-[2vw] py-[1.4vh] shadow-sm flex items-center justify-between gap-[2vw]">
          <p className="font-body text-[1.55vw] leading-[1.4] text-primary">
            Sign in or explore as a guest — a private demo world is provisioned
            either way
          </p>
          <p className="font-body font-semibold uppercase tracking-[0.18em] text-[1.15vw] text-teal shrink-0">
            Landing → Try it
          </p>
        </div>
        <div className="bg-white rounded-md border border-primary/10 px-[2vw] py-[1.4vh] shadow-sm flex items-center justify-between gap-[2vw]">
          <p className="font-body text-[1.55vw] leading-[1.4] text-primary">
            Ask what the acquisition means for your guarantees — a grounded,
            cited answer
          </p>
          <p className="font-body font-semibold uppercase tracking-[0.18em] text-[1.15vw] text-teal shrink-0">
            Assistant
          </p>
        </div>
        <div className="bg-white rounded-md border border-primary/10 px-[2vw] py-[1.4vh] shadow-sm flex items-center justify-between gap-[2vw]">
          <p className="font-body text-[1.55vw] leading-[1.4] text-primary">
            Ask whether to sell — the AI declines and offers a person instead
          </p>
          <p className="font-body font-semibold uppercase tracking-[0.18em] text-[1.15vw] text-teal shrink-0">
            Assistant
          </p>
        </div>
        <div className="bg-white rounded-md border border-primary/10 px-[2vw] py-[1.4vh] shadow-sm flex items-center justify-between gap-[2vw]">
          <p className="font-body text-[1.55vw] leading-[1.4] text-primary">
            Every answer, refusal, and fallback lands in a reviewable audit
            trail
          </p>
          <p className="font-body font-semibold uppercase tracking-[0.18em] text-[1.15vw] text-teal shrink-0">
            Governance → AI audit
          </p>
        </div>
        <div className="bg-white rounded-md border border-primary/10 px-[2vw] py-[1.4vh] shadow-sm flex items-center justify-between gap-[2vw]">
          <p className="font-body text-[1.55vw] leading-[1.4] text-primary">
            "Measured, not modeled" — live counts from real sign-ins and guest sessions in this
            prototype
          </p>
          <p className="font-body font-semibold uppercase tracking-[0.18em] text-[1.15vw] text-teal shrink-0">
            Insights → Live pilot
          </p>
        </div>
      </div>

      <div className="absolute bottom-[4.5vh] left-[7vw] right-[7vw] flex items-center justify-between border-t border-primary/15 pt-[2vh]">
        <p className="font-body uppercase tracking-[0.2em] text-[1.5vw] text-muted/80">
          Brighthouse Clarity · Concept prototype
        </p>
        <p className="font-body uppercase tracking-[0.2em] text-[1.5vw] text-muted/80">
          All data synthetic — 07
        </p>
      </div>
    </div>
  );
}
