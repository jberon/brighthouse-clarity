export default function Slide2Gap() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-paper">
      <div className="absolute left-[7vw] top-[10vh] flex items-center gap-[1vw]">
        <div className="w-[3vw] h-[2px] bg-brass" />
        <p className="font-body font-semibold uppercase tracking-[0.28em] text-[1.5vw] text-accent">
          The problem
        </p>
      </div>

      <div className="absolute left-[7vw] top-[20vh] w-[38vw]">
        <p className="font-display font-light text-[13vw] leading-none text-[#c09a58]/40 select-none">
          &ldquo;
        </p>
        <h2 className="font-display font-medium italic text-[5.2vw] leading-[1.1] tracking-tight text-primary -mt-[9vh]">
          Am I okay?
        </h2>
        <p className="mt-[4vh] font-body text-[1.8vw] leading-[1.5] text-muted">
          The question behind most servicing calls after a down week — asked
          by people who are, almost always, okay.
        </p>
      </div>

      <div className="absolute right-[7vw] top-[22vh] w-[40vw] flex flex-col gap-[5vh]">
        <div className="border-t-[2px] border-[#c09a58] pt-[2.5vh]">
          <p className="font-body text-[2vw] leading-[1.45] text-primary">
            Annuity owners hold some of the most protective instruments in
            retirement finance — and many cannot explain back what they own.
          </p>
        </div>
        <div className="border-t-[2px] border-[#c09a58] pt-[2.5vh]">
          <p className="font-body text-[2vw] leading-[1.45] text-primary">
            Every market dip becomes a phone call that ends in relief, not a
            transaction. The product worked. The understanding failed.
          </p>
        </div>
        <div className="border-t-[2px] border-[#c09a58] pt-[2.5vh]">
          <p className="font-body text-[2vw] leading-[1.45] text-primary">
            Service sees volume. Advisors see churn risk. Customers feel fear.
            No one owns understanding.
          </p>
        </div>
      </div>

      <div className="absolute bottom-[5vh] left-[7vw] right-[7vw] flex items-center justify-between border-t border-primary/15 pt-[2vh]">
        <p className="font-body uppercase tracking-[0.2em] text-[1.5vw] text-muted/80">
          Brighthouse Clarity · Concept prototype
        </p>
        <p className="font-body uppercase tracking-[0.2em] text-[1.5vw] text-muted/80">
          All data synthetic — 02
        </p>
      </div>
    </div>
  );
}
