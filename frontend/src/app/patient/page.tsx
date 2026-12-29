"use client";

import { useState } from "react";
import Button, { ButtonLink } from "@/components/Button";
import Dialog from "@/components/Dialog";
import Footprints from "@/components/Footprints";
import { Main } from "@/components/Header";
import { Empty, Failed, Loading } from "@/components/States";
import { date, GENDERS, LIMBS, stagesUntil, type RequestStatus } from "@/lib/labels";
import { canEdit, type PatientRequest } from "@/lib/patient";
import { useLoad } from "@/lib/useLoad";

const steps = ["استلمنا طلبك", "مؤسسة تراجع طلبك", "تخصيص الطرف", "استلام الطرف"];
const HERE = "أي تغيير في طلبك سيظهر في هذه الصفحة.";

// Which step the request has reached, what that means and what to do next.
const about: Record<RequestStatus, { step: number; title: string; meaning: string; next: string }> = {
  PENDING: {
    step: 0,
    title: "استلمنا طلبك",
    meaning: "طلبك ظاهر الآن للمؤسسات التي وافقنا عليها، ولم تقبله مؤسسة بعد.",
    next: `لا يلزمك شيء الآن. يمكنك تعديل بياناتك حتى تقبل مؤسسة طلبك. ${HERE}`,
  },
  INPROGRESS: {
    step: 1,
    title: "مؤسسة تراجع طلبك الآن",
    meaning: "قبلت طلبك مؤسسة وافقنا عليها، وبدأت دراسة حالتك.",
    next: `لا يلزمك شيء الآن. ${HERE}`,
  },
  ASSIGNED: {
    step: 2,
    title: "خُصّص لك طرف",
    meaning: "اختارت المؤسسة طرفاً لك من مخزونها.",
    next: `لا يلزمك شيء الآن. ${HERE}`,
  },
  COMPLETED: {
    step: 4,
    title: "اكتمل طلبك",
    meaning: "سجّلت المؤسسة أن الطرف سُلّم لك.",
    next: "لا يلزمك شيء بعد الآن.",
  },
  REJECTED: {
    step: 0,
    title: "لم يُقبل طلبك",
    meaning: "لم تتمكن المؤسسة من قبول الطلب بالبيانات الحالية.",
    next: "يمكنك تصحيح بياناتك إن كان فيها خطأ. التعديل لا يرسل الطلب من جديد.",
  },
};

const Row = ({ name, children }: { name: string; children: React.ReactNode }) => (
  <div className="flex justify-between gap-4 border-b border-line py-3">
    <dt className="text-mute">{name}</dt>
    <dd className="text-end font-semibold">{children}</dd>
  </div>
);

export default function PatientPage() {
  const { data, error, missing, reload } = useLoad<{ data: PatientRequest }>("/api/patient/requestDetails");
  const [open, setOpen] = useState(false);
  const request = data?.data;

  if (missing || (request && !request.status))
    return (
      <Main narrow>
        <h1 className="mb-4 text-3xl">طلبي</h1>
        <Empty title="لم ترسل طلباً بعد">
          <ButtonLink href="/patient/request" className="mt-4">
            ابدأ طلبك
          </ButtonLink>
        </Empty>
      </Main>
    );

  if (!request)
    return (
      <Main>
        <h1 className="sr-only">طلبي</h1>
        {error ? <Failed message={error} onRetry={reload} /> : <Loading />}
      </Main>
    );

  const { step, title, meaning, next } = about[request.status];
  const plain = /ARM|HAND/.test(request.disability_type);
  const colour = (i: number) => (i < step ? "text-green" : i === step ? "text-blue" : "text-mute");

  return (
    <Main>
      <section className="grid gap-6 md:grid-cols-[1.3fr_1fr] md:items-end md:gap-16">
        <div>
          <p className="text-mute">أهلاً {request.name}</p>
          <h1 className="text-[1.9375rem] md:text-[2.625rem]">{title}</h1>
          <p className="mt-2 md:text-lg">{meaning}</p>
        </div>
        <div className="rounded-lg bg-soft px-5 py-4">
          <h2 className="text-lg">ماذا عليك أن تفعل؟</h2>
          <p>{next}</p>
          {canEdit(request.status) && (
            <ButtonLink href="/patient/request?edit" look="line" className="mt-3">
              تعديل بياناتي
            </ButtonLink>
          )}
        </div>
      </section>

      <section aria-labelledby="progress" className="mt-7 grid grid-cols-[4.75rem_minmax(0,1fr)] gap-x-4 md:mt-4 md:block">
        <h2 id="progress" className="sr-only">
          مراحل الطلب
        </h2>
        <Footprints trail="short" stages={stagesUntil(step)} plain={plain} className="w-19 md:hidden" />
        <Footprints trail="wide" stages={stagesUntil(step)} plain={plain} className="hidden w-full md:block" />
        <ol className="grid grid-rows-4 md:grid-cols-4 md:grid-rows-none md:gap-10">
          {steps.map((name, i) => (
            <li key={name} aria-current={i === step ? "step" : undefined} className="leading-normal">
              <strong className={`block text-[1.1875rem] font-semibold ${colour(i)}`}>{name}</strong>
              <span className="text-base text-mute">
                {i === 0 && date(request.created_at)}
                {i === step && i > 0 && "أنت هنا الآن"}
                {i < step && i > 0 && "تم"}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-8 md:mt-12">
        <h2 className="border-b-2 border-navy pb-2 text-[1.375rem]">تفاصيل طلبك</h2>
        <dl className="md:grid md:grid-cols-2 md:gap-x-10">
          <Row name="الطرف المطلوب">{LIMBS[request.disability_type]}</Row>
          <Row name="المدينة">{request.city}</Row>
          <Row name="العمر">{request.age} سنة</Row>
          <Row name="تاريخ الإرسال">{date(request.created_at)}</Row>
        </dl>
        <Button look="line" onClick={() => setOpen(true)} className="mt-5 w-full md:w-auto">
          عرض الطلب كاملاً
        </Button>
      </section>

      {open && (
        <Dialog title="طلبك كاملاً" onClose={() => setOpen(false)}>
          <dl>
            <Row name="الاسم">{request.name}</Row>
            <Row name="الجنس">{GENDERS[request.gender]}</Row>
            <Row name="العمر">{request.age} سنة</Row>
            <Row name="المدينة">{request.city}</Row>
            <Row name="رقم الهاتف">
              <bdi dir="ltr">{request.Phone}</bdi>
            </Row>
            <Row name="الطرف المطلوب">{LIMBS[request.disability_type]}</Row>
            <Row name="نسبة الإعاقة">{request.disability_percentage}%</Row>
            <Row name="التقرير الطبي">مرفق</Row>
          </dl>
        </Dialog>
      )}
    </Main>
  );
}
