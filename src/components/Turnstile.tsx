"use client";

import { forwardRef } from "react";
import { useTheme } from "next-themes";
import { Turnstile as MarsiTurnstile, type TurnstileInstance } from "@marsidev/react-turnstile";

interface TurnstileProps {
  onSuccess: (token: string) => void;
  onExpire?: () => void;
}

export const Turnstile = forwardRef<TurnstileInstance, TurnstileProps>(
  function Turnstile({ onSuccess, onExpire }, ref) {
    const { resolvedTheme } = useTheme();
    const isLight = resolvedTheme === "light";

    return (
      <div
        className="flex min-h-[68px] w-full max-w-[310px] items-center overflow-hidden rounded-[11px] border border-border bg-[var(--bg)] px-1.5 py-1"
        style={{ colorScheme: isLight ? "light" : "dark" }}
      >
        <MarsiTurnstile
          ref={ref}
          siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY!}
          onSuccess={onSuccess}
          onExpire={onExpire}
          options={{ theme: isLight ? "light" : "dark", size: "flexible" }}
        />
      </div>
    );
  }
);
