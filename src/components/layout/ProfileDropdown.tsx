"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import Link from "next/link";
import {
  ChevronDown,
  Loader2,
  LogOut,
  ShieldCheck,
  User as UserIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  formatRoleLabel,
  getUserInitials,
  resolveSafeAvatarUrl,
  type NavbarUser,
} from "@/lib/navbar-user";
import { cn } from "@/lib/utils";

interface AvatarVisualProps {
  name: string;
  initials: string;
  avatarUrl: string | null;
  sizeClass?: string;
}

function AvatarImageOrInitials({
  name,
  initials,
  avatarUrl,
  sizeClass = "h-8 w-8 text-xs",
}: AvatarVisualProps) {
  const [hasError, setHasError] = useState(false);

  if (avatarUrl && !hasError) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={avatarUrl}
        alt={name}
        onError={() => setHasError(true)}
        className={cn(
          "shrink-0 rounded-full border border-border/70 object-cover",
          sizeClass,
        )}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-[#016300] font-semibold text-white shadow-xs dark:bg-[#49C843] dark:text-slate-950",
        sizeClass,
      )}
    >
      {initials}
    </span>
  );
}

interface ProfileDropdownProps {
  user: NavbarUser;
  profileHref: string | null;
  onLogout: () => Promise<void> | void;
  loggingOut: boolean;
  compact?: boolean;
}

export function ProfileDropdown({
  user,
  profileHref,
  onLogout,
  loggingOut,
  compact = false,
}: ProfileDropdownProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const menuId = useId();

  const roleLabel = formatRoleLabel(user.role);
  const initials = getUserInitials(user.name, user.email);
  const avatarUrl = resolveSafeAvatarUrl(user.image);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleFocusIn = (event: FocusEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("focusin", handleFocusIn);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("focusin", handleFocusIn);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const focusMenuItem = (position: "first" | "last") => {
    const items = menuRef.current?.querySelectorAll<HTMLElement>(
      '[role="menuitem"]:not([aria-disabled="true"])',
    );
    if (!items || items.length === 0) return;
    const target = position === "first" ? items[0] : items[items.length - 1];
    target?.focus();
  };

  const handleTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        requestAnimationFrame(() => focusMenuItem("first"));
      } else {
        focusMenuItem("first");
      }
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        requestAnimationFrame(() => focusMenuItem("last"));
      } else {
        focusMenuItem("last");
      }
    }
  };

  const handleMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const items = menuRef.current?.querySelectorAll<HTMLElement>(
      '[role="menuitem"]:not([aria-disabled="true"])',
    );
    if (!items || items.length === 0) return;

    const currentIndex = Array.from(items).indexOf(
      document.activeElement as HTMLElement,
    );

    if (event.key === "ArrowDown") {
      event.preventDefault();
      const next = items[(currentIndex + 1) % items.length];
      next?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      const prev = items[(currentIndex - 1 + items.length) % items.length];
      prev?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      items[items.length - 1]?.focus();
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={`Account menu for ${user.name} (${roleLabel})`}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={handleTriggerKeyDown}
        className={cn(
          "group inline-flex items-center rounded-full border border-border/80 bg-background/90 text-left transition-all duration-150",
          "hover:border-[#016300]/50 hover:bg-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
          "dark:bg-card/80 dark:hover:border-[#49C843]/50 dark:hover:bg-muted/60",
          open && "border-[#016300]/60 bg-muted/70 dark:border-[#49C843]/60",
          compact
            ? "h-8 gap-1 py-1 pl-1 pr-1.5 min-[400px]:gap-1.5 min-[400px]:pr-2"
            : "h-9 gap-2 py-1 pl-1.5 pr-2.5",
        )}
      >
        <AvatarImageOrInitials
          key={avatarUrl ?? "initials"}
          name={user.name}
          initials={initials}
          avatarUrl={avatarUrl}
          sizeClass={compact ? "h-6 w-6 text-[11px]" : "h-7 w-7 text-xs"}
        />

        {compact ? (
          <span className="hidden min-w-0 max-w-[82px] truncate text-xs font-medium text-foreground min-[400px]:inline-block">
            {user.name}
          </span>
        ) : (
          <span className="flex min-w-0 max-w-[116px] flex-col leading-tight lg:max-w-[150px]">
            <span className="truncate text-xs font-semibold text-foreground">
              {user.name}
            </span>
            <span className="truncate text-[10px] font-medium uppercase tracking-wide text-[#016300] dark:text-[#72DF60]">
              {roleLabel}
            </span>
          </span>
        )}

        <ChevronDown
          aria-hidden="true"
          className={cn(
            "h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform duration-150 group-hover:text-foreground",
            open && "rotate-180 text-foreground",
          )}
        />
      </button>

      {open && (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label="User profile menu"
          onKeyDown={handleMenuKeyDown}
          className={cn(
            "absolute right-0 z-50 mt-2 w-60 max-w-[calc(100vw-1rem)] origin-top-right rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-lg ring-1 ring-black/5",
            "transition-all duration-150 ease-out dark:ring-white/10",
          )}
        >
          {/* User Identity Header */}
          <div className="flex items-center gap-2.5 rounded-lg bg-muted/50 px-2.5 py-2.5">
            <AvatarImageOrInitials
              key={`menu-${avatarUrl ?? "initials"}`}
              name={user.name}
              initials={initials}
              avatarUrl={avatarUrl}
              sizeClass="h-9 w-9 text-xs"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-foreground">
                {user.name}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {user.email}
              </p>
              <Badge
                variant="secondary"
                className="mt-1 h-4 gap-1 rounded-full bg-[#016300]/10 px-2 text-[10px] font-semibold uppercase tracking-wide text-[#016300] dark:bg-[#49C843]/15 dark:text-[#72DF60]"
              >
                <ShieldCheck className="h-2.5 w-2.5" />
                {roleLabel}
              </Badge>
            </div>
          </div>

          <div className="my-1.5 h-px bg-border" />

          <div className="space-y-0.5">
            {profileHref && (
              <Link
                href={profileHref}
                role="menuitem"
                onClick={() => setOpen(false)}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-foreground transition-colors",
                  "hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:outline-none",
                )}
              >
                <UserIcon className="h-4 w-4 text-muted-foreground" />
                <span>Profile</span>
              </Link>
            )}

            <button
              type="button"
              role="menuitem"
              disabled={loggingOut}
              onClick={() => {
                setOpen(false);
                void onLogout();
              }}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-destructive transition-colors",
                "hover:bg-destructive/10 focus-visible:bg-destructive/10 focus-visible:outline-none",
                "disabled:pointer-events-none disabled:opacity-50",
              )}
            >
              {loggingOut ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogOut className="h-4 w-4" />
              )}
              <span>{loggingOut ? "Logging out..." : "Logout"}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
