import logoImg from "../assets/logo.jpg";

export function Logo({
  size = "md",
  showTagline = false,
  showText = true,
}: {
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
  showText?: boolean;
}) {
  const iconBox =
    size === "sm"
      ? "w-9 h-9 rounded-xl"
      : size === "lg"
      ? "w-12 h-12 rounded-2xl"
      : "w-10 h-10 rounded-xl";
  const titleSize =
    size === "sm" ? "text-sm" : size === "lg" ? "text-xl" : "text-base";

  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className={`${iconBox} overflow-hidden bg-[#263143] flex items-center justify-center shadow-sm ring-1 ring-inset ring-white/15 shrink-0`}
      >
        <img
          src={logoImg}
          alt="MY NOTEBOOK logo"
          className="w-full h-full object-cover object-center scale-[1.2]"
        />
      </div>
      {showText && (
        <div className="leading-tight">
          <div
            className={`${titleSize} font-bold tracking-tight text-navy-900 dark:text-white`}
          >
            MY NOTEBOOK
          </div>
          {showTagline && (
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Your Personal Knowledge Space
            </div>
          )}
        </div>
      )}
    </div>
  );
}
