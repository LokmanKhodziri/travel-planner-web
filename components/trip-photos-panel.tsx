"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Camera, ImagePlus, Loader2, Trash2, X } from "lucide-react";
import { api } from "@/lib/api";
import type { ApiTripPhoto, TripRole } from "@/types/api";
import { Button } from "./ui/button";

interface TripPhotosPanelProps {
  tripId: string;
  role: TripRole;
  currentUserId: string;
}

const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export default function TripPhotosPanel({
  tripId,
  role,
  currentUserId,
}: TripPhotosPanelProps) {
  const [photos, setPhotos] = useState<ApiTripPhoto[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [preview, setPreview] = useState<ApiTripPhoto | null>(null);
  const [editingCaption, setEditingCaption] = useState("");
  const [savingCaption, setSavingCaption] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const canUpload = role !== "VIEWER";
  const isOwner = role === "OWNER";

  const load = useCallback(
    async (nextPage: number, append: boolean) => {
      try {
        const result = await api.getTripPhotos(tripId, nextPage, 24);
        setPhotos((previous) =>
          append ? [...previous, ...result.items] : result.items,
        );
        setTotal(result.total);
        setPage(result.page);
        setTotalPages(result.totalPages);
        setError(null);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not load photos");
      }
    },
    [tripId],
  );

  useEffect(() => {
    setLoading(true);
    void load(1, false).finally(() => setLoading(false));
  }, [load]);

  function canManage(photo: ApiTripPhoto) {
    return isOwner || photo.user.id === currentUserId;
  }

  async function handleFiles(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;

    if (!ACCEPTED.includes(file.type)) {
      setError("Choose a JPEG, PNG, WebP or GIF image.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("Photo must be 5MB or smaller.");
      return;
    }

    setUploading(true);
    setError(null);
    try {
      const uploaded = await api.uploadImage(file);
      const photo = await api.addTripPhoto(tripId, {
        url: uploaded.url,
        key: uploaded.key,
        caption: caption.trim() || undefined,
      });
      setPhotos((previous) => [photo, ...previous]);
      setTotal((previous) => previous + 1);
      setCaption("");
      if (inputRef.current) inputRef.current.value = "";
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not upload the photo");
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(photo: ApiTripPhoto) {
    if (!window.confirm("Delete this photo? This cannot be undone.")) return;

    try {
      await api.deleteTripPhoto(tripId, photo.id);
      setPhotos((previous) => previous.filter((item) => item.id !== photo.id));
      setTotal((previous) => Math.max(0, previous - 1));
      if (preview?.id === photo.id) setPreview(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete the photo");
    }
  }

  async function handleSaveCaption() {
    if (!preview) return;
    setSavingCaption(true);
    setError(null);
    try {
      const updated = await api.updateTripPhoto(
        tripId,
        preview.id,
        editingCaption.trim() || null,
      );
      setPhotos((previous) =>
        previous.map((item) => (item.id === updated.id ? updated : item)),
      );
      setPreview(updated);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save the caption");
    } finally {
      setSavingCaption(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">Trip memories</h2>
          <p className="mt-1 text-sm text-gray-500">
            Photos from the trip, shared with everyone on it.
          </p>
        </div>
        <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-600">
          {photos.length}
          {total > photos.length ? ` of ${total}` : ""} photo
          {total === 1 ? "" : "s"}
        </span>
      </div>

      {canUpload && (
        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
          <p className="text-sm font-semibold text-gray-900">Add a memory</p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input
              ref={inputRef}
              type="file"
              accept={ACCEPTED.join(",")}
              className="hidden"
              onChange={(event) => void handleFiles(event.target.files)}
            />
            <Button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
              className="gap-2"
            >
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ImagePlus className="h-4 w-4" />
              )}
              {uploading ? "Uploading…" : "Choose photo"}
            </Button>
            <input
              type="text"
              value={caption}
              onChange={(event) => setCaption(event.target.value)}
              maxLength={300}
              placeholder="Caption (optional)"
              className="field min-w-0 flex-1"
              aria-label="Photo caption"
            />
          </div>
          <p className="mt-2 text-xs text-gray-500">
            JPEG, PNG, WebP or GIF, up to 5MB.
          </p>
        </div>
      )}

      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="aspect-square animate-pulse rounded-xl bg-gray-100"
            />
          ))}
        </div>
      ) : photos.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 bg-gray-50 py-12">
          <Camera className="h-8 w-8 text-gray-400" />
          <p className="mt-3 text-sm text-gray-500">
            No photos yet.
            {canUpload ? " Add the first memory." : ""}
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {photos.map((photo) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => {
                  setPreview(photo);
                  setEditingCaption(photo.caption ?? "");
                }}
                className="group relative aspect-square overflow-hidden rounded-xl border border-gray-200 bg-gray-100"
                aria-label={`Open photo${photo.caption ? `: ${photo.caption}` : ""}`}
              >
                <Image
                  src={photo.url}
                  alt={photo.caption ?? `Trip photo by ${photo.user.name ?? photo.user.email}`}
                  fill
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                />
                {photo.caption && (
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-2 text-left text-xs font-medium text-white">
                    {photo.caption}
                  </span>
                )}
              </button>
            ))}
          </div>

          {page < totalPages && (
            <div className="flex justify-center">
              <Button
                type="button"
                variant="outline"
                disabled={loadingMore}
                onClick={() => {
                  setLoadingMore(true);
                  void load(page + 1, true).finally(() => setLoadingMore(false));
                }}
              >
                {loadingMore ? "Loading…" : "Load more photos"}
              </Button>
            </div>
          )}
        </>
      )}

      {preview && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Trip photo"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setPreview(null);
          }}
        >
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-gray-900">
                  {preview.user.name ?? preview.user.email}
                </p>
                <p className="text-xs text-gray-500">
                  {new Date(preview.createAt).toLocaleDateString("en-GB")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                aria-label="Close photo"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="relative mt-3 h-[50vh] min-h-64 w-full overflow-hidden rounded-xl bg-black">
              <Image
                src={preview.url}
                alt={preview.caption ?? "Trip photo"}
                fill
                sizes="(max-width: 768px) 100vw, 768px"
                className="object-contain"
              />
            </div>

            {canManage(preview) && (
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={editingCaption}
                  onChange={(event) => setEditingCaption(event.target.value)}
                  maxLength={300}
                  placeholder="Add a caption"
                  className="field min-w-0 flex-1"
                  aria-label="Edit photo caption"
                />
                <Button
                  type="button"
                  onClick={() => void handleSaveCaption()}
                  disabled={savingCaption}
                >
                  {savingCaption ? "Saving…" : "Save caption"}
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  className="gap-2"
                  onClick={() => void handleDelete(preview)}
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </Button>
              </div>
            )}

            {preview.caption && !canManage(preview) && (
              <p className="mt-4 text-sm text-gray-700">{preview.caption}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
