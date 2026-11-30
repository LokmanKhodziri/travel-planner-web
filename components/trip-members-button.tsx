"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import type { ApiTripMember, TripRole } from "@/types/api";
import { Button } from "./ui/button";
import {
  Crown,
  Eye,
  LogOut,
  Pencil,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";

interface TripMembersButtonProps {
  tripId: string;
  tripTitle: string;
  role: TripRole;
  currentUserId: string;
}

const ROLE_LABELS: Record<TripRole, string> = {
  OWNER: "Owner",
  EDITOR: "Editor",
  VIEWER: "Viewer",
};

const ROLE_STYLES: Record<TripRole, string> = {
  OWNER: "border-amber-200 bg-amber-50 text-amber-800",
  EDITOR: "border-blue-200 bg-blue-50 text-blue-800",
  VIEWER: "border-gray-200 bg-gray-50 text-gray-700",
};

function initials(name: string | null, email: string) {
  const source = name?.trim() || email;
  return source
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export default function TripMembersButton({
  tripId,
  tripTitle,
  role,
  currentUserId,
}: TripMembersButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [members, setMembers] = useState<ApiTripMember[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [inviteIdentifier, setInviteIdentifier] = useState("");
  const [inviteRole, setInviteRole] = useState<"EDITOR" | "VIEWER">("VIEWER");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [inviting, setInviting] = useState(false);

  const isOwner = role === "OWNER";

  const loadMembers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setMembers(await api.getTripMembers(tripId));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load trip members");
    } finally {
      setLoading(false);
    }
  }, [tripId]);

  useEffect(() => {
    if (open) void loadMembers();
  }, [open, loadMembers]);

  async function handleInvite(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setInviting(true);
    setError(null);
    try {
      const identifier = inviteIdentifier.trim().toLowerCase();
      const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier);
      const member = await api.addTripMember(tripId, {
        ...(isEmail
          ? { email: identifier }
          : { username: identifier.replace(/^@/, "") }),
        role: inviteRole,
      });
      setMembers((previous) => [...previous, member]);
      setInviteIdentifier("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not add that person");
    } finally {
      setInviting(false);
    }
  }

  async function handleRoleChange(
    member: ApiTripMember,
    nextRole: "EDITOR" | "VIEWER",
  ) {
    setBusyId(member.id);
    setError(null);
    try {
      const updated = await api.updateTripMember(tripId, member.id, nextRole);
      setMembers((previous) =>
        previous.map((item) => (item.id === updated.id ? updated : item)),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not change that role");
    } finally {
      setBusyId(null);
    }
  }

  async function handleRemove(member: ApiTripMember) {
    const label = member.user.name ?? member.user.email;
    const leaving = member.user.id === currentUserId;
    if (
      !window.confirm(
        leaving
          ? "Leave this trip? You will lose access until you are invited again."
          : `Remove ${label} from this trip?`,
      )
    ) {
      return;
    }
    setBusyId(member.id);
    setError(null);
    try {
      await api.removeTripMember(tripId, member.id);
      if (leaving) {
        router.push("/dashboard");
        router.refresh();
        return;
      }
      setMembers((previous) =>
        previous.filter((item) => item.id !== member.id),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not remove that member");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={() => setOpen(true)}
        className="w-10 px-0 sm:w-auto sm:px-4"
        aria-label={`Members of ${tripTitle}`}
      >
        <Users className="h-4 w-4" />
        <span className="hidden sm:inline">Members</span>
      </Button>

      {open && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="trip-members-title"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-gray-200 bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-700">
                  Trip members
                </p>
                <h2
                  id="trip-members-title"
                  className="mt-1 text-xl font-bold text-gray-900"
                >
                  {tripTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                aria-label="Close members dialog"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-3 text-sm leading-6 text-gray-600">
              Editors can change the trip. Viewers can read it and leave
              suggestions but cannot edit.
            </p>

            {error && (
              <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}

            {isOwner && (
              <form
                onSubmit={handleInvite}
                className="mt-5 space-y-3 rounded-xl border border-gray-200 bg-gray-50 p-3"
              >
                <p className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                  <UserPlus className="h-4 w-4" />
                  Add someone
                </p>
                <input
                  type="text"
                  required
                  value={inviteIdentifier}
                  onChange={(event) => setInviteIdentifier(event.target.value)}
                  placeholder="Email or @username"
                  className="field"
                  aria-label="Member email or username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                />
                <div className="flex gap-2">
                  <select
                    value={inviteRole}
                    onChange={(event) =>
                      setInviteRole(event.target.value as "EDITOR" | "VIEWER")
                    }
                    className="field min-w-0 flex-1"
                    aria-label="Member role"
                  >
                    <option value="VIEWER">Viewer</option>
                    <option value="EDITOR">Editor</option>
                  </select>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={inviting || !inviteIdentifier.trim()}
                  >
                    {inviting ? "Adding…" : "Add"}
                  </Button>
                </div>
                <p className="text-xs text-gray-500">
                  They need a Musafir-Go account first. Use their email or
                  @username.
                </p>
              </form>
            )}

            <div className="mt-5 space-y-3">
              {loading ? (
                <p className="text-sm text-gray-500">Loading members…</p>
              ) : (
                members.map((member) => {
                  const isMe = member.user.id === currentUserId;
                  const canRemove =
                    member.role !== "OWNER" && (isOwner || isMe);

                  return (
                    <div
                      key={member.id}
                      className="flex items-start gap-3 rounded-xl border border-gray-200 p-3"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">
                        {initials(member.user.name, member.user.email)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-gray-900">
                          {member.user.name ?? member.user.email}
                          {isMe && (
                            <span className="ml-2 text-xs font-normal text-gray-500">
                              You
                            </span>
                          )}
                        </p>
                        {member.user.username && (
                          <Link
                            href={`/u/${member.user.username}`}
                            className="block truncate text-xs font-semibold text-blue-700 hover:underline"
                          >
                            @{member.user.username}
                          </Link>
                        )}
                        <p className="truncate text-xs text-gray-500">
                          {member.user.email}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          {isOwner && member.role !== "OWNER" ? (
                            <select
                              value={member.role}
                              disabled={busyId === member.id}
                              onChange={(event) =>
                                void handleRoleChange(
                                  member,
                                  event.target.value as "EDITOR" | "VIEWER",
                                )
                              }
                              className="rounded-lg border border-gray-200 bg-white px-2 py-1 text-xs font-medium text-gray-700"
                              aria-label={`Role for ${member.user.email}`}
                            >
                              <option value="VIEWER">Viewer</option>
                              <option value="EDITOR">Editor</option>
                            </select>
                          ) : (
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${ROLE_STYLES[member.role]}`}
                            >
                              {member.role === "OWNER" ? (
                                <Crown className="h-3 w-3" />
                              ) : member.role === "EDITOR" ? (
                                <Pencil className="h-3 w-3" />
                              ) : (
                                <Eye className="h-3 w-3" />
                              )}
                              {ROLE_LABELS[member.role]}
                            </span>
                          )}
                          {canRemove && (
                            <button
                              type="button"
                              disabled={busyId === member.id}
                              onClick={() => void handleRemove(member)}
                              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-red-600 hover:bg-red-50 disabled:opacity-50"
                            >
                              {isMe ? (
                                <>
                                  <LogOut className="h-3 w-3" /> Leave
                                </>
                              ) : (
                                <>
                                  <Trash2 className="h-3 w-3" /> Remove
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
