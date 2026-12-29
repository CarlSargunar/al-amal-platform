import Header, { SignOut } from "@/components/Header";

const links = [
  { href: "/donor", text: "الحملات" },
  { href: "/donor/donations", text: "تبرعاتي" },
];

export default function DonorLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header links={links}>
        <SignOut />
      </Header>
      {children}
    </>
  );
}
