"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import { Field, FieldDescription, FieldError, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input as BaseInput } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea as BaseTextarea } from "@/components/ui/textarea";

// shadcn's fields, joined with their label, hint and error message.
type Common = { label: string; hint?: ReactNode; error?: string };

function Notes({ id, hint, error, children }: Omit<Common, "label"> & { id: string; children: ReactNode }) {
  return (
    <>
      {hint && <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription>}
      {children}
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </>
  );
}

function Frame({ id, label, children, ...notes }: Common & { id: string; children: ReactNode }) {
  return (
    <Field role="presentation">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Notes id={id} {...notes}>
        {children}
      </Notes>
    </Field>
  );
}

const describe = (id: string, { hint, error }: Common) => ({
  id,
  "aria-invalid": error ? true : undefined,
  "aria-describedby": [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined,
});

export function Input({ label, hint, error, ...props }: Common & ComponentProps<"input">) {
  const id = useId();
  const common = { label, hint, error };
  return (
    <Frame id={id} {...common}>
      <BaseInput {...props} {...describe(id, common)} />
    </Frame>
  );
}

export function Textarea({ label, hint, error, ...props }: Common & ComponentProps<"textarea">) {
  const id = useId();
  const common = { label, hint, error };
  return (
    <Frame id={id} {...common}>
      <BaseTextarea {...props} {...describe(id, common)} />
    </Frame>
  );
}

// The phone's own list, which is easier to use than one drawn by the page.
export function Select({
  label,
  hint,
  error,
  options,
  empty = "اختر من القائمة",
  ...props
}: Common & ComponentProps<"select"> & { options: Record<string, string>; empty?: string }) {
  const id = useId();
  const common = { label, hint, error };
  return (
    <Frame id={id} {...common}>
      <NativeSelect {...props} {...describe(id, common)}>
        <NativeSelectOption value="">{empty}</NativeSelectOption>
        {Object.entries(options).map(([value, text]) => (
          <NativeSelectOption key={value} value={value}>
            {text}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </Frame>
  );
}

// Large choices for a thumb, in place of a small menu.
export function Choices({
  label,
  hint,
  error,
  options,
  value,
  onChange,
}: Common & { options: Record<string, string>; value: string; onChange: (value: string) => void }) {
  const id = useId();
  const common = { label, hint, error };
  return (
    <FieldSet className="gap-2">
      <FieldLegend id={`${id}-label`}>{label}</FieldLegend>
      <Notes id={id} hint={hint} error={error}>
        <RadioGroup
          {...describe(id, common)}
          aria-labelledby={`${id}-label`}
          dir="rtl"
          value={value}
          onValueChange={onChange}
          className="grid-cols-2"
        >
          {Object.entries(options).map(([key, text]) => (
            <FieldLabel
              key={key}
              className="min-h-14 w-full cursor-pointer items-center gap-3 rounded-lg border-2 border-input px-4 py-2 font-normal has-data-checked:border-primary has-data-checked:bg-muted has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
            >
              <RadioGroupItem value={key} className="focus-visible:outline-none" />
              {text}
            </FieldLabel>
          ))}
        </RadioGroup>
      </Notes>
    </FieldSet>
  );
}

const size = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} ك.ب` : `${(bytes / 1024 / 1024).toFixed(1)} م.ب`;

export function FileInput({
  label,
  hint,
  error,
  file,
  accept,
  onChange,
}: Common & { file: File | null; accept: string[]; onChange: (file: File | null) => void }) {
  const id = useId();
  const common = { label, hint, error };
  return (
    <Frame id={id} {...common}>
      <div className="relative">
        {/* The browser writes its own button in the language of the phone, so ours covers it. */}
        <input
          {...describe(id, common)}
          type="file"
          accept={accept.join(",")}
          onChange={(e) => onChange(e.target.files?.[0] ?? null)}
          className="peer sr-only"
        />
        <label
          htmlFor={id}
          aria-hidden
          className="flex min-h-14 cursor-pointer items-center justify-center rounded-lg border-2 border-dashed border-field px-4 font-semibold text-blue peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue"
        >
          {file ? "اختر ملفاً آخر" : "اختر ملفاً"}
        </label>
      </div>
      {file && (
        <p className="text-base text-green">
          الملف المختار: <bdi>{file.name}</bdi> ({size(file.size)})
        </p>
      )}
    </Frame>
  );
}
