"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Check, Copy, Ban } from "lucide-react";
import { Button } from "@/components/components/ui/button";
import { Badge } from "@/components/components/ui/badge";
import { Input } from "@/components/components/ui/input";
import { Label } from "@/components/components/ui/label";
import { Skeleton } from "@/components/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/components/ui/dialog";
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
  newButton,
  saveButton,
  tableHead,
  rowButton,
  SectionLabel,
  ConfirmDelete,
} from "../../../../components/admin/adminUi";

function getStatus(key: ApiKey): { label: string; active: boolean } {
  if (key.revokedAt) return { label: "revoked", active: false };
  if (key.expiresAt && new Date(key.expiresAt).getTime() <= Date.now()) {
    return { label: "expired", active: false };
  }
  return { label: "active", active: true };
}

function formatDate(value: string | null): string {
  if (!value) return "Never";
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
  const { data: keys = [], isPending } = useApiKeys();
  const createKey = useCreateApiKey();
  const revokeKey = useRevokeApiKey();
  const deleteKey = useDeleteApiKey();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [name, setName] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [createdKey, setCreatedKey] = useState<CreatedApiKey | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedConfig, setCopiedConfig] = useState(false);

  const mcpUrl = getMcpBaseUrl();

  const handleOpenChange = (open: boolean) => {
    setDialogOpen(open);
    if (!open) {
      setName("");
      setExpiresAt("");
      setCreatedKey(null);
      setCopiedKey(false);
      setCopiedConfig(false);
    }
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      toast.error("Enter a key name.");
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
          setCreatedKey(created);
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
      toast.success("Copied");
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
            Authorization: `Bearer ${createdKey?.key ?? ""}`,
          },
        },
      },
    },
    null,
    2,
  );

  return (
    <div>
      <div className="flex items-center justify-between gap-4 mb-2">
        <SectionLabel>api keys</SectionLabel>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setDialogOpen(true)}
          className={newButton}
        >
          + Create key
        </Button>
      </div>

      <p className="text-[12.5px] mb-5" style={{ color: MUTED }}>
        Connect MCP clients to{" "}
        <code
          className="px-1.5 py-0.5 rounded bg-[var(--hover-bg)] text-[12px]"
          style={{ fontFamily: mono, color: TEXT }}
        >
          {mcpUrl}
        </code>{" "}
        with{" "}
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

      <div
        className="rounded-[16px] border overflow-hidden"
        style={{ borderColor: BORDER }}
      >
        <Table>
          <TableHeader>
            <TableRow className="bg-[var(--hover-bg-subtle)] hover:bg-[var(--hover-bg-subtle)]">
              {[
                "Name",
                "Prefix",
                "Status",
                "Created",
                "Last used",
                "Expires",
                "Actions",
              ].map((h) => (
                <TableHead key={h} className={tableHead}>
                  {h}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isPending &&
              Array.from({ length: 3 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell className="px-5 py-[14px]">
                    <Skeleton className="h-4 w-[120px]" />
                  </TableCell>
                  <TableCell className="px-5 py-[14px]">
                    <Skeleton className="h-4 w-[90px]" />
                  </TableCell>
                  <TableCell className="px-5 py-[14px]">
                    <Skeleton className="h-5 w-[60px] rounded-full" />
                  </TableCell>
                  <TableCell className="px-5 py-[14px]">
                    <Skeleton className="h-4 w-[80px]" />
                  </TableCell>
                  <TableCell className="px-5 py-[14px]">
                    <Skeleton className="h-4 w-[60px]" />
                  </TableCell>
                  <TableCell className="px-5 py-[14px]">
                    <Skeleton className="h-4 w-[80px]" />
                  </TableCell>
                  <TableCell className="px-5 py-[14px]">
                    <Skeleton className="h-7 w-[90px]" />
                  </TableCell>
                </TableRow>
              ))}

            {!isPending && keys.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="py-16 text-center">
                  <span
                    className="text-[12px]"
                    style={{ fontFamily: mono, color: MUTED }}
                  >
                    No API keys yet. Click Create key to add one.
                  </span>
                </TableCell>
              </TableRow>
            )}

            {!isPending &&
              keys.map((item) => {
                const status = getStatus(item);
                return (
                  <TableRow key={item.id}>
                    <TableCell
                      className="px-5 py-[14px] text-[13.5px] font-medium"
                      style={{ color: TEXT }}
                    >
                      {item.name}
                    </TableCell>
                    <TableCell
                      className="px-5 py-[14px] text-[12px]"
                      style={{ fontFamily: mono, color: MUTED }}
                    >
                      {item.prefix}…
                    </TableCell>
                    <TableCell className="px-5 py-[14px]">
                      <Badge
                        variant={status.active ? "default" : "secondary"}
                        className="font-mono text-[10px] font-normal px-2.5 py-0.5"
                      >
                        {status.label}
                      </Badge>
                    </TableCell>
                    <TableCell
                      className="px-5 py-[14px] text-[12px]"
                      style={{ fontFamily: mono, color: MUTED }}
                    >
                      {formatDate(item.createdAt)}
                    </TableCell>
                    <TableCell
                      className="px-5 py-[14px] text-[12px]"
                      style={{ fontFamily: mono, color: MUTED }}
                    >
                      {formatDate(item.lastUsedAt)}
                    </TableCell>
                    <TableCell
                      className="px-5 py-[14px] text-[12px]"
                      style={{ fontFamily: mono, color: MUTED }}
                    >
                      {item.expiresAt ? formatDate(item.expiresAt) : "Never"}
                    </TableCell>
                    <TableCell className="px-5 py-[14px]">
                      <div className="flex items-center gap-2">
                        {!item.revokedAt && (
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            disabled={revokeKey.isPending}
                            onClick={() =>
                              revokeKey.mutate(item.id, {
                                onSuccess: () => toast.success("API key revoked"),
                                onError: () =>
                                  toast.error("Failed to revoke key"),
                              })
                            }
                            className={cn(rowButton, "gap-1")}
                          >
                            <Ban size={12} />
                            revoke
                          </Button>
                        )}
                        <ConfirmDelete
                          title={`Delete "${item.name}"?`}
                          description="This removes the API key permanently. Any MCP client using it will lose access."
                          disabled={deleteKey.isPending}
                          onConfirm={() =>
                            deleteKey.mutate(item.id, {
                              onSuccess: () => toast.success("API key deleted"),
                              onError: () =>
                                toast.error("Failed to delete key"),
                            })
                          }
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
          </TableBody>
        </Table>
      </div>

      <Dialog open={dialogOpen} onOpenChange={handleOpenChange}>
        <DialogContent
          className="sm:max-w-[540px] bg-[var(--card-surface)] border"
          style={{ borderColor: BORDER }}
        >
          {!createdKey ? (
            <>
              <DialogHeader>
                <DialogTitle style={{ color: TEXT }}>Create API key</DialogTitle>
                <DialogDescription style={{ color: MUTED }}>
                  Each key grants full admin access to the MCP endpoint.
                </DialogDescription>
              </DialogHeader>
              <form
                id="create-api-key-form"
                onSubmit={handleCreate}
                className="flex flex-col gap-4 py-1"
              >
                <div className="flex flex-col gap-2">
                  <Label
                    htmlFor="dialog-api-key-name"
                    className="font-mono text-[11px] font-normal text-[var(--subtle)]"
                  >
                    Name
                  </Label>
                  <Input
                    id="dialog-api-key-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Claude Desktop"
                    maxLength={80}
                    autoFocus
                    className={cn(formField, "h-auto px-3 py-[9px] text-[13px]")}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <Label
                    htmlFor="dialog-api-key-expiry"
                    className="font-mono text-[11px] font-normal text-[var(--subtle)]"
                  >
                    Expires (optional)
                  </Label>
                  <Input
                    id="dialog-api-key-expiry"
                    type="date"
                    value={expiresAt}
                    onChange={(e) => setExpiresAt(e.target.value)}
                    className={cn(formField, "h-auto px-3 py-[8px] text-[13px]")}
                  />
                </div>
              </form>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleOpenChange(false)}
                  className="font-mono text-[12px]"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  form="create-api-key-form"
                  disabled={createKey.isPending}
                  className={cn(saveButton, "h-auto py-[8px] px-4")}
                >
                  {createKey.isPending ? "Creating…" : "Create key"}
                </Button>
              </DialogFooter>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle style={{ color: TEXT }}>API key created</DialogTitle>
                <DialogDescription style={{ color: MUTED }}>
                  Copy this key now. It will not be shown again.
                </DialogDescription>
              </DialogHeader>
              <div className="flex flex-col gap-4 py-1">
                <div className="flex items-center gap-2">
                  <code
                    className="flex-1 overflow-x-auto rounded-[8px] border px-3 py-2 text-[12px] bg-[var(--bg)]"
                    style={{ fontFamily: mono, borderColor: BORDER, color: TEXT }}
                  >
                    {createdKey.key}
                  </code>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => copyText(createdKey.key, "key")}
                    className="h-auto py-2 px-3 font-mono text-[12px] gap-1.5 shrink-0"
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
                      MCP client config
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
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  onClick={() => handleOpenChange(false)}
                  className={cn(saveButton, "h-auto py-[8px] px-4")}
                >
                  Done
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
