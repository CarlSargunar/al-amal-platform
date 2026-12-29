import Header, { SignOut } from "@/components/Header";

export const metadata = { title: "طلبي" };

export default function PatientLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header>
        <SignOut />
      </Header>
      {children}
    </>
  );
}
