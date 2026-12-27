"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { API_BASE } from "@/lib/api";
import type { Organization } from "@/types/organization";
import DashboardHeader from "@/app/components/organizations/dashboard/DashboardHeader";
import OrgInfo from "@/app/components/organizations/dashboard/OrgInfo";
import AddressSection from "@/app/components/organizations/dashboard/AddressSection";
import DocumentsSection from "@/app/components/organizations/dashboard/DocumentsSection";

async function getOrganization(id: string): Promise<Organization> {
  const res = await fetch(`${API_BASE}/api/organizations/${id}`, {
    credentials: "include",
  });
  if (!res.ok) {
    throw new Error(`Failed to load organization (${res.status})`);
  }
  return res.json();
}

// Client-side: the login cookie belongs to the API's domain, so only the browser
// can send it.
export default function OrganizationSettingsPage() {
  const { id } = useParams<{ id: string }>();
  const [org, setOrg] = useState<Organization | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    getOrganization(id)
      .then(setOrg)
      .catch((err) => {
        console.error(err);
        setFailed(true);
      });
  }, [id]);

  if (failed)
    return <div className="text-center mt-10">لم يتم العثور على المؤسسة</div>;
  if (!org) return <div className="text-center mt-10">جاري التحميل...</div>;

  return (
    <main dir="rtl" className="min-h-screen p-6 md:p-10 bg-[#F6F8FC]">
      <div className="max-w-5xl mx-auto space-y-6">
        <DashboardHeader />
        <section className="bg-white rounded-2xl border border-[#E8ECF3] p-6">
          <h2 className="text-xl font-bold text-[#1A2954] mb-4">
            إعدادات المؤسسة
          </h2>
          <p className="text-[#4B5563] mb-6">
            تفاصيل المؤسسة ومعلومات الاتصال والوثائق.
          </p>
          <div className="space-y-6">
            <OrgInfo org={org} />
            <AddressSection org={org} />
            <DocumentsSection orgId={org.id?.toString() || ""} />
          </div>
        </section>
      </div>
    </main>
  );
}
