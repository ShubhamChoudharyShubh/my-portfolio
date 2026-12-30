import Footer from "../components/footer";
import { Navbar } from "../components/nav";
import { AnalyticsTracker } from "../components/analytics-tracker";

export default function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="flex-auto min-w-0 mb-6 pb-20 lg:pb-0 mt-2 px-6 sm:px-8 md:px-10 lg:mb-10 lg:mt-8 flex w-full flex-col max-w-5xl mx-auto overflow-hidden">
      <AnalyticsTracker />
      <Navbar />
      {children}
      <Footer />
    </main>
  );
}
