import { cn } from "@/lib/utils";

export type CleanBanglaLogoVariant = "horizontal" | "crest" | "icon";
export type CleanBanglaLogoSize = "sm" | "md" | "lg";

interface CleanBanglaLogoProps {
  variant?: CleanBanglaLogoVariant;
  size?: CleanBanglaLogoSize;
  showTagline?: boolean;
  decorative?: boolean;
  className?: string;
}

const ICON_DIMENSIONS: Record<CleanBanglaLogoSize, string> = {
  sm: "h-7 w-7 min-[375px]:h-8 min-[375px]:w-8",
  md: "h-9 w-9",
  lg: "h-12 w-12",
};

const CREST_DIMENSIONS: Record<CleanBanglaLogoSize, string> = {
  sm: "h-14 w-auto",
  md: "h-20 w-auto",
  lg: "h-24 w-auto",
};

const WORDMARK_SIZE: Record<CleanBanglaLogoSize, string> = {
  sm: "text-[15px] min-[375px]:text-base sm:text-lg",
  md: "text-lg sm:text-xl",
  lg: "text-2xl sm:text-3xl",
};

/**
 * Renders the CleanBangla SVG brand mark (circular recycling arrows, collection
 * truck, urban skyline and eco leaf accent) with light & dark mode support.
 */
export function CleanBanglaBrandSymbol({
  detailed = false,
  className,
}: {
  detailed?: boolean;
  className?: string;
}) {
  if (detailed) {
    return (
      <svg
        viewBox="0 0 96 90"
        fill="none"
        aria-hidden="true"
        className={cn("shrink-0", className)}
      >
        <path
          d="M17 24.5A34 34 0 0 1 73.5 20.5"
          className="stroke-[#016300] dark:stroke-[#49C843]"
          strokeWidth="4.8"
          strokeLinecap="round"
        />
        <path
          d="M79 27.5L66.5 23.4L76 13.5Z"
          className="fill-[#016300] dark:fill-[#49C843]"
        />

        <path
          d="M74.5 67.5A34 34 0 0 1 18 70.5"
          className="stroke-[#016300] dark:stroke-[#49C843]"
          strokeWidth="4.8"
          strokeLinecap="round"
        />
        <path
          d="M12.5 62.5L25 66.6L15.5 76.5Z"
          className="fill-[#016300] dark:fill-[#49C843]"
        />

        <rect
          x="42"
          y="20"
          width="7"
          height="17"
          rx="0.8"
          className="fill-[#016300] dark:fill-[#49C843]"
        />
        <rect
          x="34"
          y="26"
          width="6.5"
          height="11"
          rx="0.8"
          className="fill-[#016300] dark:fill-[#49C843]"
        />
        <rect
          x="50.5"
          y="23.5"
          width="7"
          height="13.5"
          rx="0.8"
          className="fill-[#016300] dark:fill-[#49C843]"
        />
        <rect x="44" y="22.5" width="1.5" height="2" className="fill-background" />
        <rect x="46.4" y="22.5" width="1.5" height="2" className="fill-background" />
        <rect x="44" y="26" width="1.5" height="2" className="fill-background" />
        <rect x="46.4" y="26" width="1.5" height="2" className="fill-background" />
        <rect x="52.2" y="26" width="1.5" height="2" className="fill-background" />
        <rect x="54.6" y="26" width="1.5" height="2" className="fill-background" />

        <circle
          cx="27"
          cy="33"
          r="6.2"
          className="fill-[#016300] dark:fill-[#49C843]"
        />
        <circle
          cx="31.2"
          cy="35.8"
          r="4.5"
          className="fill-[#016300] dark:fill-[#49C843]"
        />
        <rect
          x="26.3"
          y="37.8"
          width="2"
          height="8.5"
          className="fill-[#016300] dark:fill-[#49C843]"
        />
        <path
          d="M16.5 53.5C16.5 46.6 21.4 42.4 27.2 42.8C26.4 49.1 22.2 53.2 16.5 53.5Z"
          className="fill-[#2F9E1A] dark:fill-[#85E574]"
        />

        <path
          d="M23 62.5C37.5 59 56.5 59 71 62.2"
          className="stroke-[#016300] dark:stroke-[#49C843]"
          strokeWidth="2.4"
          strokeLinecap="round"
        />

        <path
          d="M27.5 54.2L31 39.5C31.4 38 32.7 37 34.2 37H54.5C55.6 37 56.4 37.8 56.4 38.8V54.2H27.5Z"
          className="fill-[#016300] dark:fill-[#49C843]"
        />
        <g
          className="stroke-background"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M40.8 42.2H45.6L44.3 40.4" />
          <path d="M46.8 44.4L44.4 48.6L46.4 48.1" />
          <path d="M42.2 48.6L39.6 44.4L39.1 46.3" />
        </g>

        <path
          d="M58.6 39.6H65.4C67.2 39.6 68.8 40.7 69.5 42.4L72.1 49.1C72.5 50 72.6 50.9 72.6 51.8V54.2H58.6V39.6Z"
          className="fill-[#016300] dark:fill-[#49C843]"
        />
        <path
          d="M60.8 42.3H65.1L67.3 47.6H60.8V42.3Z"
          className="fill-background"
        />

        <circle
          cx="34.8"
          cy="55"
          r="4.3"
          className="fill-[#016300] stroke-background dark:fill-[#49C843]"
          strokeWidth="1.4"
        />
        <circle cx="34.8" cy="55" r="1.5" className="fill-background" />
        <circle
          cx="64"
          cy="55"
          r="4.3"
          className="fill-[#016300] stroke-background dark:fill-[#49C843]"
          strokeWidth="1.4"
        />
        <circle cx="64" cy="55" r="1.5" className="fill-background" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      <path
        d="M13 19.8A23 23 0 0 1 48.8 16.5"
        className="stroke-[#016300] dark:stroke-[#49C843]"
        strokeWidth="3.8"
        strokeLinecap="round"
      />
      <path
        d="M52.8 22.4L42.8 19.2L50.4 11.8Z"
        className="fill-[#016300] dark:fill-[#49C843]"
      />

      <path
        d="M50.5 46.2A23 23 0 0 1 15.2 48"
        className="stroke-[#016300] dark:stroke-[#49C843]"
        strokeWidth="3.8"
        strokeLinecap="round"
      />
      <path
        d="M11.2 41.8L21.2 45L13.6 52.4Z"
        className="fill-[#016300] dark:fill-[#49C843]"
      />

      <path
        d="M11.5 34C11.5 28.4 15.5 24.8 20.2 24.8C19.8 30.2 16.3 34 11.5 34Z"
        className="fill-[#2F9E1A] dark:fill-[#85E574]"
      />
      <path
        d="M12.4 38.2C9.6 35.4 9.8 31.2 13.6 29.8C15.5 32.8 14.8 36.4 12.4 38.2Z"
        className="fill-[#016300] dark:fill-[#49C843]"
      />

      <path
        d="M18.5 44.2C27.5 42 38.5 42 47.5 44"
        className="stroke-[#016300] dark:stroke-[#49C843]"
        strokeWidth="2"
        strokeLinecap="round"
      />

      <path
        d="M19.8 38.6L21.9 27.4C22.2 26.2 23.2 25.4 24.4 25.4H37.2C38 25.4 38.6 26 38.6 26.8V38.6H19.8Z"
        className="fill-[#016300] dark:fill-[#49C843]"
      />
      <g
        className="stroke-background"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M28.2 28.6H32.2L31.1 27.2" />
        <path d="M33.2 30.4L31.2 34L32.8 33.6" />
        <path d="M29.4 34L27.2 30.4L26.8 32" />
      </g>

      <path
        d="M40.4 27.6H44.6C46 27.6 47.2 28.4 47.8 29.7L49.7 34.4C50 35.1 50.1 35.8 50.1 36.6V38.6H40.4V27.6Z"
        className="fill-[#016300] dark:fill-[#49C843]"
      />
      <path d="M42.2 29.6H44.8L46.4 33.4H42.2V29.6Z" className="fill-background" />

      <circle
        cx="24.2"
        cy="39.2"
        r="3"
        className="fill-[#016300] stroke-background dark:fill-[#49C843]"
        strokeWidth="1.1"
      />
      <circle cx="24.2" cy="39.2" r="1.1" className="fill-background" />
      <circle
        cx="43.5"
        cy="39.2"
        r="3"
        className="fill-[#016300] stroke-background dark:fill-[#49C843]"
        strokeWidth="1.1"
      />
      <circle cx="43.5" cy="39.2" r="1.1" className="fill-background" />
    </svg>
  );
}

function CleanBanglaWordmark({
  size,
  withSprout = false,
}: {
  size: CleanBanglaLogoSize;
  withSprout?: boolean;
}) {
  return (
    <span
      className={cn(
        "relative inline-flex items-baseline font-extrabold tracking-tight select-none",
        WORDMARK_SIZE[size],
      )}
    >
      <span className="text-[#016300] dark:text-[#F4FAF3]">Clean</span>
      <span className="relative text-[#2F9E1A] dark:text-[#72DF60]">
        Bangla
        {withSprout && (
          <svg
            viewBox="0 0 18 14"
            fill="none"
            aria-hidden="true"
            className="pointer-events-none absolute -top-2 right-0.5 h-3.5 w-4"
          >
            <path
              d="M8.5 12C8.5 6.4 12.6 2.5 17.5 2.5C17.1 8 13.3 12 8.5 12Z"
              className="fill-[#2F9E1A] dark:fill-[#85E574]"
            />
            <path
              d="M7.5 12.2C3.6 10 2.1 6.1 5.2 3C7.9 5.4 8.4 9.2 7.5 12.2Z"
              className="fill-[#016300] dark:fill-[#49C843]"
            />
          </svg>
        )}
      </span>
    </span>
  );
}

export function CleanBanglaLogo({
  variant = "horizontal",
  size = "sm",
  showTagline = false,
  decorative = false,
  className,
}: CleanBanglaLogoProps) {
  const accessibilityProps = decorative
    ? ({ "aria-hidden": true } as const)
    : ({
        role: "img",
        "aria-label": showTagline
          ? "CleanBangla — Clean City • Green Bangladesh"
          : "CleanBangla",
      } as const);

  if (variant === "icon") {
    return (
      <span
        {...accessibilityProps}
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-lg border border-[#016300]/15 bg-[#016300]/6 p-0.5 dark:border-[#49C843]/25 dark:bg-[#49C843]/10",
          ICON_DIMENSIONS[size],
          className,
        )}
      >
        <CleanBanglaBrandSymbol className="h-full w-full" />
      </span>
    );
  }

  if (variant === "crest") {
    return (
      <div
        {...accessibilityProps}
        className={cn("inline-flex flex-col items-center text-center", className)}
      >
        <CleanBanglaBrandSymbol
          detailed
          className={CREST_DIMENSIONS[size]}
        />
        <CleanBanglaWordmark size={size} withSprout />
        {showTagline && (
          <div className="mt-1 flex items-center gap-2 text-[11px] font-semibold tracking-wide text-[#016300] dark:text-[#CBEAC8]">
            <span
              aria-hidden="true"
              className="h-px w-4 bg-[#016300]/60 dark:bg-[#72DF60]/60"
            />
            <span>Clean City &bull; Green Bangladesh</span>
            <span
              aria-hidden="true"
              className="h-px w-4 bg-[#016300]/60 dark:bg-[#72DF60]/60"
            />
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      {...accessibilityProps}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 min-[375px]:gap-2",
        className,
      )}
    >
      <span
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-lg border border-[#016300]/15 bg-[#016300]/6 p-0.5 dark:border-[#49C843]/25 dark:bg-[#49C843]/10",
          ICON_DIMENSIONS[size],
        )}
      >
        <CleanBanglaBrandSymbol className="h-full w-full" />
      </span>
      <div className="min-w-0 leading-none">
        <CleanBanglaWordmark size={size} withSprout={showTagline} />
        {showTagline && (
          <p className="mt-1 text-[10px] font-semibold tracking-wide text-[#016300] dark:text-[#BFE8BC]">
            Clean City &bull; Green Bangladesh
          </p>
        )}
      </div>
    </div>
  );
}
