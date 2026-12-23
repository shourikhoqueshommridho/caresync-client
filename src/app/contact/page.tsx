import type { Metadata } from "next";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import { routes } from "@/lib/routes";
import ContactClient from "./ContactClient";

export const metadata: Metadata = {
  title: "Contact Us | CareSync",
  description:
    "Reach the CareSync support team for appointment help, payment inquiries, technical assistance, or general questions.",
};

export default function ContactPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#f4f7fe] text-navy">
      <Navbar activeHref={routes.contact} />
      <main className="flex-1 overflow-x-clip">
        <ContactClient />
      </main>
      <Footer />
    </div>
  );
}
