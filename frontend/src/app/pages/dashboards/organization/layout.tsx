"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import NavBar from "@/app/components/organizations/dashboard/NavBar";
import SideBar from "@/app/components/organizations/dashboard/SideBar";
import ApprovalNotice from "@/app/components/organizations/dashboard/ApprovalNotice";
import { API_BASE } from "@/lib/api";
import type { Organization } from "@/types/organization";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [orgId, setOrgId] = useState<string | null>(null);
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  const [org, setOrg] = useState<Organization | null>(null);

  useEffect(() => {
    const id = localStorage.getItem("orgId");
    if (!id) {
      router.replace("/pages/auth/login");
      return;
    }
    setOrgId(id);

    fetch(`${API_BASE}/api/organizations/${id}`)
      .then((res) => {
        if (res.status === 401 || res.status === 403) router.replace("/pages/auth/login");
        else if (res.ok) return res.json().then(setOrg);
        else setFailed(true);
      })
      .catch(() => setFailed(true));
  }, [router]);

  if (failed)
    return <div role="alert" className="p-6 text-center">تعذر تحميل البيانات. تحقق من الاتصال وأعد تحميل الصفحة.</div>;
  if (!orgId || !org) return <div className="p-6 text-center">جاري التحميل...</div>;
  if (org.approval !== "APPROVED") return <ApprovalNotice org={org} />;

  return (
    <div className="min-h-screen bg-[#F6F8FC]">
      <NavBar orgId={orgId} orgName={org.name} />
      <div className="max-w-6xl mx-auto px-4 py-4">
        <div dir="rtl" className="flex flex-col md:flex-row gap-6">
          <SideBar orgId={orgId} />
          <div className="flex-1">{children}</div>
        </div>
      </div>
    </div>
  );
}
