import {
  Bone,
  Brain,
  CalendarDays,
  CreditCard,
  Droplet,
  HeartPulse,
  Search,
  ShieldCheck,
  Stethoscope,
  Baby,
  type LucideIcon,
} from "lucide-react";

import { DOCTOR_IMAGES } from "@/lib/doctor-images";
import { formatReviewCount, getFeaturedDoctors } from "@/lib/doctors";

/**
 * Illustrative content for the public home page. Featured specialists are
 * derived from the centralized doctor data module (@/lib/doctors).
 */
export type Specialist = {
  id: string;
  name: string;
  specialty: string;
  experience: string;
  rating: number;
  reviews: string;
  image: string;
};

export const specialists: Specialist[] = getFeaturedDoctors().map((doctor) => ({
  id: doctor.id,
  name: doctor.name,
  specialty: doctor.specialty,
  experience: `${doctor.yearsExperience} yrs experience`,
  rating: doctor.rating,
  reviews: formatReviewCount(doctor.reviewCount),
  image: doctor.image,
}));

export type Department = {
  name: string;
  slug: string;
  icon: LucideIcon;
  background: string;
  color: string;
};

export const departments: Department[] = [
  { name: "Cardiology", slug: "cardiology", icon: HeartPulse, background: "#fde7fb", color: "#ec4899" },
  { name: "Neurology", slug: "neurology", icon: Brain, background: "#e8edfb", color: "#3b82f6" },
  { name: "Pediatrics", slug: "pediatrics", icon: Baby, background: "#dff5e9", color: "#10b981" },
  { name: "Dermatology", slug: "dermatology", icon: Droplet, background: "#fdeee3", color: "#f97316" },
  { name: "Orthopedics", slug: "orthopedics", icon: Bone, background: "#ece9fb", color: "#8b5cf6" },
  { name: "General Medicine", slug: "general-medicine", icon: Stethoscope, background: "#e5f0fd", color: "#0ea5e9" },
];

export type WorkflowStep = {
  number: number;
  title: string;
  description: string;
  icon: LucideIcon;
};

export const workflowSteps: WorkflowStep[] = [
  { number: 1, title: "Find Doctor", description: "Search for verified specialists", icon: Search },
  { number: 2, title: "Pick Slot", description: "Choose your preferred time", icon: CalendarDays },
  { number: 3, title: "Instant Payment", description: "Pay securely online", icon: CreditCard },
  { number: 4, title: "Get Consultation", description: "In-person or online", icon: ShieldCheck },
];

export type Stat = { value: string; label: string };

/** Illustrative platform figures — not verified results. */
export const platformStats: Stat[] = [
  { value: "10,000+", label: "Consultations" },
  { value: "50+", label: "Specialists" },
  { value: "98.4%", label: "Satisfaction" },
  { value: "24/7", label: "Support" },
];

export type Testimonial = {
  id: string;
  quote: string;
  name: string;
  role: string;
  image: string;
};

/** Illustrative patient stories — not real customer testimonials. */
export const testimonials: Testimonial[] = [
  {
    id: "shakib-hasan",
    quote:
      "CareSync made it so easy to book my doctor appointment. The AI assistant helped me find the right specialist.",
    name: "Shakib Hasan",
    role: "Patient",
    image: "/images/patient.png",
  },
  {
    id: "rahim-uddin",
    quote:
      "I found a trusted cardiologist in minutes and got my consultation online. The whole experience was smooth and stress-free.",
    name: "Rahim Uddin",
    role: "Patient",
    image: DOCTOR_IMAGES["doctor-1"],
  },
  {
    id: "tasnim-ahmed",
    quote:
      "The reminders and secure payment made everything simple. CareSync truly puts patient care first.",
    name: "Tasnim Ahmed",
    role: "Patient",
    image: DOCTOR_IMAGES["doctor-2"],
  },
];
