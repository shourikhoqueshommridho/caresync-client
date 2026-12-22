import Navbar from "@/components/Navbar";
import { routes } from "@/lib/routes";

export default function DirectoryNavbar() {
  return <Navbar activeHref={routes.specialistSearch} />;
}
