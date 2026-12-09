"use client";

import { useRef, useState, type DragEvent } from "react";
import { ArrowLeft, ArrowRight, ImagePlus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Spinner } from "@/components/ui/Spinner";
import { ACCEPTED_IMAGE_TYPES, MAX_IMAGE_SIZE_MB, thumbnailUrl, uploadImage } from "@/lib/media";
import { cn, getErrorMessage } from "@/lib/utils";
import type { MediaFolder, UploadedImage } from "@/types";

interface ImageUploaderProps {
  value: UploadedImage[];
  onChange: (images: UploadedImage[]) => void;
  folder: MediaFolder;
  /** Maximum number of images (1 = single-image mode). */
  maxImages?: number;
  aspect?: "square" | "wide";
  invalid?: boolean;
}

/**
 * Drag-and-drop / click-to-upload image manager.
 * Files upload straight to Cloudinary; the first image is used as the cover.
 * Removing an image here only detaches it — the parent form deletes it from
 * Cloudinary after a successful save.
 */
export function ImageUploader({ value, onChange, folder, maxImages = 8, aspect = "square", invalid }: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploadingCount, setUploadingCount] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const remaining = maxImages - value.length;
  const canAddMore = remaining > 0;

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList?.length) return;
    const files = Array.from(fileList).slice(0, remaining);
    if (fileList.length > remaining) toast.info(`Only ${maxImages} image${maxImages > 1 ? "s" : ""} allowed.`);

    setUploadingCount((count) => count + files.length);
    const uploaded: UploadedImage[] = [];
    for (const file of files) {
      try {
        uploaded.push(await uploadImage(file, folder));
      } catch (error) {
        toast.error(`${file.name}: ${getErrorMessage(error)}`);
      } finally {
        setUploadingCount((count) => count - 1);
      }
    }
    if (uploaded.length > 0) onChange([...value, ...uploaded].slice(0, maxImages));
  };

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= value.length) return;
    const next = [...value];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  const remove = (index: number) => onChange(value.filter((_, i) => i !== index));

  const onDrop = (event: DragEvent<HTMLButtonElement>) => {
    event.preventDefault();
    setIsDragging(false);
    void handleFiles(event.dataTransfer.files);
  };

  const tileAspect = aspect === "wide" ? "aspect-[16/9]" : "aspect-square";
  const isSingle = maxImages === 1;

  return (
    <div>
      <div className={cn("grid gap-3", isSingle ? "grid-cols-1" : "grid-cols-3 sm:grid-cols-4")}>
        {value.map((image, index) => (
          <div key={image.publicId || image.url} className={cn("group relative overflow-hidden rounded-md border border-line bg-mist", tileAspect)}>
            <img
              src={thumbnailUrl(image.url, isSingle ? 800 : 320)}
              alt=""
              className="h-full w-full object-cover"
            />
            {!isSingle && index === 0 && (
              <span className="absolute left-1.5 top-1.5 rounded-sm bg-ink px-1.5 py-0.5 text-[11px] font-bold text-white">
                Cover
              </span>
            )}
            <div className="absolute inset-x-0 bottom-0 flex justify-between gap-1 bg-linear-to-t from-ink/70 to-transparent p-1.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
              {!isSingle ? (
                <div className="flex gap-1">
                  <TileButton label="Move left" onClick={() => move(index, -1)} disabled={index === 0}>
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </TileButton>
                  <TileButton label="Move right" onClick={() => move(index, 1)} disabled={index === value.length - 1}>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </TileButton>
                </div>
              ) : (
                <span />
              )}
              <TileButton label="Remove image" onClick={() => remove(index)}>
                <Trash2 className="h-3.5 w-3.5" />
              </TileButton>
            </div>
          </div>
        ))}

        {Array.from({ length: uploadingCount }).map((_, index) => (
          <div
            key={`uploading-${index}`}
            className={cn("flex items-center justify-center rounded-md border border-line bg-mist text-muted", tileAspect)}
          >
            <Spinner />
          </div>
        ))}

        {canAddMore && uploadingCount === 0 && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            onDragOver={(event) => {
              event.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={onDrop}
            className={cn(
              "flex flex-col items-center justify-center gap-2 rounded-md border border-dashed px-3 text-center text-[13px] text-muted transition-colors",
              tileAspect,
              isDragging ? "border-ink bg-mist text-ink" : invalid ? "border-red-400" : "border-line hover:border-ink-soft hover:text-ink",
            )}
          >
            <ImagePlus className="h-6 w-6" strokeWidth={1.5} />
            <span className="font-semibold">{isSingle ? "Upload image" : "Add images"}</span>
            <span className="hidden text-[12px] sm:block">Drag & drop or click</span>
          </button>
        )}
      </div>

      <p className="mt-2 text-[12px] text-muted">
        JPG, PNG, WebP or AVIF · up to {MAX_IMAGE_SIZE_MB} MB
        {!isSingle && ` · ${value.length}/${maxImages} images · first image is the cover`}
      </p>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_IMAGE_TYPES.join(",")}
        multiple={!isSingle}
        hidden
        onChange={(event) => {
          void handleFiles(event.target.files);
          event.target.value = "";
        }}
      />
    </div>
  );
}

function TileButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="inline-flex h-7 w-7 items-center justify-center rounded-sm bg-white/95 text-ink hover:bg-white disabled:opacity-40"
    >
      {children}
    </button>
  );
}
