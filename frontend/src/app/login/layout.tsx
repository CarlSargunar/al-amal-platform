import Header, { Main } from "@/components/Header";

export const metadata = { title: "تسجيل الدخول" };

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <Main narrow>{children}</Main>
    </>
  );
}
