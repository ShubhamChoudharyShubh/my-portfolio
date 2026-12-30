export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="w-full min-h-screen bg-[#F9F5E9] print:min-h-0 print:bg-white">
      {children}
    </div>
  );
}
