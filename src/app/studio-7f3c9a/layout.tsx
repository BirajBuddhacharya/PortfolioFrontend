import type { Metadata } from "next";
import { AdminCommandPalette } from "../../components/admin/AdminCommandPalette";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function StudioLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {children}
      <AdminCommandPalette />
    </>
  );
}
