import Footer from "../components/footer";
import { Navbar } from "../components/nav";
import { AnalyticsTracker } from "../components/analytics-tracker";

export default function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F9F5E9] lg:flex-row">
      <AnalyticsTracker />
      <Navbar />
      <main className="site-content flex flex-1 min-w-0 flex-col px-5 pt-5 pb-16 sm:px-8 md:px-10 lg:px-12 lg:py-10 max-w-5xl w-full mx-auto">
        <div className="flex-1">{children}</div>
        <Footer />
      </main>
    </div>
  );
}
