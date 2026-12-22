import type { DoctorSortValue, PublicDoctor } from "@/lib/doctor-directory";

export type DirectorySpecialist = PublicDoctor;
export type SortOption = DoctorSortValue;

export const sortOptions: readonly { id: DoctorSortValue; label: string }[] = [
  { id: "name", label: "Name (A–Z)" },
  { id: "-name", label: "Name (Z–A)" },
  { id: "fee", label: "Lowest Fee" },
  { id: "-fee", label: "Highest Fee" },
  { id: "-createdAt", label: "Newest" },
  { id: "createdAt", label: "Oldest" },
];
