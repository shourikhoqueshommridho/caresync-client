import { getDoctorImagePath, type DoctorImageKey } from "./doctor-images";

export type ConsultationMode = "video" | "in-person";

export type DemoTimeSlot = {
  id: string;
  time: string;
  available: boolean;
};

export type DemoScheduleDay = {
  date: string;
  label: string;
  dayShort: string;
  dayNumber: string;
  slots: DemoTimeSlot[];
};

export type DoctorProfile = {
  id: string;
  name: string;
  specialty: string;
  departmentSlug: string;
  departmentName: string;
  qualification: string;
  yearsExperience: number;
  rating: number;
  reviewCount: number;
  fee: number;
  location: string;
  clinic: string;
  availability: string;
  consultation: "Video & clinic" | "Video" | "Clinic";
  consultationModes: ConsultationMode[];
  imageKey: DoctorImageKey;
  image: string;
  bio: string;
  aboutExtended: string;
  languages: string[];
  featured: boolean;
  education: string[];
  specializations: string[];
  demoSchedule: DemoScheduleDay[];
};

/**
 * Illustrative doctor directory & demo schedules — single source of truth for
 * homepage featured doctors, /find-specialists, /doctors/[id], and
 * /book-appointment/[doctorId]. Replace with backend API calls when connected.
 */
export const doctors: DoctorProfile[] = [
  {
    id: "ahmed-rahman",
    name: "Dr. Ahmed Rahman",
    specialty: "Cardiologist",
    departmentSlug: "cardiology",
    departmentName: "Cardiology",
    qualification: "MBBS, MD (Cardiology)",
    yearsExperience: 12,
    rating: 4.9,
    reviewCount: 2500,
    fee: 80,
    location: "Dhaka",
    clinic: "CareSync Heart & Vascular Center, Dhanmondi",
    availability: "Today · 2:30 PM",
    consultation: "Video & clinic",
    consultationModes: ["video", "in-person"],
    imageKey: "doctor-1",
    image: getDoctorImagePath("doctor-1"),
    bio: "Sample profile focused on preventive heart care and long-term cardiovascular wellness.",
    aboutExtended:
      "Provides structured consultations for hypertension management, lipid disorders, chest pain evaluation, and post-procedure follow-up care for adults.",
    languages: ["Bengali", "English"],
    featured: true,
    education: [
      "MD (Cardiology) — National Institute of Cardiovascular Diseases",
      "MBBS — Dhaka Medical College",
    ],
    specializations: [
      "Preventive Cardiology",
      "Hypertension Care",
      "Echocardiography Review",
      "Heart Rhythm Evaluation",
    ],
    demoSchedule: [
      {
        date: "2026-12-21",
        label: "Today · Dec 21",
        dayShort: "Mon",
        dayNumber: "21",
        slots: [
          { id: "ar-1221-1", time: "10:00 AM", available: false },
          { id: "ar-1221-2", time: "02:30 PM", available: true },
          { id: "ar-1221-3", time: "04:00 PM", available: true },
          { id: "ar-1221-4", time: "06:15 PM", available: false },
        ],
      },
      {
        date: "2026-12-22",
        label: "Tue · Dec 22",
        dayShort: "Tue",
        dayNumber: "22",
        slots: [
          { id: "ar-1222-1", time: "09:30 AM", available: true },
          { id: "ar-1222-2", time: "11:00 AM", available: true },
          { id: "ar-1222-3", time: "03:00 PM", available: false },
          { id: "ar-1222-4", time: "05:30 PM", available: true },
        ],
      },
      {
        date: "2026-12-24",
        label: "Thu · Dec 24",
        dayShort: "Thu",
        dayNumber: "24",
        slots: [
          { id: "ar-1224-1", time: "10:30 AM", available: true },
          { id: "ar-1224-2", time: "01:00 PM", available: true },
          { id: "ar-1224-3", time: "04:30 PM", available: true },
        ],
      },
    ],
  },
  {
    id: "nusrat-jahan",
    name: "Dr. Nusrat Jahan",
    specialty: "Dermatologist",
    departmentSlug: "dermatology",
    departmentName: "Dermatology",
    qualification: "MBBS, DDV",
    yearsExperience: 9,
    rating: 4.8,
    reviewCount: 1800,
    fee: 70,
    location: "Dhaka",
    clinic: "CareSync Skin & Aesthetics Clinic, Banani",
    availability: "Tomorrow · 10:00 AM",
    consultation: "Video & clinic",
    consultationModes: ["video", "in-person"],
    imageKey: "doctor-2",
    image: getDoctorImagePath("doctor-2"),
    bio: "Sample profile for general dermatology, skin health, and patient education.",
    aboutExtended:
      "Focuses on evidence-based care for acne, eczema, hair and scalp concerns, allergic skin reactions, and practical long-term skincare routines.",
    languages: ["Bengali", "English"],
    featured: true,
    education: [
      "DDV (Dermatology & Venereology) — Bangabandhu Sheikh Mujib Medical University",
      "MBBS — Sir Salimullah Medical College",
    ],
    specializations: [
      "Acne & Scar Care",
      "Eczema & Allergy",
      "Hair & Scalp Disorders",
      "Clinical Dermatology",
    ],
    demoSchedule: [
      {
        date: "2026-12-22",
        label: "Tomorrow · Dec 22",
        dayShort: "Tue",
        dayNumber: "22",
        slots: [
          { id: "nj-1222-1", time: "10:00 AM", available: true },
          { id: "nj-1222-2", time: "11:30 AM", available: false },
          { id: "nj-1222-3", time: "02:00 PM", available: true },
          { id: "nj-1222-4", time: "04:30 PM", available: true },
        ],
      },
      {
        date: "2026-12-23",
        label: "Wed · Dec 23",
        dayShort: "Wed",
        dayNumber: "23",
        slots: [
          { id: "nj-1223-1", time: "09:30 AM", available: true },
          { id: "nj-1223-2", time: "12:00 PM", available: true },
          { id: "nj-1223-3", time: "03:30 PM", available: true },
        ],
      },
      {
        date: "2026-12-25",
        label: "Fri · Dec 25",
        dayShort: "Fri",
        dayNumber: "25",
        slots: [
          { id: "nj-1225-1", time: "10:30 AM", available: true },
          { id: "nj-1225-2", time: "04:00 PM", available: false },
        ],
      },
    ],
  },
  {
    id: "faisal-islam",
    name: "Dr. Faisal Islam",
    specialty: "Neurologist",
    departmentSlug: "neurology",
    departmentName: "Neurology",
    qualification: "MBBS, FCPS (Neurology)",
    yearsExperience: 15,
    rating: 4.8,
    reviewCount: 1200,
    fee: 90,
    location: "Chattogram",
    clinic: "CareSync Telehealth Neuro Desk (Chattogram)",
    availability: "Today · 4:00 PM",
    consultation: "Video",
    consultationModes: ["video"],
    imageKey: "doctor-3",
    image: getDoctorImagePath("doctor-3"),
    bio: "Sample profile covering neurological assessment and ongoing care planning.",
    aboutExtended:
      "Supports remote neurological consultations for migraine and headache disorders, nerve pain, dizziness, sleep issues, and medication follow-ups.",
    languages: ["Bengali", "English"],
    featured: true,
    education: [
      "FCPS (Neurology) — Bangladesh College of Physicians and Surgeons",
      "MBBS — Chittagong Medical College",
    ],
    specializations: [
      "Migraine & Headaches",
      "Neuropathy Care",
      "Stroke Follow-Up",
      "Sleep Disorders",
    ],
    demoSchedule: [
      {
        date: "2026-12-21",
        label: "Today · Dec 21",
        dayShort: "Mon",
        dayNumber: "21",
        slots: [
          { id: "fi-1221-1", time: "04:00 PM", available: true },
          { id: "fi-1221-2", time: "05:15 PM", available: true },
          { id: "fi-1221-3", time: "07:00 PM", available: false },
        ],
      },
      {
        date: "2026-12-23",
        label: "Wed · Dec 23",
        dayShort: "Wed",
        dayNumber: "23",
        slots: [
          { id: "fi-1223-1", time: "11:00 AM", available: true },
          { id: "fi-1223-2", time: "03:00 PM", available: false },
          { id: "fi-1223-3", time: "06:00 PM", available: true },
        ],
      },
    ],
  },
  {
    id: "tahmina-akter",
    name: "Dr. Tahmina Akter",
    specialty: "Pediatrician",
    departmentSlug: "pediatrics",
    departmentName: "Pediatrics",
    qualification: "MBBS, DCH",
    yearsExperience: 11,
    rating: 4.9,
    reviewCount: 1600,
    fee: 75,
    location: "Dhaka",
    clinic: "CareSync Family & Child Clinic, Uttara",
    availability: "Today · 5:30 PM",
    consultation: "Video & clinic",
    consultationModes: ["video", "in-person"],
    imageKey: "doctor-4",
    image: getDoctorImagePath("doctor-4"),
    bio: "Sample profile for child wellness visits and family-centered pediatric care.",
    aboutExtended:
      "Works closely with parents on newborn care, childhood immunizations, nutrition guidance, fever management, and developmental milestones.",
    languages: ["Bengali", "English"],
    featured: true,
    education: [
      "DCH (Child Health) — Dhaka Shishu Hospital",
      "MBBS — Mymensingh Medical College",
    ],
    specializations: [
      "Newborn Wellness",
      "Immunization Planning",
      "Pediatric Nutrition",
      "Acute Childhood Illness",
    ],
    demoSchedule: [
      {
        date: "2026-12-21",
        label: "Today · Dec 21",
        dayShort: "Mon",
        dayNumber: "21",
        slots: [
          { id: "ta-1221-1", time: "05:30 PM", available: true },
          { id: "ta-1221-2", time: "06:30 PM", available: true },
          { id: "ta-1221-3", time: "07:30 PM", available: false },
        ],
      },
      {
        date: "2026-12-22",
        label: "Tue · Dec 22",
        dayShort: "Tue",
        dayNumber: "22",
        slots: [
          { id: "ta-1222-1", time: "10:00 AM", available: true },
          { id: "ta-1222-2", time: "11:30 AM", available: true },
          { id: "ta-1222-3", time: "04:00 PM", available: true },
        ],
      },
    ],
  },
  {
    id: "arif-chowdhury",
    name: "Dr. Arif Chowdhury",
    specialty: "Orthopedic Surgeon",
    departmentSlug: "orthopedics",
    departmentName: "Orthopedics",
    qualification: "MBBS, MS (Orthopedics)",
    yearsExperience: 10,
    rating: 4.7,
    reviewCount: 820,
    fee: 110,
    location: "Sylhet",
    clinic: "CareSync Bone & Joint Care, Zindabazar",
    availability: "Thursday · 11:00 AM",
    consultation: "Clinic",
    consultationModes: ["in-person"],
    imageKey: "doctor-5",
    image: getDoctorImagePath("doctor-5"),
    bio: "Sample profile for joint, bone, and mobility care consultations.",
    aboutExtended:
      "Evaluates sports injuries, chronic knee and back pain, fracture recovery, and posture-related musculoskeletal conditions.",
    languages: ["Bengali", "English"],
    featured: false,
    education: [
      "MS (Orthopedics) — National Institute of Traumatology & Orthopaedic Rehabilitation",
      "MBBS — Sylhet MAG Osmani Medical College",
    ],
    specializations: [
      "Joint Pain Evaluation",
      "Sports Injury Rehab",
      "Back & Spine Care",
      "Fracture Follow-Up",
    ],
    demoSchedule: [
      {
        date: "2026-12-24",
        label: "Thu · Dec 24",
        dayShort: "Thu",
        dayNumber: "24",
        slots: [
          { id: "ac-1224-1", time: "11:00 AM", available: true },
          { id: "ac-1224-2", time: "12:30 PM", available: true },
          { id: "ac-1224-3", time: "03:00 PM", available: false },
        ],
      },
      {
        date: "2026-12-26",
        label: "Sat · Dec 26",
        dayShort: "Sat",
        dayNumber: "26",
        slots: [
          { id: "ac-1226-1", time: "10:00 AM", available: true },
          { id: "ac-1226-2", time: "01:00 PM", available: true },
        ],
      },
    ],
  },
  {
    id: "sadia-karim",
    name: "Dr. Sadia Karim",
    specialty: "General Physician",
    departmentSlug: "general-medicine",
    departmentName: "General Medicine",
    qualification: "MBBS, FCPS (Medicine)",
    yearsExperience: 8,
    rating: 4.8,
    reviewCount: 950,
    fee: 50,
    location: "Rajshahi",
    clinic: "CareSync Primary Care Hub, Shaheb Bazar",
    availability: "Friday · 9:30 AM",
    consultation: "Video & clinic",
    consultationModes: ["video", "in-person"],
    imageKey: "doctor-6",
    image: getDoctorImagePath("doctor-6"),
    bio: "Sample profile for primary care, routine assessments, and general health guidance.",
    aboutExtended:
      "Helps patients with everyday illnesses, annual health checkups, diabetes and blood pressure screening, and specialist referrals.",
    languages: ["Bengali", "English"],
    featured: false,
    education: [
      "FCPS (Medicine) — Bangladesh College of Physicians and Surgeons",
      "MBBS — Rajshahi Medical College",
    ],
    specializations: [
      "Primary Care",
      "Diabetes Screening",
      "Fever & Infection Care",
      "Preventive Checkups",
    ],
    demoSchedule: [
      {
        date: "2026-12-25",
        label: "Fri · Dec 25",
        dayShort: "Fri",
        dayNumber: "25",
        slots: [
          { id: "sk-1225-1", time: "09:30 AM", available: true },
          { id: "sk-1225-2", time: "11:00 AM", available: true },
          { id: "sk-1225-3", time: "02:30 PM", available: false },
        ],
      },
      {
        date: "2026-12-27",
        label: "Sun · Dec 27",
        dayShort: "Sun",
        dayNumber: "27",
        slots: [
          { id: "sk-1227-1", time: "10:00 AM", available: true },
          { id: "sk-1227-2", time: "04:00 PM", available: true },
        ],
      },
    ],
  },
  {
    id: "omar-hasan",
    name: "Dr. Omar Hasan",
    specialty: "Cardiologist",
    departmentSlug: "cardiology",
    departmentName: "Cardiology",
    qualification: "MBBS, MD (Cardiology)",
    yearsExperience: 7,
    rating: 4.7,
    reviewCount: 640,
    fee: 65,
    location: "Chattogram",
    clinic: "CareSync Telehealth Heart Desk (Chattogram)",
    availability: "Saturday · 1:00 PM",
    consultation: "Video",
    consultationModes: ["video"],
    imageKey: "doctor-7",
    image: getDoctorImagePath("doctor-7"),
    bio: "Sample profile for heart-health checkups and follow-up consultations.",
    aboutExtended:
      "Provides accessible video reviews for blood pressure logs, lab reports, lifestyle counseling, and ongoing cardiac medication monitoring.",
    languages: ["Bengali", "English"],
    featured: false,
    education: [
      "MD (Cardiology) — Chittagong Medical College Hospital",
      "MBBS — Comilla Medical College",
    ],
    specializations: [
      "Tele-Cardiology",
      "Lab Report Review",
      "Cholesterol Management",
      "Lifestyle Counseling",
    ],
    demoSchedule: [
      {
        date: "2026-12-26",
        label: "Sat · Dec 26",
        dayShort: "Sat",
        dayNumber: "26",
        slots: [
          { id: "oh-1226-1", time: "01:00 PM", available: true },
          { id: "oh-1226-2", time: "02:15 PM", available: false },
          { id: "oh-1226-3", time: "04:00 PM", available: true },
        ],
      },
      {
        date: "2026-12-28",
        label: "Mon · Dec 28",
        dayShort: "Mon",
        dayNumber: "28",
        slots: [
          { id: "oh-1228-1", time: "11:30 AM", available: true },
          { id: "oh-1228-2", time: "05:00 PM", available: true },
        ],
      },
    ],
  },
  {
    id: "meherun-nessa",
    name: "Dr. Meherun Nessa",
    specialty: "Pediatrician",
    departmentSlug: "pediatrics",
    departmentName: "Pediatrics",
    qualification: "MBBS, FCPS (Pediatrics)",
    yearsExperience: 6,
    rating: 4.8,
    reviewCount: 510,
    fee: 85,
    location: "Dhaka",
    clinic: "CareSync Mother & Child Care, Mirpur",
    availability: "Monday · 3:00 PM",
    consultation: "Video & clinic",
    consultationModes: ["video", "in-person"],
    imageKey: "doctor-8",
    image: getDoctorImagePath("doctor-8"),
    bio: "Sample profile for routine pediatric care and developmental guidance.",
    aboutExtended:
      "Dedicated to gentle, clear communication with families on growth tracking, respiratory infections, allergies, and preventive pediatric visits.",
    languages: ["Bengali", "English"],
    featured: false,
    education: [
      "FCPS (Pediatrics) — Bangladesh College of Physicians and Surgeons",
      "MBBS — Shaheed Suhrawardy Medical College",
    ],
    specializations: [
      "Growth Tracking",
      "Pediatric Allergies",
      "Respiratory Care",
      "Parent Guidance",
    ],
    demoSchedule: [
      {
        date: "2026-12-21",
        label: "Today · Dec 21",
        dayShort: "Mon",
        dayNumber: "21",
        slots: [
          { id: "mn-1221-1", time: "03:00 PM", available: true },
          { id: "mn-1221-2", time: "04:15 PM", available: false },
          { id: "mn-1221-3", time: "05:30 PM", available: true },
        ],
      },
      {
        date: "2026-12-23",
        label: "Wed · Dec 23",
        dayShort: "Wed",
        dayNumber: "23",
        slots: [
          { id: "mn-1223-1", time: "10:30 AM", available: true },
          { id: "mn-1223-2", time: "02:00 PM", available: true },
        ],
      },
    ],
  },
];

export function getAllDoctors(): DoctorProfile[] {
  return doctors;
}

export function getFeaturedDoctors(): DoctorProfile[] {
  return doctors.filter((doctor) => doctor.featured);
}

export function getDoctorById(id: string): DoctorProfile | undefined {
  return doctors.find((doctor) => doctor.id === id);
}

export function formatReviewCount(count: number): string {
  if (count >= 1000) return `${(count / 1000).toFixed(1)}K+`;
  return `${count}+`;
}

export function formatConsultationMode(mode: ConsultationMode): string {
  return mode === "video" ? "Video Consultation" : "In-Person Visit";
}
