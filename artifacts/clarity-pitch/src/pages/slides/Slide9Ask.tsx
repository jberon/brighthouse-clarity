export default function Slide9Ask() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-primary">
      <div className="absolute inset-0 bg-gradient-to-br from-[#0a192f] via-[#0a192f] to-[#13233f]" />
      <div className="absolute left-0 right-0 top-[46vh] h-[2px] bg-gradient-to-r from-transparent via-[#c09a58]/50 to-transparent" />

      <div className="absolute left-[7vw] top-[12vh] flex items-center gap-[1vw]">
        <div className="w-[3vw] h-[2px] bg-brass" />
        <p className="font-body font-semibold uppercase tracking-[0.28em] text-[1.5vw] text-[#c09a58]">
          The ask
        </p>
      </div>

      <div className="absolute left-[7vw] top-[22vh] w-[80vw]">
        <h2 className="font-display font-light text-[5vw] leading-[1.08] tracking-tight text-[#fcfbf9]" style={{ textWrap: 'balance' }}>
          Fund three weeks of interviews.
          <span className="block font-medium italic text-[#c09a58]">
            Then decide with evidence.
          </span>
        </h2>
      </div>

      <div className="absolute left-[7vw] right-[7vw] top-[56vh] grid grid-cols-2 gap-x-[4vw]">
        <div>
          <p className="font-body font-semibold uppercase tracking-[0.18em] text-[1.5vw] text-[#c09a58]">
            If the interviews say go
          </p>
          <p className="mt-[1.4vh] font-body text-[2vw] leading-[1.5] text-[#fcfbf9]/85">
            A pilot team of one PM, one designer, two engineers, half a
            content strategist, and a quarter of counsel — for two quarters.
          </p>
        </div>
        <div>
          <p className="font-body font-semibold uppercase tracking-[0.18em] text-[1.5vw] text-[#c09a58]">
            See it yourself, today
          </p>
          <p className="mt-[1.4vh] font-body text-[2vw] leading-[1.5] text-[#fcfbf9]/85">
            The prototype is live with a ten-minute guided demo built in —
            walk Linda&rsquo;s morning, then Robert&rsquo;s, then the board&rsquo;s.
          </p>
        </div>
      </div>

      <div className="absolute bottom-[6vh] left-[7vw] right-[7vw] flex items-center justify-between border-t border-[#fcfbf9]/15 pt-[2vh]">
        <p className="font-body uppercase tracking-[0.2em] text-[1.5vw] text-[#fcfbf9]/50">
          Brighthouse Clarity · Concept prototype
        </p>
        <p className="font-body uppercase tracking-[0.2em] text-[1.5vw] text-[#fcfbf9]/50">
          All data synthetic — 09
        </p>
      </div>
    </div>
  );
}
