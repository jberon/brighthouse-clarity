const base = import.meta.env.BASE_URL;

export default function Slide1Title() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-primary">
      <img
        src={`${base}cover-lighthouse.jpg`}
        crossOrigin="anonymous"
        alt="A lighthouse beam sweeping across a calm dark sea"
        className="absolute inset-0 w-full h-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#0a192f] from-30% via-[#0a192f]/85 via-55% to-[#0a192f]/20" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0a192f]/80 via-transparent to-[#0a192f]/40" />

      <div className="absolute left-[7vw] top-[12vh] flex items-center gap-[1vw]">
        <div className="w-[3vw] h-[2px] bg-brass" />
        <p className="font-body font-semibold uppercase tracking-[0.28em] text-[1.5vw] text-[#c09a58]">
          Brighthouse Financial · Working Prototype · August 2026
        </p>
      </div>

      <div className="absolute left-[7vw] top-[30vh] max-w-[58vw]">
        <h1 className="font-display font-light text-[7.5vw] leading-[1.02] tracking-tight text-[#fcfbf9]">
          Brighthouse
          <span className="block font-medium italic">Clarity</span>
        </h1>
        <p className="mt-[5vh] font-body text-[2.1vw] leading-[1.5] text-[#fcfbf9]/85 max-w-[44vw]" style={{ textWrap: 'balance' }}>
          Know what you have. Know what changed. Know what to do next.
        </p>
      </div>

      <div className="absolute left-[7vw] bottom-[8vh] flex items-center gap-[1.2vw]">
        <div className="border border-[#c09a58]/60 rounded-full px-[1.4vw] py-[0.9vh]">
          <p className="font-body font-semibold uppercase tracking-[0.18em] text-[1.5vw] text-[#c09a58]">
            All data synthetic
          </p>
        </div>
        <p className="font-body text-[1.5vw] text-[#fcfbf9]/60">
          A live product you can sign into — every number synthetic
        </p>
      </div>
    </div>
  );
}
