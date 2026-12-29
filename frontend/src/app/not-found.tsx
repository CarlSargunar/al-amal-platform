import { ButtonLink } from "@/components/Button";
import Header, { Main } from "@/components/Header";

export const metadata = { title: "الصفحة غير موجودة" };

export default function NotFound() {
  return (
    <>
      <Header />
      <Main narrow>
        <h1 className="text-3xl">لم نجد هذه الصفحة</h1>
        <p className="mb-6 mt-2">ربما تغيّر عنوانها، أو كُتب الرابط بشكل غير صحيح.</p>
        <ButtonLink href="/">إلى الصفحة الرئيسية</ButtonLink>
      </Main>
    </>
  );
}
