"use client";

import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/Button";
import { Card, ErrorNotice, PageHeader } from "@/components/ui/Display";
import { Field, Input, Textarea } from "@/components/ui/Form";
import { PageLoader } from "@/components/ui/Spinner";
import { useSubscription } from "@/lib/hooks";
import { EMPTY_SETTINGS } from "@/lib/services/mappers";
import { saveSettings, subscribeSettings } from "@/lib/services/settings";
import { getErrorMessage } from "@/lib/utils";
import type { SiteSettings } from "@/types";

/**
 * Site-wide copy: the announcement bar and the homepage hero text.
 * Empty fields fall back to the website's built-in defaults.
 */
export default function SettingsPage() {
  const { data, isLoading, error } = useSubscription<SiteSettings>(subscribeSettings, EMPTY_SETTINGS);
  const [values, setValues] = useState<SiteSettings>(EMPTY_SETTINGS);
  const [isSaving, setIsSaving] = useState(false);

  // Load the stored values into the form once they arrive.
  useEffect(() => setValues(data), [data]);

  const update = <K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) =>
    setValues((previous) => ({ ...previous, [key]: value }));

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    try {
      await saveSettings(values);
      toast.success("Settings saved. The website updates within a minute.");
    } catch (saveError) {
      toast.error(getErrorMessage(saveError));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <PageHeader title="Site settings" description="Text shown across the website. Leave a field empty to use the default." />
      {error && <ErrorNotice error={error} />}

      {isLoading ? (
        <PageLoader />
      ) : (
        <form onSubmit={handleSubmit} noValidate className="flex max-w-3xl flex-col gap-5">
          <Card className="flex flex-col gap-5 p-6">
            <h2 className="font-bold">Announcement bar</h2>
            <Field
              label="Announcement"
              htmlFor="announcement"
              hint="A short line shown in the strip at the very top of every page, e.g. “Festive orders open — book early for Diwali”. Leave empty to hide it."
            >
              <Input
                id="announcement"
                value={values.announcement}
                maxLength={160}
                onChange={(event) => update("announcement", event.target.value)}
              />
            </Field>
          </Card>

          <Card className="flex flex-col gap-5 p-6">
            <h2 className="font-bold">Homepage hero</h2>
            <Field label="Headline" htmlFor="hero-title" hint="Default: “The complete platform for corporate gifts”.">
              <Input id="hero-title" value={values.heroTitle} maxLength={90} onChange={(event) => update("heroTitle", event.target.value)} />
            </Field>
            <Field label="Supporting text" htmlFor="hero-subtitle">
              <Textarea
                id="hero-subtitle"
                value={values.heroSubtitle}
                maxLength={240}
                className="min-h-[90px]"
                onChange={(event) => update("heroSubtitle", event.target.value)}
              />
            </Field>
          </Card>

          <div>
            <Button type="submit" isLoading={isSaving}>
              Save settings
            </Button>
          </div>
        </form>
      )}
    </>
  );
}
