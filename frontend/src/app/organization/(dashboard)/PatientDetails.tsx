import { date, STATUS } from "@/lib/labels";
import { limb, type OrgRequest } from "@/lib/organization";

export default function PatientDetails({ request }: { request: OrgRequest }) {
  const { patient, status, created_at } = request;
  const rows = [
    ["الحالة", STATUS[status]],
    ["الطرف المطلوب", limb(patient.disability_type)],
    ["نسبة الإعاقة", `${patient.disability_percentage}%`],
    ["العمر", `${patient.age} سنة`],
    ["المدينة", patient.city],
    ["تاريخ الطلب", date(created_at)],
  ];
  return (
    <dl>
      {rows.map(([name, value]) => (
        <div key={name} className="flex justify-between gap-4 border-b border-line py-2">
          <dt className="text-mute">{name}</dt>
          <dd className="font-semibold">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
