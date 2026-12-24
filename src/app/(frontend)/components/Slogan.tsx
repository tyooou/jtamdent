/** The headline over the landing video. */
export default function Slogan() {
  return (
    <div className="gap-4 md:gap-6 flex flex-col text-left">
      {/* -ml-[0.04em] cancels the font's built-in space before the "D", which grows with the
          size, so the letters (not just the box) line up with the navbar logo. */}
      <h1 className="-ml-[0.04em] text-6xl sm:text-6xl md:text-6xl lg:text-7xl xl:text-8xl font-extrabold leading-tight">
        Dental content simplified.
      </h1>
      <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl xl:text-5xl font-bold leading-tight text-zinc-200 mt-0">
        Where every smile gets the spotlight.
      </h2>
    </div>
  );
}
