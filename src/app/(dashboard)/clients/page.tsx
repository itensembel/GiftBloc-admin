"use client";

import { useState, type FormEvent } from "react";
import { ArrowDown, ArrowUp, Building2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { ImageUploader } from "@/components/media/ImageUploader";
import { Button } from "@/components/ui/Button";
import { Card, EmptyState, ErrorNotice, PageHeader } from "@/components/ui/Display";
import { Field, Input } from "@/components/ui/Form";
import { ConfirmDialog, Modal } from "@/components/ui/Modal";
import { PageLoader } from "@/components/ui/Spinner";
import { useSubscription } from "@/lib/hooks";
import { thumbnailUrl } from "@/lib/media";
import { createClient, deleteClient, reorderClients, subscribeClients, updateClient } from "@/lib/services/clients";
import { getErrorMessage } from "@/lib/utils";
import type { Client, ClientInput } from "@/types";

/**
 * Manages the "Trusted by" logo strip on the homepage.
 * The strip is hidden on the website until at least one client is added.
 */
export default function ClientsPage() {
  const { data: clients, isLoading, error } = useSubscription<Client[]>(subscribeClients, []);
  const [editing, setEditing] = useState<Client | "new" | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Client | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const move = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= clients.length) return;
    const ids = clients.map((client) => client.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    try {
      await reorderClients(ids);
    } catch (moveError) {
      toast.error(getErrorMessage(moveError));
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setIsDeleting(true);
    try {
      await deleteClient(pendingDelete);
      toast.success("Client removed.");
      setPendingDelete(null);
    } catch (deleteError) {
      toast.error(getErrorMessage(deleteError));
    } finally {
      setIsDeleting(false);
    }
  };

  const addButton = (
    <Button onClick={() => setEditing("new")}>
      <Plus className="h-4 w-4" /> Add client
    </Button>
  );

  return (
    <>
      <PageHeader
        title="Clients"
        description="Logos shown in the “Trusted by” strip on the homepage. Only add brands you have worked with and have permission to display."
        actions={addButton}
      />

      {error && <ErrorNotice error={error} />}

      {isLoading ? (
        <PageLoader />
      ) : clients.length === 0 ? (
        <EmptyState
          icon={<Building2 className="h-5 w-5" />}
          title="No clients yet"
          description="Upload a logo (transparent PNG or SVG works best) and the brand name."
          action={addButton}
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {clients.map((client, index) => (
            <Card key={client.id} className="flex items-center gap-4 p-4">
              <div className="flex h-14 w-24 shrink-0 items-center justify-center rounded-md border border-line bg-white p-2">
                {client.logoUrl && (
                  <img src={thumbnailUrl(client.logoUrl, 200, 112)} alt="" className="max-h-full max-w-full object-contain" />
                )}
              </div>
              <p className="min-w-0 flex-1 truncate font-semibold">{client.name}</p>
              <div className="flex">
                <IconAction label="Move up" onClick={() => void move(index, -1)} disabled={index === 0}>
                  <ArrowUp className="h-4 w-4" />
                </IconAction>
                <IconAction label="Move down" onClick={() => void move(index, 1)} disabled={index === clients.length - 1}>
                  <ArrowDown className="h-4 w-4" />
                </IconAction>
                <IconAction label="Edit" onClick={() => setEditing(client)}>
                  <Pencil className="h-4 w-4" />
                </IconAction>
                <IconAction label="Delete" onClick={() => setPendingDelete(client)}>
                  <Trash2 className="h-4 w-4" />
                </IconAction>
              </div>
            </Card>
          ))}
        </div>
      )}

      {editing && (
        <ClientFormModal client={editing === "new" ? null : editing} existing={clients} onClose={() => setEditing(null)} />
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Remove client?"
        message="The logo will be removed from the website and deleted from storage."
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

function ClientFormModal({ client, existing, onClose }: { client: Client | null; existing: Client[]; onClose: () => void }) {
  const [values, setValues] = useState<ClientInput>(
    client ? { name: client.name, logoUrl: client.logoUrl, logoPublicId: client.logoPublicId } : { name: "", logoUrl: null, logoPublicId: null },
  );
  const [errors, setErrors] = useState<Partial<Record<"name" | "logo", string>>>({});
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: typeof errors = {};
    if (values.name.trim().length < 2) nextErrors.name = "Enter the brand name.";
    if (!values.logoUrl) nextErrors.logo = "Upload the brand logo.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSaving(true);
    try {
      if (client) await updateClient(client, values);
      else await createClient(values, existing);
      toast.success(client ? "Client updated." : "Client added.");
      onClose();
    } catch (saveError) {
      toast.error(getErrorMessage(saveError));
      setIsSaving(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={client ? "Edit client" : "Add client"}>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        <div>
          <p className="mb-1.5 text-[13px] font-semibold">
            Logo<span className="ml-0.5 text-red-600">*</span>
          </p>
          <ImageUploader
            folder="clients"
            maxImages={1}
            value={values.logoUrl ? [{ url: values.logoUrl, publicId: values.logoPublicId ?? "" }] : []}
            onChange={(next) =>
              setValues((previous) => ({ ...previous, logoUrl: next[0]?.url ?? null, logoPublicId: next[0]?.publicId ?? null }))
            }
            invalid={Boolean(errors.logo)}
          />
          {errors.logo && <p className="mt-1.5 text-[13px] text-red-600">{errors.logo}</p>}
        </div>
        <Field label="Brand name" htmlFor="client-name" error={errors.name} required hint="Used as the logo's alt text.">
          <Input
            id="client-name"
            value={values.name}
            maxLength={80}
            invalid={Boolean(errors.name)}
            onChange={(event) => setValues((previous) => ({ ...previous, name: event.target.value }))}
          />
        </Field>
        <div className="flex justify-end gap-2 border-t border-line pt-5">
          <Button variant="secondary" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSaving}>
            {client ? "Save client" : "Add client"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
