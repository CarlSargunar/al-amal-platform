"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/Button";
import { Choices, Input } from "@/components/Field";
import Header, { Main, SignOut } from "@/components/Header";
import { Alert } from "@/components/States";
import { ApiError, errorText, post } from "@/lib/api";
import { GENDERS } from "@/lib/labels";

const blank = { name: "", phone: "", country: "", gender: "" };
type Answers = typeof blank;

export default function DonorRegisterPage() {
  const router = useRouter();
  const [answers, setAnswers] = useState(blank);
  const [errors, setErrors] = useState<Partial<Answers>>({});
  const [problem, setProblem] = useState<string>();
  const [busy, setBusy] = useState(false);

  const set = (key: keyof Answers) => (value: string) => {
    setAnswers((a) => ({ ...a, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };
  const text = (key: keyof Answers) => ({
    value: answers[key],
    onChange: (e: { target: { value: string } }) => set(key)(e.target.value),
    error: errors[key],
  });

  const save = async () => {
    const data = {
      name: answers.name.trim(),
      phone: answers.phone.trim(),
      country: answers.country.trim(),
      gender: answers.gender,
    };
    const found = {
      ...(data.name.length >= 3 ? {} : { name: "اكتب اسمك، 3 أحرف على الأقل" }),
      ...(data.phone.length >= 10 ? {} : { phone: "اكتب الرقم مع رمز الدولة، 10 خانات على الأقل" }),
      ...(data.country.length >= 3 ? {} : { country: "اكتب اسم الدولة" }),
      ...(data.gender ? {} : { gender: "اختر الجنس" }),
    };
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    setProblem(undefined);
    try {
      await post("/api/donor/form", data);
      window.scrollTo(0, 0);
      router.replace("/donor");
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
      <h1 className="text-3xl">بياناتك</h1>
      <p className="mb-6 mt-1">نطلبها مرة واحدة قبل أول تبرع.</p>
      <form
        noValidate
        className="space-y-6"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <Input label="الاسم" autoComplete="name" {...text("name")} />
        <Input label="رقم الهاتف" type="tel" autoComplete="tel" dir="ltr" {...text("phone")} />
        <Input label="الدولة" autoComplete="country-name" {...text("country")} />
        <Choices
          label="الجنس"
          options={GENDERS}
          value={answers.gender}
          onChange={set("gender")}
          error={errors.gender}
        />
        {problem && <Alert>{problem}</Alert>}
        <Button type="submit" busy={busy} busyText="جارٍ الحفظ" className="w-full">
          حفظ والانتقال إلى الحملات
        </Button>
      </form>
      </Main>
    </>
  );
}
