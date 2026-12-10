"use client";

import { useState, type FormEvent } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, Quote, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/Button";
import { Badge, Card, EmptyState, ErrorNotice, PageHeader } from "@/components/ui/Display";
import { Field, Input, Switch, Textarea } from "@/components/ui/Form";
import { ConfirmDialog, Modal } from "@/components/ui/Modal";
import { PageLoader } from "@/components/ui/Spinner";
import { useSubscription } from "@/lib/hooks";
import {
  createTestimonial,
  deleteTestimonial,
  reorderTestimonials,
  setTestimonialActive,
  subscribeTestimonials,
  updateTestimonial,
} from "@/lib/services/testimonials";
import { getErrorMessage } from "@/lib/utils";
import type { Testimonial, TestimonialInput } from "@/types";

const EMPTY: TestimonialInput = { name: "", role: "", company: "", quote: "", active: true };

/**
 * Manages customer testimonials on the homepage.
 * The section stays hidden on the website until at least one is active.
 */
export default function TestimonialsPage() {
  const { data: testimonials, isLoading, error } = useSubscription<Testimonial[]>(subscribeTestimonials, []);
  const [editing, setEditing] = useState<Testimonial | "new" | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Testimonial | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const run = async (action: () => Promise<void>) => {
    try {
      await action();
    } catch (actionError) {
      toast.error(getErrorMessage(actionError));
    }
  };

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= testimonials.length) return;
    const ids = testimonials.map((item) => item.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    void run(() => reorderTestimonials(ids));
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setIsDeleting(true);
    await run(async () => {
      await deleteTestimonial(pendingDelete.id);
      toast.success("Testimonial deleted.");
      setPendingDelete(null);
    });
    setIsDeleting(false);
  };

  const addButton = (
    <Button onClick={() => setEditing("new")}>
      <Plus className="h-4 w-4" /> Add testimonial
    </Button>
  );

  return (
    <>
      <PageHeader
        title="Testimonials"
        description="Real feedback from your customers, shown on the homepage. Add only quotes you have permission to publish."
        actions={addButton}
      />

      {error && <ErrorNotice error={error} />}

      {isLoading ? (
        <PageLoader />
      ) : testimonials.length === 0 ? (
        <EmptyState
          icon={<Quote className="h-5 w-5" />}
          title="No testimonials yet"
          description="The testimonials section appears on the website once you add one."
          action={addButton}
        />
      ) : (
        <div className="flex flex-col gap-3">
          {testimonials.map((item, index) => (
            <Card key={item.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold">{item.name}</p>
                  <span className="text-sm text-muted">{[item.role, item.company].filter(Boolean).join(", ")}</span>
                  {item.active ? <Badge tone="success">Shown</Badge> : <Badge>Hidden</Badge>}
                </div>
                <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-ink-soft">“{item.quote}”</p>
              </div>
              <div className="flex items-center gap-1">
                <Switch checked={item.active} onChange={(active) => void run(() => setTestimonialActive(item.id, active))} label="Shown" />
                <IconAction label="Move up" onClick={() => move(index, -1)} disabled={index === 0}>
                  <ArrowUp className="h-4 w-4" />
                </IconAction>
                <IconAction label="Move down" onClick={() => move(index, 1)} disabled={index === testimonials.length - 1}>
                  <ArrowDown className="h-4 w-4" />
                </IconAction>
                <IconAction label="Edit" onClick={() => setEditing(item)}>
                  <Pencil className="h-4 w-4" />
                </IconAction>
                <IconAction label="Delete" onClick={() => setPendingDelete(item)}>
                  <Trash2 className="h-4 w-4" />
                </IconAction>
              </div>
            </Card>
          ))}
        </div>
      )}

      {editing && (
        <TestimonialFormModal
          testimonial={editing === "new" ? null : editing}
          existing={testimonials}
          onClose={() => setEditing(null)}
        />
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete testimonial?"
        message="This quote will be permanently removed."
        isLoading={isDeleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </>
  );
}

function IconAction({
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

function TestimonialFormModal({
  testimonial,
  existing,
  onClose,
}: {
  testimonial: Testimonial | null;
  existing: Testimonial[];
  onClose: () => void;
}) {
  const [values, setValues] = useState<TestimonialInput>(testimonial ?? EMPTY);
  const [errors, setErrors] = useState<Partial<Record<"name" | "quote", string>>>({});
  const [isSaving, setIsSaving] = useState(false);

  const update = <K extends keyof TestimonialInput>(key: K, value: TestimonialInput[K]) =>
    setValues((previous) => ({ ...previous, [key]: value }));

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: typeof errors = {};
    if (values.name.trim().length < 2) nextErrors.name = "Enter the person's name.";
    if (values.quote.trim().length < 10) nextErrors.quote = "Enter the quote (at least 10 characters).";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSaving(true);
    try {
      if (testimonial) await updateTestimonial(testimonial.id, values);
      else await createTestimonial(values, existing);
      toast.success(testimonial ? "Testimonial updated." : "Testimonial added.");
      onClose();
    } catch (saveError) {
      toast.error(getErrorMessage(saveError));
      setIsSaving(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={testimonial ? "Edit testimonial" : "Add testimonial"} size="lg">
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        <Field label="Quote" htmlFor="quote" error={errors.quote} required>
          <Textarea
            id="quote"
            value={values.quote}
            maxLength={600}
            invalid={Boolean(errors.quote)}
            onChange={(event) => update("quote", event.target.value)}
          />
        </Field>
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="Name" htmlFor="t-name" error={errors.name} required>
            <Input id="t-name" value={values.name} maxLength={80} invalid={Boolean(errors.name)} onChange={(e) => update("name", e.target.value)} />
          </Field>
          <Field label="Role" htmlFor="t-role" hint="e.g. HR Manager">
            <Input id="t-role" value={values.role} maxLength={80} onChange={(e) => update("role", e.target.value)} />
          </Field>
          <Field label="Company" htmlFor="t-company">
            <Input id="t-company" value={values.company} maxLength={80} onChange={(e) => update("company", e.target.value)} />
          </Field>
        </div>
        <Switch checked={values.active} onChange={(active) => update("active", active)} label="Show on website" />
        <div className="flex justify-end gap-2 border-t border-line pt-5">
          <Button variant="secondary" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSaving}>
            {testimonial ? "Save testimonial" : "Add testimonial"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
