"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Camera } from "lucide-react";
import { api } from "@/lib/api";
import { useUploadThing } from "@/lib/uploadthing";

interface ProfileAvatarProps {
  name: string | null;
  email: string;
  image: string | null;
}

function getInitials(name: string | null, email: string) {
  if (name?.trim()) {
    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("");
  }
  return email.slice(0, 2).toUpperCase();
}

export default function ProfileAvatar({
  name,
  email,
  image: initialImage,
}: ProfileAvatarProps) {
  const router = useRouter();
  const [image, setImage] = useState(initialImage);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { startUpload } = useUploadThing("imageUploader", {
    onUploadBegin: () => {
      setUploading(true);
      setError(null);
      setMessage(null);
    },
    onUploadError: (err) => {
      setUploading(false);
      setError(err.message);
    },
  });

  async function saveImageUrl(nextImage: string | null) {
    setUploading(true);
    setError(null);
    setMessage(null);

    try {
      await api.updateProfile({ image: nextImage });
      setImage(nextImage);
      setMessage(nextImage ? "Photo updated." : "Photo removed.");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update profile photo",
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Choose an image file.");
      return;
    }

    setUploading(true);
    setError(null);
    setMessage(null);
    try {
      const uploaded = await startUpload([file]);
      const uploadedUrl =
        uploaded?.[0]?.ufsUrl ?? (uploaded?.[0] as { url?: string })?.url;
      if (!uploadedUrl) {
        throw new Error("Upload finished but no image URL was returned.");
      }
      await saveImageUrl(uploadedUrl);
    } catch (err) {
      setUploading(false);
      setError(err instanceof Error ? err.message : "Photo upload failed");
    }
  }

  return (
    <div className='flex shrink-0 flex-col items-center gap-2'>
      <div className='relative h-28 w-28'>
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image}
            alt={name ?? email}
            className='h-28 w-28 rounded-full object-cover shadow-lg ring-4 ring-white'
          />
        ) : (
          <div className='flex h-28 w-28 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-emerald-500 text-3xl font-bold text-white shadow-lg ring-4 ring-white'>
            {getInitials(name, email)}
          </div>
        )}

        <label
          className={`absolute -bottom-1 right-0 inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/80 bg-blue-600 px-2.5 py-1.5 text-[11px] font-semibold text-white shadow-md transition hover:bg-blue-700 ${
            uploading ? "pointer-events-none opacity-70" : ""
          }`}
        >
          <Camera className='h-3.5 w-3.5' />
          {uploading ? "Saving…" : "Change"}
          <input
            type='file'
            accept='image/*'
            className='sr-only'
            onChange={(event) => void handleFile(event)}
            disabled={uploading}
          />
        </label>
      </div>

      {image && (
        <button
          type='button'
          disabled={uploading}
          onClick={() => void saveImageUrl(null)}
          className='text-[11px] font-medium text-gray-500 hover:text-red-600 disabled:opacity-60'
        >
          Remove photo
        </button>
      )}

      {message && <p className='text-[11px] text-emerald-700'>{message}</p>}
      {error && (
        <p className='max-w-[180px] text-[11px] text-red-600'>{error}</p>
      )}
    </div>
  );
}
