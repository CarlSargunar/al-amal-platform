"use client";

import { useId, type ComponentProps, type ReactNode } from "react";

type Common = { label: string; hint?: ReactNode; error?: string };

const box =
  "block w-full min-h-12 rounded-lg border-2 bg-white px-4 py-2 text-[1.0625rem] aria-invalid:border-red border-field";

function Frame({ id, label, hint, error, children }: Common & { id: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-semibold">
        {label}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="mb-2 text-base text-mute">
          {hint}
        </p>
      )}
      {children}
      <FieldError id={id} error={error} />
    </div>
  );
}

function FieldError({ id, error }: { id: string; error?: string }) {
  return error ? (
    <p id={`${id}-error`} role="alert" className="mt-1 text-red">
      {error}
    </p>
  ) : null;
}

const describe = (id: string, { hint, error }: Common) => ({
  id,
  "aria-invalid": error ? true : undefined,
  "aria-describedby": [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined,
});

export function Input({ label, hint, error, className = "", ...props }: Common & ComponentProps<"input">) {
  const id = useId();
  const common = { label, hint, error };
  return (
    <Frame id={id} {...common}>
      <input {...props} {...describe(id, common)} className={`${box} ${className}`} />
    </Frame>
  );
}

export function Textarea({ label, hint, error, ...props }: Common & ComponentProps<"textarea">) {
  const id = useId();
  const common = { label, hint, error };
  return (
    <Frame id={id} {...common}>
      <textarea rows={4} {...props} {...describe(id, common)} className={box} />
    </Frame>
  );
}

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
      <select {...props} {...describe(id, common)} className={box}>
        <option value="">{empty}</option>
        {Object.entries(options).map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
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
    <fieldset {...describe(id, common)}>
      <legend className="mb-1 font-semibold">{label}</legend>
      {hint && (
        <p id={`${id}-hint`} className="mb-2 text-base text-mute">
          {hint}
        </p>
      )}
      <div className="grid grid-cols-2 gap-2">
        {Object.entries(options).map(([key, text]) => (
          <label
            key={key}
            className="flex min-h-14 cursor-pointer items-center gap-3 rounded-lg border-2 border-field px-4 py-2 has-checked:border-blue has-checked:bg-soft has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-blue"
          >
            <input
              type="radio"
              name={id}
              value={key}
              checked={value === key}
              onChange={() => onChange(key)}
              className="size-5 shrink-0 accent-blue outline-none"
            />
            {text}
          </label>
        ))}
      </div>
      <FieldError id={id} error={error} />
    </fieldset>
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
      {file && (
        <p className="mt-1 text-base text-green">
          الملف المختار: <bdi>{file.name}</bdi> ({size(file.size)})
        </p>
      )}
    </Frame>
  );
}
