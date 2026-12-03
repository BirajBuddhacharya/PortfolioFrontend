"use client";

import { forwardRef } from "react";
import { Turnstile as MarsiTurnstile, type TurnstileInstance } from "@marsidev/react-turnstile";

interface TurnstileProps {
  onSuccess: (token: string) => void;
  onExpire?: () => void;
}

export const Turnstile = forwardRef<TurnstileInstance, TurnstileProps>(
  function Turnstile({ onSuccess, onExpire }, ref) {
    return (
      <div
        className="flex min-h-[68px] w-full max-w-[310px] items-center overflow-hidden rounded-[11px] border border-white/[0.08] bg-[#09090B] px-1.5 py-1"
        style={{ colorScheme: "dark" }}
      >
        <MarsiTurnstile
          ref={ref}
          siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY!}
          onSuccess={onSuccess}
          onExpire={onExpire}
          options={{ theme: "dark", size: "flexible" }}
        />
      </div>
    );
  }
);
