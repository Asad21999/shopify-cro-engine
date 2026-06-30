"use client";

import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Globe, Radar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const schema = z.object({
  storeUrl: z.string().url("Enter a valid store URL, e.g. https://brand.com"),
  competitorUrl: z.string().url("Use full URL for competitor").optional().or(z.literal("")),
});

type FormValues = z.infer<typeof schema>;

export function AuditForm({
  onSubmit,
  isPending,
}: {
  onSubmit: (values: FormValues) => void;
  isPending: boolean;
}) {
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      storeUrl: "",
      competitorUrl: "",
    },
  });

  return (
    <Card className="border-slate-200/90 bg-white/75">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-slate-900">
          <Radar className="h-5 w-5 text-amber-500" />
          Shopify CRO Audit
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form className="grid gap-4" onSubmit={form.handleSubmit(onSubmit)}>
          <div className="grid gap-2">
            <label className="text-sm font-medium text-slate-700">Store URL</label>
            <Input placeholder="https://brand.com" {...form.register("storeUrl")} />
            {form.formState.errors.storeUrl ? (
              <p className="text-xs text-red-600">{form.formState.errors.storeUrl.message}</p>
            ) : null}
          </div>

          <div className="grid gap-2">
            <label className="text-sm font-medium text-slate-700">Competitor URL (optional)</label>
            <Input placeholder="https://competitor.com" {...form.register("competitorUrl")} />
            {form.formState.errors.competitorUrl ? (
              <p className="text-xs text-red-600">{form.formState.errors.competitorUrl.message}</p>
            ) : null}
          </div>

          <Button type="submit" size="lg" disabled={isPending}>
            <Globe className="h-4 w-4" />
            {isPending ? "Running Audit..." : "Analyze Store"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
