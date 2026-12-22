"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Copy, Check, KeyRound, ShieldAlert, Trash2, Ban } from "lucide-react";
import { Button } from "@/components/components/ui/button";
import { Input } from "@/components/components/ui/input";
import { Label } from "@/components/components/ui/label";
import { Card } from "@/components/components/ui/card";
import { Badge } from "@/components/components/ui/badge";
import { cn } from "@/components/lib/utils";
import {
  useApiKeys,
  useCreateApiKey,
  useRevokeApiKey,
  useDeleteApiKey,
} from "../../../../services/apiKeyService";
import type { ApiKey, CreatedApiKey } from "../../../../types/apiKey";
import {
  BORDER,
  MUTED,
  TEXT,
  mono,
  formField,
  saveButton,
  panelCard,
  resumeLabel,
  rowDangerButton,
  SectionLabel,
} from "../../../../components/admin/adminUi";

function getStatus(key: ApiKey): { label: string; active: boolean } {
  if (key.revokedAt) return { label: "revoked", active: false };
  if (key.expiresAt && new Date(key.expiresAt).getTime() <= Date.now()) {
    return { label: "expired", active: false };
  }
  return { label: "active", active: true };
}

function formatDate(value: string | null): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function getMcpBaseUrl(): string {
  const apiBase =
    process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:3007/api/v1";
  return apiBase.replace(/\/api\/v1\/?$/, "") + "/mcp";
}

export default function AdminApiKeysPage() {
  const { data: keys = [], isLoading } = useApiKeys();
  const createKey = useCreateApiKey();
  const revokeKey = useRevokeApiKey();
  const deleteKey = useDeleteApiKey();

  const [name, setName] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [revealedKey, setRevealedKey] = useState<CreatedApiKey | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedConfig, setCopiedConfig] = useState(false);

  const mcpUrl = getMcpBaseUrl();

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      toast.error("Please enter a key name");
      return;
    }

    createKey.mutate(
      {
        name: trimmed,
        ...(expiresAt
          ? { expiresAt: new Date(`${expiresAt}T23:59:59.999Z`).toISOString() }
          : {}),
      },
      {
        onSuccess: (created) => {
          setRevealedKey(created);
          setName("");
          setExpiresAt("");
          setCopiedKey(false);
          setCopiedConfig(false);
          toast.success("API key created");
        },
        onError: () => {
          toast.error("Failed to create API key");
        },
      },
    );
  };

  const copyText = async (text: string, which: "key" | "config") => {
    try {
      await navigator.clipboard.writeText(text);
      if (which === "key") {
        setCopiedKey(true);
        setTimeout(() => setCopiedKey(false), 2000);
      } else {
        setCopiedConfig(true);
        setTimeout(() => setCopiedConfig(false), 2000);
      }
      toast.success("Copied to clipboard");
    } catch {
      toast.error("Failed to copy");
    }
  };

  const mcpSnippet = JSON.stringify(
    {
      mcpServers: {
        portfolio: {
          url: mcpUrl,
          headers: {
            Authorization: `Bearer ${revealedKey?.key ?? "YOUR_API_KEY"}`,
          },
        },
      },
    },
    null,
    2,
  );

  return (
    <div className="flex flex-col gap-8 max-w-[920px]">
      <div className="flex flex-col gap-1.5">
        <SectionLabel>mcp api keys</SectionLabel>
        <p className="text-[13px]" style={{ color: MUTED }}>
          Create API keys for connecting MCP clients to{" "}
          <code
            className="px-1.5 py-0.5 rounded bg-[var(--hover-bg)] text-[12px]"
            style={{ fontFamily: mono, color: TEXT }}
          >
            {mcpUrl}
          </code>
          . Each key grants full admin access via{" "}
          <code
            className="px-1 py-0.5 rounded bg-[var(--hover-bg)] text-[11.5px]"
            style={{ fontFamily: mono, color: TEXT }}
          >
            Authorization: Bearer
          </code>{" "}
          or{" "}
          <code
            className="px-1 py-0.5 rounded bg-[var(--hover-bg)] text-[11.5px]"
            style={{ fontFamily: mono, color: TEXT }}
          >
            x-api-key
          </code>
          .
        </p>
      </div>

      {/* Create form */}
      <Card className={cn(panelCard, "gap-4")}>
        <div
          className="text-[12px] font-medium flex items-center gap-2"
          style={{ fontFamily: mono, color: TEXT }}
        >
          <KeyRound size={14} strokeWidth={1.7} />
          create new api key
        </div>
        <form
          onSubmit={handleCreate}
          className="grid grid-cols-1 sm:grid-cols-[1fr_200px_auto] gap-3 items-end"
        >
          <div>
            <Label htmlFor="api-key-name" className={resumeLabel}>
              name
            </Label>
            <Input
              id="api-key-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Claude Desktop"
              maxLength={80}
              className={cn(formField, "h-auto px-3 py-[9px] text-[13px]")}
            />
          </div>
          <div>
            <Label htmlFor="api-key-expiry" className={resumeLabel}>
              expires (optional)
            </Label>
            <Input
              id="api-key-expiry"
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className={cn(formField, "h-auto px-3 py-[8px] text-[13px]")}
            />
          </div>
          <Button
            type="submit"
            disabled={createKey.isPending}
            className={cn(saveButton, "h-auto py-[9px] px-4")}
          >
            {createKey.isPending ? "Creating…" : "Create key"}
          </Button>
        </form>
      </Card>

      {/* One-time secret reveal */}
      {revealedKey && (
        <Card
          className="rounded-[12px] border p-5 flex flex-col gap-4 bg-[var(--card-surface)] shadow-none"
          style={{ borderColor: "var(--accent-coral)" }}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-2 text-[13px] font-medium text-[var(--accent-coral)]">
              <ShieldAlert size={16} strokeWidth={1.8} />
              Copy your new API key now — it will not be shown again
            </div>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={() => setRevealedKey(null)}
              className="font-mono text-[11px] text-[var(--subtle)]"
            >
              dismiss
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <code
              className="flex-1 overflow-x-auto rounded-[8px] border px-3 py-2 text-[12.5px] bg-[var(--bg)]"
              style={{ fontFamily: mono, borderColor: BORDER, color: TEXT }}
            >
              {revealedKey.key}
            </code>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => copyText(revealedKey.key, "key")}
              className="h-auto py-2 px-3 font-mono text-[12px] gap-1.5"
            >
              {copiedKey ? <Check size={14} /> : <Copy size={14} />}
              {copiedKey ? "Copied" : "Copy"}
            </Button>
          </div>
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span
                className="text-[11px]"
                style={{ fontFamily: mono, color: MUTED }}
              >
                MCP client config snippet
              </span>
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => copyText(mcpSnippet, "config")}
                className="font-mono text-[11px] gap-1"
              >
                {copiedConfig ? <Check size={12} /> : <Copy size={12} />}
                {copiedConfig ? "Copied" : "Copy snippet"}
              </Button>
            </div>
            <pre
              className="overflow-x-auto rounded-[8px] border p-3 text-[11.5px] leading-relaxed bg-[var(--bg)]"
              style={{ fontFamily: mono, borderColor: BORDER, color: TEXT }}
            >
              {mcpSnippet}
            </pre>
          </div>
        </Card>
      )}

      {/* Existing keys list */}
      <div className="flex flex-col gap-3">
        <SectionLabel>existing keys</SectionLabel>
        {isLoading ? (
          <div className="text-[13px]" style={{ color: MUTED }}>
            Loading API keys…
          </div>
        ) : keys.length === 0 ? (
          <Card className={cn(panelCard, "py-8 items-center text-center")}>
            <div className="text-[13px]" style={{ color: MUTED }}>
              No API keys yet. Create one above to connect an MCP client.
            </div>
          </Card>
        ) : (
          <div className="flex flex-col gap-2.5">
            {keys.map((item) => {
              const status = getStatus(item);
              return (
                <Card
                  key={item.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-[12px] border border-border bg-[var(--card-surface)] px-4 py-3.5 shadow-none"
                >
                  <div className="flex flex-col gap-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className="text-[13.5px] font-medium truncate"
                        style={{ color: TEXT }}
                      >
                        {item.name}
                      </span>
                      <Badge
                        variant={status.active ? "default" : "secondary"}
                        className="font-mono text-[10px] font-normal px-2 py-0.5"
                      >
                        {status.label}
                      </Badge>
                    </div>
                    <div
                      className="flex items-center gap-x-4 gap-y-1 flex-wrap text-[11.5px]"
                      style={{ fontFamily: mono, color: MUTED }}
                    >
                      <span>{item.prefix}…</span>
                      <span>created {formatDate(item.createdAt)}</span>
                      <span>last used {formatDate(item.lastUsedAt)}</span>
                      {item.expiresAt && (
                        <span>expires {formatDate(item.expiresAt)}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {!item.revokedAt && (
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        disabled={revokeKey.isPending}
                        onClick={() =>
                          revokeKey.mutate(item.id, {
                            onSuccess: () => toast.success("API key revoked"),
                            onError: () => toast.error("Failed to revoke key"),
                          })
                        }
                        className="font-mono text-[11px] gap-1"
                      >
                        <Ban size={12} />
                        revoke
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      disabled={deleteKey.isPending}
                      onClick={() =>
                        deleteKey.mutate(item.id, {
                          onSuccess: () => toast.success("API key deleted"),
                          onError: () => toast.error("Failed to delete key"),
                        })
                      }
                      className={cn(rowDangerButton, "text-[11px] gap-1")}
                    >
                      <Trash2 size={12} />
                      delete
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
