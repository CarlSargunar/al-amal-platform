"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/Button";
import { FileInput, Input, Select } from "@/components/Field";
import Header, { Main, SignOut } from "@/components/Header";
import { Alert } from "@/components/States";
import { ApiError, errorText, post } from "@/lib/api";
import { ORG_TYPES } from "@/lib/labels";
import { DOCUMENT_TYPES, uploadFile } from "@/lib/upload";

const blank = { name: "", type: "", phone: "", city: "", state: "", street: "" };
type Answers = typeof blank;
type Errors = Partial<Record<keyof Answers | "certificate" | "license", string>>;

export default function OrganizationRegisterPage() {
  const router = useRouter();
  const [answers, setAnswers] = useState(blank);
  const [certificate, setCertificate] = useState<File | null>(null);
  const [license, setLicense] = useState<File | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [problem, setProblem] = useState<string>();
  const [busy, setBusy] = useState(false);

  const text = (key: keyof Answers) => ({
    value: answers[key],
    error: errors[key],
    onChange: (e: { target: { value: string } }) => {
      const { value } = e.target;
      setAnswers((a) => ({ ...a, [key]: value }));
      setErrors((old) => ({ ...old, [key]: undefined }));
      setProblem(undefined);
    },
  });

  const send = async () => {
    const { name, type, phone, city, state, street } = answers;
    const found: Errors = {
      ...(name.trim() ? {} : { name: "اكتب اسم المؤسسة" }),
      ...(type ? {} : { type: "اختر نوع المؤسسة" }),
      ...(/^[+0-9\s-]{8,}$/.test(phone.trim()) ? {} : { phone: "اكتب رقماً من 8 خانات على الأقل" }),
      ...(city.trim() ? {} : { city: "اكتب المدينة" }),
      ...(certificate ? {} : { certificate: "أرفق شهادة التسجيل" }),
      ...(license ? {} : { license: "أرفق الترخيص المهني" }),
    };
    setErrors(found);
    if (Object.keys(found).length > 0 || !certificate || !license) {
      setProblem("بعض الحقول تحتاج إلى إكمال. راجع ما كُتب بالأحمر.");
      return;
    }

    setBusy(true);
    setProblem(undefined);
    try {
      const upload = (file: File) => uploadFile("/api/organizations/upload-url", file);
      const registrationCertificate = await upload(certificate);
      const professionalLicense = await upload(license);
      await post("/api/organizations", {
        name: name.trim(),
        type,
        phone: phone.trim(),
        address: { city: city.trim(), state: state.trim(), street: street.trim() },
        registrationCertificate,
        professionalLicense,
      });
      window.scrollTo(0, 0);
      router.replace("/organization");
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) router.replace("/login");
      setProblem(errorText(err));
      setBusy(false);
    }
  };

  return (
    <>
      <Header>
        <SignOut />
      </Header>
      <Main narrow>
        <h1 className="text-3xl">تسجيل مؤسسة</h1>
        <p className="mb-8 mt-1">
          نراجع البيانات والوثائق قبل أن تصل المؤسسة إلى أي طلب، حمايةً لمعلومات المرضى. جهّز شهادة التسجيل والترخيص المهني.
        </p>
        <form
          noValidate
          className="space-y-10"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <fieldset className="space-y-6">
            <legend className="mb-3 text-xl font-semibold">المؤسسة</legend>
            <Input label="اسم المؤسسة" autoComplete="organization" {...text("name")} />
            <Select label="نوع المؤسسة" options={ORG_TYPES} {...text("type")} />
            <Input label="رقم الهاتف" type="tel" autoComplete="tel" dir="ltr" {...text("phone")} />
          </fieldset>
          <fieldset className="space-y-6">
            <legend className="mb-3 text-xl font-semibold">العنوان</legend>
            <Input label="المدينة" {...text("city")} />
            <Input label="المحافظة (اختياري)" {...text("state")} />
            <Input label="الشارع والتفاصيل (اختياري)" autoComplete="street-address" {...text("street")} />
          </fieldset>
          <fieldset className="space-y-6">
            <legend className="mb-3 text-xl font-semibold">الوثائق</legend>
            <FileInput
              label="شهادة التسجيل"
              hint="PDF أو صورة، حتى 10 ميغابايت."
              accept={DOCUMENT_TYPES}
              file={certificate}
              onChange={setCertificate}
              error={certificate ? undefined : errors.certificate}
            />
            <FileInput
              label="الترخيص المهني"
              hint="PDF أو صورة، حتى 10 ميغابايت."
              accept={DOCUMENT_TYPES}
              file={license}
              onChange={setLicense}
              error={license ? undefined : errors.license}
            />
          </fieldset>
          {problem && <Alert>{problem}</Alert>}
          <Button type="submit" busy={busy} busyText="جارٍ الإرسال، لا تغلق الصفحة" className="w-full">
            إرسال للمراجعة
          </Button>
        </form>
      </Main>
    </>
  );
}
