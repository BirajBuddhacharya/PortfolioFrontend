"use client";

import { useMemo, useState } from "react";
import { format } from "date-fns";
import { toast } from "sonner";
import { Ban, CalendarIcon, Check, Copy } from "lucide-react";
import { Button } from "@/components/components/ui/button";
import { Badge } from "@/components/components/ui/badge";
import { Input } from "@/components/components/ui/input";
import { Label } from "@/components/components/ui/label";
import { Skeleton } from "@/components/components/ui/skeleton";
import { Calendar } from "@/components/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/components/ui/popover";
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

type KeyStatus = "active" | "revoked" | "expired";
const STATUS_FILTERS: ("all" | KeyStatus)[] = [
  "all",
  "active",
  "revoked",
  "expired",
];

function getStatus(key: ApiKey): KeyStatus {
  if (key.revokedAt) return "revoked";
  if (key.expiresAt && new Date(key.expiresAt).getTime() <= Date.now()) {
    return "expired";
  }
  return "active";
}

function formatDate(value: string | null): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getMcpBaseUrl(): string {
  const apiBase =
    process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:3007/api/v1";
  return apiBase.replace(/\/api\/v1\/?$/, "") + "/mcp";
}

const STATUS_BADGE_CLASS: Record<KeyStatus, string> = {
  active:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
  revoked:
    "border-red-500/30 bg-red-500/10 text-red-400",
  expired:
    "border-border bg-[var(--hover-bg-subtle)] text-[var(--text-muted)]",
};

export default function AdminApiKeysPage() {
  const { data: keys = [], isPending } = useApiKeys();
  const createKey = useCreateApiKey();
  const revokeKey = useRevokeApiKey();
  const deleteKey = useDeleteApiKey();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | KeyStatus>("all");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [name, setName] = useState("");
  const [expiresDate, setExpiresDate] = useState<Date | undefined>(undefined);
  const [calendarMonth, setCalendarMonth] = useState<Date>(new Date());
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [createdKey, setCreatedKey] = useState<CreatedApiKey | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedConfig, setCopiedConfig] = useState(false);

  const mcpUrl = getMcpBaseUrl();

  const filteredKeys = useMemo(() => {
    const q = search.trim().toLowerCase();
    return keys.filter((item) => {
      const status = getStatus(item);
      if (statusFilter !== "all" && status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.prefix.toLowerCase().includes(q)
      );
    });
  }, [keys, search, statusFilter]);

  const handleOpenChange = (open: boolean) => {
    setDialogOpen(open);
    if (!open) {
      setName("");
      setExpiresDate(undefined);
      setCalendarOpen(false);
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
        ...(expiresDate
          ? {
              expiresAt: new Date(
                `${format(expiresDate, "yyyy-MM-dd")}T23:59:59.999Z`,
              ).toISOString(),
            }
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

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <SectionLabel>all api keys</SectionLabel>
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

      {/* Search + filter */}
      <div className="flex gap-3 mb-4 items-center flex-wrap">
        <Input
          placeholder="Search keys…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={cn(
            formField,
            "h-auto px-3 py-[7px] text-[13px] max-w-[220px]",
          )}
        />
        <div className="flex gap-1">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className="px-3 py-[5px] rounded-[7px] text-[11px] border transition-colors duration-150 cursor-pointer"
              style={{
                fontFamily: mono,
                background:
                  statusFilter === s ? "rgba(255,107,107,0.12)" : "transparent",
                borderColor:
                  statusFilter === s ? "rgba(255,107,107,0.4)" : BORDER,
                color: statusFilter === s ? "#FF6B6B" : MUTED,
              }}
            >
              {s}
            </button>
          ))}
        </div>
        <span
          className="text-[11.5px] sm:ml-auto"
          style={{ fontFamily: mono, color: MUTED }}
        >
          {mcpUrl}
        </span>
      </div>

      <div
        className="rounded-[16px] border overflow-hidden"
        style={{ borderColor: BORDER }}
      >
        <div className="overflow-x-auto">
          <Table className="min-w-[640px]">
            <TableHeader>
              <TableRow className="bg-[var(--hover-bg-subtle)] hover:bg-[var(--hover-bg-subtle)]">
                {[
                  "Name",
                  "Prefix",
                  "Created",
                  "Last used",
                  "Expires",
                  "Status",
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
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell className="px-5 py-[14px]">
                      <Skeleton className="h-4 w-[140px]" />
                    </TableCell>
                    <TableCell className="px-5 py-[14px]">
                      <Skeleton className="h-4 w-[100px]" />
                    </TableCell>
                    <TableCell className="px-5 py-[14px]">
                      <Skeleton className="h-4 w-[80px]" />
                    </TableCell>
                    <TableCell className="px-5 py-[14px]">
                      <Skeleton className="h-4 w-[70px]" />
                    </TableCell>
                    <TableCell className="px-5 py-[14px]">
                      <Skeleton className="h-4 w-[80px]" />
                    </TableCell>
                    <TableCell className="px-5 py-[14px]">
                      <Skeleton className="h-6 w-[65px] rounded-full" />
                    </TableCell>
                    <TableCell className="px-5 py-[14px]">
                      <Skeleton className="h-7 w-[90px]" />
                    </TableCell>
                  </TableRow>
                ))}

              {!isPending && filteredKeys.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="py-16">
                    <div className="flex flex-col items-center gap-3">
                      <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
                        <rect
                          x="3"
                          y="3"
                          width="30"
                          height="30"
                          rx="6"
                          stroke="currentColor"
                          className="text-[var(--faint)]"
                          strokeWidth="1.5"
                        />
                        <path
                          d="M10 13h16M10 18h16M10 23h10"
                          stroke="currentColor"
                          className="text-[var(--dim)]"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                        />
                      </svg>
                      <span
                        className="text-[12px]"
                        style={{ fontFamily: mono, color: MUTED }}
                      >
                        {search || statusFilter !== "all"
                          ? "No matching keys"
                          : "No API keys yet."}
                      </span>
                    </div>
                  </TableCell>
                </TableRow>
              )}

              {!isPending &&
                filteredKeys.map((item) => {
                  const status = getStatus(item);
                  return (
                    <TableRow key={item.id}>
                      <TableCell
                        className="px-5 py-[14px] text-[13px] font-medium"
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
                        {formatDate(item.expiresAt)}
                      </TableCell>
                      <TableCell className="px-5 py-[14px]">
                        <Badge
                          variant="outline"
                          className={cn(
                            "px-[9px] py-[3px] font-mono text-[10.5px] font-normal",
                            STATUS_BADGE_CLASS[status],
                          )}
                        >
                          {status}
                        </Badge>
                      </TableCell>
                      <TableCell className="px-5 py-[14px]">
                        <div className="flex gap-2">
                          {!item.revokedAt && (
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
                              disabled={revokeKey.isPending}
                              onClick={() =>
                                revokeKey.mutate(item.id, {
                                  onSuccess: () =>
                                    toast.success("API key revoked"),
                                  onError: () =>
                                    toast.error("Failed to revoke key"),
                                })
                              }
                              className={cn(rowButton, "px-2 gap-1")}
                            >
                              <Ban size={12} />
                              revoke
                            </Button>
                          )}
                          <ConfirmDelete
                            title="Delete this API key?"
                            description={`"${item.name}" will be permanently deleted.`}
                            disabled={deleteKey.isPending}
                            onConfirm={() =>
                              deleteKey.mutate(item.id, {
                                onSuccess: () =>
                                  toast.success("API key deleted"),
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
      </div>

      <Dialog open={dialogOpen} onOpenChange={handleOpenChange}>
        <DialogContent
          className="sm:max-w-[660px] bg-[var(--card-surface)] border"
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
                  <Label className="font-mono text-[11px] font-normal text-[var(--subtle)]">
                    Expires (optional)
                  </Label>
                  <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        className={cn(
                          formField,
                          "h-auto w-full justify-start gap-2 px-3 py-[9px] font-mono text-[13px] font-normal",
                          !expiresDate && "text-[var(--dim)]",
                        )}
                      >
                        <CalendarIcon size={14} className="shrink-0 opacity-70" />
                        {expiresDate
                          ? format(expiresDate, "MMM d, yyyy")
                          : "No expiration"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={expiresDate}
                        onSelect={(date) => {
                          setExpiresDate(date);
                          if (date) {
                            setCalendarMonth(date);
                            setCalendarOpen(false);
                          }
                        }}
                        month={calendarMonth}
                        onMonthChange={setCalendarMonth}
                        disabled={{ before: today }}
                      />
                      <div className="flex items-center justify-between border-t border-border px-3 py-2">
                        {expiresDate ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setExpiresDate(undefined);
                              setCalendarOpen(false);
                            }}
                            className="h-7 px-2 font-mono text-[11px] text-[var(--subtle)]"
                          >
                            Clear
                          </Button>
                        ) : (
                          <span />
                        )}
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setCalendarOpen(false)}
                          className="h-7 px-2 font-mono text-[11px]"
                        >
                          Done
                        </Button>
                      </div>
                    </PopoverContent>
                  </Popover>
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
              <div className="flex flex-col gap-4 py-1 min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                  <code
                    className="flex-1 min-w-0 overflow-x-auto rounded-[8px] border px-3 py-2 text-[12px] whitespace-nowrap bg-[var(--bg)]"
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

                <div className="flex flex-col gap-2 min-w-0">
                  <div className="flex items-center justify-between gap-2">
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
                      className="font-mono text-[11px] gap-1 shrink-0"
                    >
                      {copiedConfig ? <Check size={12} /> : <Copy size={12} />}
                      {copiedConfig ? "Copied" : "Copy snippet"}
                    </Button>
                  </div>
                  <pre
                    className="w-full max-w-full overflow-x-auto rounded-[8px] border p-3 text-[11.5px] leading-relaxed bg-[var(--bg)]"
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
