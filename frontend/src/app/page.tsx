import Link from "next/link";
import { ButtonLink } from "@/components/Button";
import Footprints, { type Stage } from "@/components/Footprints";
import Header from "@/components/Header";

const steps = [
  { title: "تسجّل طلبك", text: "تكتب بياناتك وترفع تقريرك الطبي. يمكنك تصويره بالهاتف." },
  { title: "تراجعه مؤسسة", text: "لا يصل طلبك إلا إلى مؤسسات تحققنا منها ووافقنا عليها." },
  { title: "يُخصَّص لك طرف", text: "تختار المؤسسة الطرف المناسب لحالتك من مخزونها." },
  { title: "تستلم الطرف", text: "تتابع حالة طلبك في صفحتك حتى التسليم." },
];
const way: Stage[] = ["now", "now", "now", "now", "done"];

export default function Home() {
  return (
    <>
      <Header>
        <Link href="/login" className="inline-flex min-h-11 items-center">
          تسجيل الدخول
        </Link>
      </Header>
      <main id="main">
        <section className="mx-auto flex max-w-6xl flex-col gap-7 px-5 pb-10 pt-6 sm:px-8 md:flex-row md:items-end md:justify-between md:gap-16 md:pb-6 md:pt-14">
          <h1 className="max-w-2xl text-[2.125rem] leading-[1.35] md:text-5xl md:leading-[1.35]">
            نوصلك بمؤسسة توفّر لك طرفاً صناعياً، خطوة بخطوة.
          </h1>
          <div className="flex shrink-0 flex-col gap-3 md:w-80">
            <ButtonLink href="/login?as=patient" className="min-h-14 text-lg">
              أحتاج طرفاً صناعياً
            </ButtonLink>
            <ButtonLink href="/login?as=donor" look="line" className="min-h-14 text-lg">
              أريد التبرع
            </ButtonLink>
          </div>
        </section>

        <section
          aria-labelledby="steps"
          className="mx-auto grid max-w-7xl grid-cols-[5.25rem_minmax(0,1fr)] gap-x-4 px-5 pb-8 sm:px-8 md:block md:px-0 md:pb-16"
        >
          <h2 id="steps" className="sr-only">
            من الطلب إلى الاستلام
          </h2>
          <Footprints trail="tall" stages={way} className="w-21 md:hidden" />
          <Footprints trail="wide" stages={way} className="hidden w-full md:block" />
          <ol className="flex flex-col justify-between md:mx-auto md:grid md:max-w-6xl md:grid-cols-4 md:gap-10 md:px-8 md:pt-4">
            {steps.map(({ title, text }) => (
              <li key={title} className="group min-h-40 md:min-h-0">
                <h3 className="text-[1.3125rem] group-last:text-green">{title}</h3>
                <p className="mt-1 text-mute">{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="bg-soft">
          <div className="mx-auto grid max-w-6xl gap-7 px-5 py-8 sm:px-8 md:grid-cols-2 md:gap-10 md:py-14">
            <div>
              <h2 className="mb-1 text-[1.375rem] md:text-2xl">من يرى بياناتك؟</h2>
              <p className="max-w-lg">لا يرى المتبرعون بياناتك الطبية. تظهر فقط للمؤسسات التي وافقنا عليها.</p>
            </div>
            <div>
              <h2 className="mb-1 text-[1.375rem] md:text-2xl">إلى أين يذهب تبرعك؟</h2>
              <p className="max-w-lg">
                تختار حملة نشرتها مؤسسة وافقنا عليها، وترى هدفها وما جُمع لها قبل أن تدفع.
              </p>
            </div>
          </div>
        </section>
      </main>
      <footer className="mx-auto flex max-w-6xl flex-col gap-1 px-5 py-6 text-base sm:px-8 md:flex-row md:items-center md:justify-between">
        <p className="text-mute">منصة الأمل</p>
        <Link href="/login?as=organization" className="inline-flex min-h-11 items-center underline">
          أمثّل مؤسسة أطراف صناعية
        </Link>
      </footer>
    </>
  );
}
