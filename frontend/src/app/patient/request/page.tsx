"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/Button";
import { Choices, FileInput, Input, Select } from "@/components/Field";
import { Main } from "@/components/Header";
import { Alert, Failed, Loading } from "@/components/States";
import { toast } from "@/components/Toast";
import { ApiError, errorText, get, post, put } from "@/lib/api";
import { CITIES, GENDERS, LIMBS } from "@/lib/labels";
import { canEdit, type PatientRequest } from "@/lib/patient";
import { DOCUMENT_TYPES, MAX_FILE_BYTES, uploadFile } from "@/lib/upload";

const blank = { name: "", age: "", gender: "", city: "", Phone: "", side: "", part: "", percentage: "" };
type Answers = typeof blank;
type Errors = Partial<Record<keyof Answers | "report", string>>;

const PARTS = { LEG: "ساق", FOOT: "قدم", ARM: "ذراع", HAND: "يد" };
const SIDES = { RIGHT: "اليمنى", LEFT: "اليسرى" };
const western = (value: string) => value.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
const whole = (value: string, min: number, max: number) => /^\d+$/.test(value) && +value >= min && +value <= max;

// The same rules as the API, so mistakes show up on the screen where they were made.
const checks: ((a: Answers, report: File | null, editing: boolean) => Errors)[] = [
  (a) => ({
    ...(a.name.trim() ? {} : { name: "اكتب اسمك" }),
    ...(whole(a.age, 5, 40) ? {} : { age: "اكتب العمر بالسنوات، من 5 إلى 40" }),
    ...(a.gender ? {} : { gender: "اختر الجنس" }),
  }),
  (a) => ({
    ...(a.city ? {} : { city: "اختر المدينة" }),
    ...(/^[0-9+\-()\s]{9,15}$/.test(a.Phone.trim()) ? {} : { Phone: "اكتب رقماً من 9 إلى 15 خانة، مثل 0591234567" }),
  }),
  (a) => ({
    ...(a.part ? {} : { part: "اختر الطرف" }),
    ...(a.side ? {} : { side: "اختر الجهة" }),
  }),
  (a) => (whole(a.percentage, 1, 100) ? {} : { percentage: "اكتب رقماً من 1 إلى 100" }),
  (_, report, editing) => {
    if (!report) return editing ? {} : { report: "أرفق التقرير الطبي" };
    if (!DOCUMENT_TYPES.includes(report.type)) return { report: "اختر ملف PDF أو صورة JPEG أو PNG" };
    return report.size <= MAX_FILE_BYTES ? {} : { report: "حجم الملف أكبر من 10 ميغابايت" };
  },
  () => ({}),
];
const titles = ["عنك", "أين أنت؟", "ما الطرف الذي تحتاجه؟", "نسبة الإعاقة", "التقرير الطبي", "راجع طلبك ثم أرسله"];

export default function RequestPage() {
  const router = useRouter();
  // Kept in memory only. Health data must not stay behind in a shared phone's browser.
  const [answers, setAnswers] = useState(blank);
  const [report, setReport] = useState<File | null>(null);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Errors>({});
  const [problem, setProblem] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<"loading" | "failed" | "new" | "edit">("loading");
  const heading = useRef<HTMLHeadingElement>(null);
  const editing = mode === "edit";

  const load = () => {
    setMode("loading");
    get<{ data: PatientRequest }>("/api/patient/requestDetails")
      .then(({ data }) => {
        if (!canEdit(data.status)) return router.replace("/patient");
        const [side, part] = data.disability_type.split("_");
        setAnswers({
          name: data.name,
          age: String(data.age),
          gender: data.gender,
          city: data.city,
          Phone: data.Phone,
          side,
          part,
          percentage: String(data.disability_percentage),
        });
        setMode("edit");
      })
      .catch((err) => {
        const status = err instanceof ApiError ? err.status : 0;
        if (status === 404) setMode("new"); // nothing was sent yet
        else if (status === 401) router.replace("/login");
        else if (status === 403) router.replace("/welcome");
        else setMode("failed");
      });
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the page opens
  useEffect(load, []);

  const touched = step > 0 || Object.values(answers).some(Boolean);
  useEffect(() => {
    if (!touched) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [touched]);

  const set = (key: keyof Answers) => (value: string) => {
    setAnswers((a) => ({ ...a, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };
  const text = (key: keyof Answers) => ({
    value: answers[key],
    onChange: (e: { target: { value: string } }) => set(key)(e.target.value),
    error: errors[key],
  });
  const number = (key: keyof Answers) => ({
    ...text(key),
    onChange: (e: { target: { value: string } }) => set(key)(western(e.target.value)),
  });

  const go = (to: number) => {
    setErrors({});
    setProblem(undefined);
    setStep(to);
    // Screen readers and keyboards start at the top of the new screen.
    requestAnimationFrame(() => {
      heading.current?.focus();
      window.scrollTo(0, 0);
    });
  };

  const send = async () => {
    setBusy(true);
    setProblem(undefined);
    try {
      const key = report && (await uploadFile("/api/patient/upload-patient-files", report));
      const data = {
        name: answers.name.trim(),
        age: Number(answers.age),
        gender: answers.gender,
        city: answers.city,
        Phone: answers.Phone.trim(),
        disability_type: `${answers.side}_${answers.part}`,
        disability_percentage: Number(answers.percentage),
        ...(key ? { medical_reports_url: key } : {}),
      };
      if (editing) await put("/api/patient/requestDetails", data);
      else await post("/api/patient/register", data);
      toast(editing ? "حفظنا التعديل" : "أرسلنا طلبك");
      // The review screen is long, and the next page would open at the same height.
      window.scrollTo(0, 0);
      router.replace("/patient");
    } catch (err) {
      setProblem(errorText(err));
      setBusy(false);
    }
  };

  const next = () => {
    const found = checks[step](answers, report, editing);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    if (step === titles.length - 1) send();
    else go(step + 1);
  };

  if (mode === "loading" || mode === "failed")
    return (
      <Main narrow>
        <h1 className="sr-only">طلب طرف صناعي</h1>
        {mode === "failed" ? <Failed message="تعذر فتح الطلب." onRetry={load} /> : <Loading />}
      </Main>
    );

  const review: [string, React.ReactNode, number][] = [
    ["الاسم", answers.name, 0],
    ["العمر", `${answers.age} سنة`, 0],
    ["الجنس", GENDERS[answers.gender as keyof typeof GENDERS], 0],
    ["المدينة", answers.city, 1],
    ["رقم الهاتف", <bdi key="phone" dir="ltr">{answers.Phone}</bdi>, 1],
    ["الطرف المطلوب", LIMBS[`${answers.side}_${answers.part}`], 2],
    ["نسبة الإعاقة", `${answers.percentage}%`, 3],
    ["التقرير الطبي", report ? <bdi key="report">{report.name}</bdi> : "التقرير السابق", 4],
  ];

  return (
    <Main narrow>
      <p className="text-mute">
        {editing ? "تعديل الطلب" : "طلب طرف صناعي"}، الخطوة {step + 1} من {titles.length}
      </p>
      <div aria-hidden className="my-2 grid grid-cols-6 gap-1">
        {titles.map((t, i) => (
          <span key={t} className={`h-2 rounded-full ${i < step ? "bg-green" : i === step ? "bg-blue" : "bg-line"}`} />
        ))}
      </div>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!busy) next();
        }}
      >
        <h1 ref={heading} tabIndex={-1} className="mb-5 mt-4 text-3xl outline-none">
          {titles[step]}
        </h1>
        <div className="space-y-6">
          {step === 0 && (
            <>
              <Input label="الاسم الكامل" autoComplete="name" {...text("name")} />
              <Input
                label="العمر"
                hint="تستقبل المنصة حالياً الطلبات للأعمار من 5 إلى 40 سنة."
                inputMode="numeric"
                {...number("age")}
              />
              <Choices
                label="الجنس"
                hint="يساعد المؤسسة على اختيار الشكل والمقاس."
                options={GENDERS}
                value={answers.gender}
                onChange={set("gender")}
                error={errors.gender}
              />
            </>
          )}
          {step === 1 && (
            <>
              <Select
                label="المدينة"
                hint="حيث تقيم الآن، لتعرف المؤسسة إن كانت قريبة منك."
                options={Object.fromEntries(CITIES.map((c) => [c, c]))}
                {...text("city")}
              />
              <Input
                label="رقم الهاتف"
                hint="نحفظه مع طلبك، ولا يظهر للمتبرعين."
                type="tel"
                autoComplete="tel"
                dir="ltr"
                {...number("Phone")}
              />
            </>
          )}
          {step === 2 && (
            <>
              <Choices label="الطرف" options={PARTS} value={answers.part} onChange={set("part")} error={errors.part} />
              <Choices label="الجهة" options={SIDES} value={answers.side} onChange={set("side")} error={errors.side} />
            </>
          )}
          {step === 3 && (
            <Input
              label="النسبة المئوية"
              hint="تجدها عادة في التقرير الطبي. نسأل عنها لأنها تساعد المؤسسة على فهم حالتك. إن لم تعرفها فاكتب رقماً تقريبياً."
              inputMode="numeric"
              {...number("percentage")}
            />
          )}
          {step === 4 && (
            <FileInput
              label="ملف التقرير"
              hint={`ملف PDF أو صورة واضحة بالهاتف، حتى 10 ميغابايت. التقرير يثبت الحاجة إلى الطرف، ولا يظهر للمتبرعين.${
                editing ? " اتركه فارغاً لإبقاء التقرير السابق." : ""
              }`}
              accept={DOCUMENT_TYPES}
              file={report}
              onChange={(file) => {
                setReport(file);
                setErrors({});
              }}
              error={errors.report}
            />
          )}
          {step === 5 && (
            <dl>
              {review.map(([name, value, to]) => (
                <div key={name} className="flex items-center justify-between gap-3 border-b border-line py-1">
                  <div className="min-w-0 py-1">
                    <dt className="text-base text-mute">{name}</dt>
                    <dd className="wrap-anywhere font-semibold">{value}</dd>
                  </div>
                  <dd>
                    <button
                      type="button"
                      onClick={() => go(to)}
                      className="min-h-11 px-2 text-blue underline"
                      aria-label={`تعديل ${name}`}
                    >
                      تعديل
                    </button>
                  </dd>
                </div>
              ))}
            </dl>
          )}
          {problem && <Alert>{problem}</Alert>}
        </div>
        <div className="mt-8 flex flex-col gap-3">
          <Button type="submit" busy={busy} busyText="جارٍ الإرسال، لا تغلق الصفحة">
            {step < titles.length - 1 ? "التالي" : editing ? "حفظ التعديل" : "إرسال الطلب"}
          </Button>
          {step > 0 && (
            <Button look="line" disabled={busy} onClick={() => go(step - 1)}>
              السابق
            </Button>
          )}
        </div>
      </form>
    </Main>
  );
}
