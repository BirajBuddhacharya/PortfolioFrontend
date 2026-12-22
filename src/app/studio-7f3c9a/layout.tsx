import { AdminCommandPalette } from "../../components/admin/AdminCommandPalette";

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
