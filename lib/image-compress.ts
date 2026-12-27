/** Downscale a bill photo before sending it to the vision model. */
export async function compressImage(
  file: File,
  maxSize = 1600,
  quality = 0.82,
  label = "bill or receipt",
): Promise<Blob> {
  if (!file.type.startsWith("image/")) {
    throw new Error(`Choose a photo of a ${label}.`);
  }
  if (file.size > 20 * 1024 * 1024) {
    throw new Error("That photo is too large. Use one under 20 MB.");
  }
  if (file.type === "image/gif") return file;

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) return file;
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", quality),
    );
    return blob ?? file;
  } catch {
    return file;
  }
}
