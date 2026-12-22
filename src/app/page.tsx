import Departments from "@/components/Departments";
import Footer from "@/components/Footer";
import Hero from "@/components/Hero";
import HowItWorks from "@/components/HowItWorks";
import Impact from "@/components/Impact";
import Navbar from "@/components/Navbar";
import Specialists from "@/components/Specialists";
import Testimonials from "@/components/Testimonials";

export default function Home() {
  return (
    <div id="home" className="min-h-screen overflow-x-hidden bg-[#f8fafe] text-navy">
      <div className="hero-gradient relative overflow-hidden">
        <Navbar />
        <Hero />
      </div>

      <main className="relative z-20 mx-auto max-w-[1640px] px-5 pb-8 sm:px-8 lg:px-12">
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.035fr)]">
          <Specialists />
          <Departments />
        </div>

        <HowItWorks />

        <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.035fr)]">
          <Impact />
          <Testimonials />
        </div>
      </main>

      <Footer />
    </div>
  );
}
