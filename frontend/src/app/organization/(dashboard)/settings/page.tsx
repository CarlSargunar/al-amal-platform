"use client";

import { Main } from "@/components/Header";
import { Failed, Loading } from "@/components/States";
import { ORG_TYPES } from "@/lib/labels";
import { useOrganization } from "@/lib/organization";
import { useLoad } from "@/lib/useLoad";

type Profile = {
  name: string;
  type: string;
  phone: string;
  address: { city?: string; state?: string; street?: string } | null;
};
type Documents = { registrationUrl: string | null; licenseUrl: string | null };

export default function SettingsPage() {
  const { id } = useOrganization();
  const profile = useLoad<Profile>(`/api/organizations/${id}`);
  const documents = useLoad<Documents>(`/api/organizations/${id}/documents`);
  const org = profile.data;

  const file = (url: string | null) =>
    url ? (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-11 items-center text-blue underline"
      >
        فتح في صفحة جديدة
      </a>
    ) : (
      "غير مرفقة"
    );
  const rows: [string, React.ReactNode][] = org
    ? [
        ["الاسم", org.name],
        ["النوع", ORG_TYPES[org.type] ?? org.type],
        ["رقم الهاتف", <bdi key="phone" dir="ltr">{org.phone}</bdi>],
        ["العنوان", [org.address?.city, org.address?.state, org.address?.street].filter(Boolean).join("، ") || "غير مسجل"],
      ]
    : [];
  if (documents.data)
    rows.push(
      ["شهادة التسجيل", file(documents.data.registrationUrl)],
      ["الترخيص المهني", file(documents.data.licenseUrl)]
    );

  return (
    <Main>
      <h1 className="mb-6 text-3xl md:text-4xl">بيانات المؤسسة</h1>
      {profile.error ? <Failed message={profile.error} onRetry={profile.reload} /> : !org && <Loading />}
      <dl className="max-w-2xl">
        {rows.map(([name, value]) => (
          <div key={name} className="grid border-b border-line py-3 sm:grid-cols-[12rem_1fr] sm:items-center">
            <dt className="text-mute">{name}</dt>
            <dd className="min-w-0 wrap-anywhere font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      {documents.error && <Failed message={documents.error} onRetry={documents.reload} />}
    </Main>
  );
}
