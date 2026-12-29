import type { Organization } from "@/types/organization";
import SignOutButton from "@/app/components/SignOutButton";

const text = {
  PENDING: {
    title: "طلبكم قيد المراجعة",
    body: "نراجع بيانات المؤسسة ووثائقها لحماية معلومات المرضى. ستظهر لوحة التحكم هنا بعد الموافقة.",
  },
  REJECTED: {
    title: "لم تتم الموافقة على المؤسسة",
    body: "لا يمكن لهذا الحساب الاطلاع على طلبات المرضى.",
  },
};

export default function ApprovalNotice({ org }: { org: Organization }) {
  const { title, body } = text[org.approval === "REJECTED" ? "REJECTED" : "PENDING"];
  return (
    <main dir="rtl" className="min-h-screen flex items-center justify-center p-6 bg-white">
      <div className="max-w-md space-y-4 text-[#1A2954]">
        <p>{org.name}</p>
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="leading-8">{body}</p>
        <SignOutButton />
      </div>
    </main>
  );
}
