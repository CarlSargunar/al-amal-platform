"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/Button";
import Header, { Main, SignOut } from "@/components/Header";
import { Failed, Loading } from "@/components/States";
import { OrganizationContext, type MyOrganization } from "@/lib/organization";
import { useLoad } from "@/lib/useLoad";

const links = [
  { href: "/organization", text: "الطلبات الجديدة" },
  { href: "/organization/requests", text: "طلبات مؤسستنا" },
  { href: "/organization/inventory", text: "المخزون" },
  { href: "/organization/campaigns", text: "الحملات" },
  { href: "/organization/settings", text: "بيانات المؤسسة" },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [path, setPath] = useState<string | null>(null);
  const { data: organization, error, missing, reload } = useLoad<MyOrganization>(path);

  useEffect(() => {
    const id = localStorage.getItem("id");
    if (id) setPath(`/api/organizations/by-user/${id}`);
    else router.replace("/login");
  }, [router]);
  useEffect(() => {
    if (missing) router.replace("/organization/register");
  }, [missing, router]);

  if (organization?.approval === "APPROVED")
    return (
      <OrganizationContext value={organization}>
        <Header links={links}>
          <SignOut />
        </Header>
        {children}
      </OrganizationContext>
    );

  return (
    <>
      <Header>
        <SignOut />
      </Header>
      <Main narrow>
        {!organization && (error ? <Failed message={error} onRetry={reload} /> : <Loading />)}
        {organization?.approval === "PENDING" && (
          <div className="space-y-6">
            <div>
              <p className="text-mute">{organization.name}</p>
              <h1 className="text-3xl">نراجع بيانات مؤسستكم</h1>
              <p className="mt-2">
                وصلتنا البيانات والوثائق. لا يصل أحد إلى طلبات المرضى قبل الموافقة، وذلك لحماية معلوماتهم.
              </p>
            </div>
            <div className="rounded-lg bg-soft px-5 py-4">
              <h2 className="text-lg">ماذا عليكم أن تفعلوا؟</h2>
              <p>لا يلزمكم شيء الآن. بعد الموافقة ستظهر الطلبات في هذه الصفحة نفسها.</p>
            </div>
            <Button look="line" onClick={reload}>
              تحقق من حالة الموافقة
            </Button>
          </div>
        )}
        {organization?.approval === "REJECTED" && (
          <>
            <p className="text-mute">{organization.name}</p>
            <h1 className="text-3xl">لم تتم الموافقة على المؤسسة</h1>
            <p className="mt-2">لا يمكن لهذا الحساب الاطلاع على طلبات المرضى.</p>
          </>
        )}
      </Main>
    </>
  );
}
