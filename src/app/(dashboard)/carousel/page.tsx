"use client";

import { useState, type FormEvent } from "react";
import { ArrowDown, ArrowUp, GalleryHorizontalEnd, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { ImageUploader } from "@/components/media/ImageUploader";
import { Button } from "@/components/ui/Button";
import { Badge, Card, EmptyState, ErrorNotice, PageHeader } from "@/components/ui/Display";
import { Field, Input, Select, Switch } from "@/components/ui/Form";
import { ConfirmDialog, Modal } from "@/components/ui/Modal";
import { PageLoader } from "@/components/ui/Spinner";
import { useSubscription } from "@/lib/hooks";
import { thumbnailUrl } from "@/lib/media";
import { subscribeProducts } from "@/lib/services/products";
import { createSlide, deleteSlide, reorderSlides, setSlideActive, subscribeSlides, updateSlide } from "@/lib/services/slides";
import { getErrorMessage } from "@/lib/utils";
import type { Product, Slide, SlideInput } from "@/types";

const EMPTY_SLIDE: SlideInput = {
  eyebrow: "",
  title: "",
  subtitle: "",
  imageUrl: null,
  imagePublicId: null,
  ctaLabel: "Explore",
  ctaHref: "/products",
  active: true,
};

/**
 * Manages the centred banner carousel on the website's homepage (below the category grid).
 * When no active slides exist the website falls back to featured products.
 */
export default function CarouselPage() {
  const { data: slides, isLoading, error } = useSubscription<Slide[]>(subscribeSlides, []);
  const [editing, setEditing] = useState<Slide | "new" | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Slide | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const move = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= slides.length) return;
    const ids = slides.map((slide) => slide.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    try {
      await reorderSlides(ids);
    } catch (moveError) {
      toast.error(getErrorMessage(moveError));
    }
  };

  const toggleActive = async (slide: Slide) => {
    try {
      await setSlideActive(slide.id, !slide.active);
    } catch (toggleError) {
      toast.error(getErrorMessage(toggleError));
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setIsDeleting(true);
    try {
      await deleteSlide(pendingDelete);
      toast.success("Slide deleted.");
      setPendingDelete(null);
    } catch (deleteError) {
      toast.error(getErrorMessage(deleteError));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Homepage carousel"
        description="Banners appear in this order in the centred carousel below the homepage categories. Without active slides, featured products are shown."
        actions={
          <Button onClick={() => setEditing("new")}>
            <Plus className="h-4 w-4" /> Add slide
          </Button>
        }
      />

      {error && <ErrorNotice error={error} />}

      {isLoading ? (
        <PageLoader />
      ) : slides.length === 0 ? (
        <EmptyState
          icon={<GalleryHorizontalEnd className="h-5 w-5" />}
          title="No slides yet"
          description="Add a slide with a wide image, a headline and a link."
          action={
            <Button onClick={() => setEditing("new")}>
              <Plus className="h-4 w-4" /> Add slide
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-3">
          {slides.map((slide, index) => (
            <Card key={slide.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
              <div className="aspect-[16/9] w-full shrink-0 overflow-hidden rounded-md bg-mist sm:w-48">
                {slide.imageUrl && (
                  <img src={thumbnailUrl(slide.imageUrl, 400, 225)} alt="" className="h-full w-full object-cover" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-[12px] font-bold text-muted">#{index + 1}</span>
                  {slide.active ? <Badge tone="success">Active</Badge> : <Badge>Inactive</Badge>}
                </div>
                <p className="mt-1 truncate font-bold">{slide.title || "Untitled slide"}</p>
                <p className="truncate text-sm text-muted">{slide.subtitle || "—"}</p>
                {slide.ctaHref && (
                  <p className="mt-1 truncate text-[13px] text-ink-soft">
                    {slide.ctaLabel || "Explore"} → {slide.ctaHref}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-1 sm:flex-col sm:items-end lg:flex-row lg:items-center">
                <Switch checked={slide.active} onChange={() => void toggleActive(slide)} label="Active" />
                <div className="ml-auto flex gap-1 sm:ml-0">
                  <SlideAction label="Move up" onClick={() => void move(index, -1)} disabled={index === 0}>
                    <ArrowUp className="h-4 w-4" />
                  </SlideAction>
                  <SlideAction label="Move down" onClick={() => void move(index, 1)} disabled={index === slides.length - 1}>
                    <ArrowDown className="h-4 w-4" />
                  </SlideAction>
                  <SlideAction label="Edit" onClick={() => setEditing(slide)}>
                    <Pencil className="h-4 w-4" />
                  </SlideAction>
                  <SlideAction label="Delete" onClick={() => setPendingDelete(slide)}>
                    <Trash2 className="h-4 w-4" />
                  </SlideAction>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {editing && (
        <SlideFormModal
          slide={editing === "new" ? null : editing}
          existingSlides={slides}
          onClose={() => setEditing(null)}
        />
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete slide?"
        message="The slide and its image will be permanently removed from the carousel."
        isLoading={isDeleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </>
  );
}

function SlideAction({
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
    <Button variant="ghost" size="sm" onClick={onClick} disabled={disabled} aria-label={label} title={label} className="w-8 px-0">
      {children}
    </Button>
  );
}

interface SlideFormModalProps {
  slide: Slide | null;
  existingSlides: Slide[];
  onClose: () => void;
}

function SlideFormModal({ slide, existingSlides, onClose }: SlideFormModalProps) {
  const { data: products } = useSubscription<Product[]>(subscribeProducts, []);
  const [values, setValues] = useState<SlideInput>(slide ?? EMPTY_SLIDE);
  const [errors, setErrors] = useState<Partial<Record<"title" | "image", string>>>({});
  const [isSaving, setIsSaving] = useState(false);

  const update = <K extends keyof SlideInput>(key: K, value: SlideInput[K]) =>
    setValues((previous) => ({ ...previous, [key]: value }));

  const images = values.imageUrl ? [{ url: values.imageUrl, publicId: values.imagePublicId ?? "" }] : [];

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: typeof errors = {};
    if (!values.title.trim()) nextErrors.title = "Enter a headline.";
    if (!values.imageUrl) nextErrors.image = "Upload a slide image.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSaving(true);
    try {
      if (slide) await updateSlide(slide, values);
      else await createSlide(values, existingSlides);
      toast.success(slide ? "Slide updated." : "Slide added.");
      onClose();
    } catch (error) {
      toast.error(getErrorMessage(error));
      setIsSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={slide ? "Edit slide" : "Add slide"}
      description="Use a wide landscape image (at least 1920 × 1080) for the best result."
      size="lg"
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        <div>
          <p className="mb-1.5 text-[13px] font-semibold">
            Image<span className="ml-0.5 text-red-600">*</span>
          </p>
          <ImageUploader
            folder="slides"
            maxImages={1}
            aspect="wide"
            value={images}
            onChange={(next) => {
              update("imageUrl", next[0]?.url ?? null);
              update("imagePublicId", next[0]?.publicId ?? null);
            }}
            invalid={Boolean(errors.image)}
          />
          {errors.image && <p className="mt-1.5 text-[13px] text-red-600">{errors.image}</p>}
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Eyebrow" htmlFor="eyebrow" hint="Small label above the headline, e.g. “Festive 2026”.">
            <Input id="eyebrow" value={values.eyebrow} maxLength={40} onChange={(e) => update("eyebrow", e.target.value)} />
          </Field>
          <Field label="Headline" htmlFor="slide-title" error={errors.title} required>
            <Input
              id="slide-title"
              value={values.title}
              maxLength={90}
              invalid={Boolean(errors.title)}
              onChange={(e) => update("title", e.target.value)}
            />
          </Field>
        </div>

        <Field label="Supporting text" htmlFor="subtitle">
          <Input id="subtitle" value={values.subtitle} maxLength={180} onChange={(e) => update("subtitle", e.target.value)} />
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Button label" htmlFor="cta-label">
            <Input id="cta-label" value={values.ctaLabel} maxLength={30} onChange={(e) => update("ctaLabel", e.target.value)} />
          </Field>
          <Field label="Button link" htmlFor="cta-href" hint="A page path like /products or a full URL.">
            <Input id="cta-href" value={values.ctaHref} onChange={(e) => update("ctaHref", e.target.value)} />
          </Field>
        </div>

        <Field label="Link to a product instead" htmlFor="product-link" hint="Fills in the button link for you.">
          <Select
            id="product-link"
            value=""
            onChange={(event) => {
              const product = products.find((item) => item.id === event.target.value);
              if (product) {
                update("ctaHref", `/products/${product.slug}`);
                if (!values.ctaLabel || values.ctaLabel === "Explore") update("ctaLabel", "View product");
              }
            }}
          >
            <option value="">Choose a product…</option>
            {products
              .filter((product) => product.visible)
              .map((product) => (
                <option key={product.id} value={product.id}>
                  {product.title}
                </option>
              ))}
          </Select>
        </Field>

        <Switch checked={values.active} onChange={(checked) => update("active", checked)} label="Active" description="Inactive slides are kept but not shown." />

        <div className="flex justify-end gap-2 border-t border-line pt-5">
          <Button variant="secondary" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSaving}>
            {slide ? "Save slide" : "Add slide"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
