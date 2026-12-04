"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/components/lib/utils";
import { mono } from "./adminUi";

/** Copies the private share URL (`/share/<uuid>`) for a blog post. */
export function ShareLinkButton({
  token,
  label = "Copy share link",
  compact = false,
  className,
}: {
  token: string | null | undefined;
  label?: string;
  compact?: boolean;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  if (!token) return null;

  const copy = async () => {
    const url = `${window.location.origin}/share/${token}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const area = document.createElement("textarea");
        area.value = url;
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        document.body.removeChild(area);
      }
      setCopied(true);
      toast.success("Share link copied");
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Could not copy share link");
    }
  };

  const Icon = copied ? Check : Copy;

  return (
    <button
      type="button"
      onClick={copy}
      title="Copy private share link"
      aria-label={compact ? "Copy private share link" : undefined}
      className={cn(
        "inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] border px-2.5 py-1 text-[11px] transition-colors",
        "border-[#A78BFA]/25 bg-[#A78BFA]/10 text-[#C4B5FD] hover:border-[#A78BFA]/45 hover:bg-[#A78BFA]/15",
        compact && "px-2",
        className,
      )}
      style={{ fontFamily: mono }}
    >
      <Icon size={12} aria-hidden="true" />
      {!compact && <span>{copied ? "Copied" : label}</span>}
    </button>
  );
}
