import {
  Activity,
  Baby,
  Bone,
  Brain,
  Droplet,
  HeartPulse,
  Scan,
  ShieldPlus,
  Stethoscope,
  Wind,
  type LucideIcon,
} from "lucide-react";
import { routes } from "@/lib/routes";

export type DepartmentDirectoryItem = {
  name: string;
  slug: string;
  description: string;
  icon: LucideIcon;
  background: string;
  color: string;
  highlights: string[];
  keywords: string[];
  hasStaticPage: boolean;
};

export type ClinicItem = {
  id: string;
  name: string;
  badge: string;
  shortDescription: string;
  fullDescription: string;
  location: string;
  hours: string;
  phoneNotice: string;
  image: string;
  departments: string[];
  services: string[];
};

export type HelpLinkItem = {
  label: string;
  description: string;
  href: string;
};

/**
 * Complete directory of 10 medical departments for the Clinics & Departments page.
 * Existing 6 slugs match the static pages generated from `src/components/data.ts`.
 * Content is illustrative demo data for presentation only.
 */
export const directoryDepartments: DepartmentDirectoryItem[] = [
  {
    name: "Cardiology",
    slug: "cardiology",
    description: "Heart health assessments, blood pressure management, and preventive cardiac care.",
    icon: HeartPulse,
    background: "#fde7fb",
    color: "#ec4899",
    highlights: ["ECG & cardiac screening", "Hypertension care plans", "Preventive heart consultations"],
    keywords: ["heart", "cardiac", "chest", "blood pressure", "ecg"],
    hasStaticPage: true,
  },
  {
    name: "Neurology",
    slug: "neurology",
    description: "Evaluation and management of headaches, nerve conditions, and movement disorders.",
    icon: Brain,
    background: "#e8edfb",
    color: "#3b82f6",
    highlights: ["Migraine & headache care", "Nerve conduction follow-up", "Stroke prevention guidance"],
    keywords: ["brain", "nerve", "headache", "migraine", "neurological"],
    hasStaticPage: true,
  },
  {
    name: "Pulmonology",
    slug: "pulmonology",
    description: "Respiratory care for asthma, chronic cough, allergies, and lung wellness.",
    icon: Wind,
    background: "#e0f6f8",
    color: "#0891b2",
    highlights: ["Asthma & allergy management", "Pulmonary function guidance", "Sleep & breathing consultations"],
    keywords: ["lungs", "breathing", "asthma", "cough", "respiratory"],
    hasStaticPage: false,
  },
  {
    name: "Gastroenterology",
    slug: "gastroenterology",
    description: "Digestive health support for acidity, liver care, and gastrointestinal concerns.",
    icon: Activity,
    background: "#fef3c7",
    color: "#d97706",
    highlights: ["Digestive disorder evaluations", "Nutrition & gut health planning", "Liver & biliary follow-up"],
    keywords: ["stomach", "digestion", "liver", "gut", "acid reflux"],
    hasStaticPage: false,
  },
  {
    name: "Orthopedics",
    slug: "orthopedics",
    description: "Diagnosis and recovery plans for joint pain, sports injuries, and bone health.",
    icon: Bone,
    background: "#ece9fb",
    color: "#8b5cf6",
    highlights: ["Joint & spine consultations", "Sports injury rehabilitation", "Fracture recovery follow-up"],
    keywords: ["bone", "joint", "knee", "back", "spine", "injury"],
    hasStaticPage: true,
  },
  {
    name: "Pediatrics",
    slug: "pediatrics",
    description: "Compassionate medical care, growth checkups, and immunizations for children.",
    icon: Baby,
    background: "#dff5e9",
    color: "#10b981",
    highlights: ["Child growth & wellness visits", "Routine immunization guidance", "Newborn & adolescent care"],
    keywords: ["child", "kids", "baby", "infant", "vaccination"],
    hasStaticPage: true,
  },
  {
    name: "Dermatology",
    slug: "dermatology",
    description: "Clinical care for skin, hair, and nail conditions including acne and eczema.",
    icon: Droplet,
    background: "#fdeee3",
    color: "#f97316",
    highlights: ["Acne & eczema treatment plans", "Allergy & rash evaluation", "Hair & scalp consultations"],
    keywords: ["skin", "hair", "rash", "acne", "eczema"],
    hasStaticPage: true,
  },
  {
    name: "Oncology",
    slug: "oncology",
    description: "Supportive cancer screening coordination, consultations, and long-term follow-up.",
    icon: ShieldPlus,
    background: "#fae8ff",
    color: "#a21caf",
    highlights: ["Early screening consultations", "Multidisciplinary care coordination", "Ongoing recovery support"],
    keywords: ["cancer", "tumor", "screening", "oncology", "biopsy"],
    hasStaticPage: false,
  },
  {
    name: "General Medicine",
    slug: "general-medicine",
    description: "Everyday primary care, chronic condition monitoring, and preventive checkups.",
    icon: Stethoscope,
    background: "#e5f0fd",
    color: "#0ea5e9",
    highlights: ["Routine health checkups", "Diabetes & thyroid management", "Acute illness consultations"],
    keywords: ["primary care", "fever", "checkup", "general", "physician"],
    hasStaticPage: true,
  },
  {
    name: "Radiology",
    slug: "radiology",
    description: "Diagnostic imaging referrals and clear interpretation support for care teams.",
    icon: Scan,
    background: "#e2e8f0",
    color: "#475569",
    highlights: ["X-ray & ultrasound coordination", "MRI & CT report guidance", "Imaging-assisted care planning"],
    keywords: ["scan", "x-ray", "mri", "ct", "ultrasound", "imaging"],
    hasStaticPage: false,
  },
];

export const DEFAULT_CLINIC_IMAGE = "/images/hospital.png";

/**
 * Illustrative demo clinic listings. These are sample entries for interface
 * demonstration only and do not represent verified operating facilities.
 */
export const demoClinics: ClinicItem[] = [
  {
    id: "uttara-heart-medical",
    name: "CareSync Central Medical Center",
    badge: "Flagship • Demo",
    shortDescription:
      "Multi-specialty outpatient center offering coordinated primary care, cardiac checkups, and diagnostic consultations.",
    fullDescription:
      "An illustrative flagship clinic profile demonstrating how multi-department CareSync outpatient facilities will present services, scheduling availability, and specialist directories once connected to live data.",
    location: "Sector 7, Uttara, Dhaka (Sample Address)",
    hours: "Sat – Thu: 8:00 AM – 9:00 PM",
    phoneNotice: "Demo listing — live booking phone number unavailable",
    image: "/images/clinic-central-medical.jpg",
    departments: ["cardiology", "neurology", "general-medicine", "radiology"],
    services: ["Outpatient consultations", "Diagnostic imaging coordination", "Preventive health checkups", "Follow-up scheduling"],
  },
  {
    id: "dhanmondi-specialty-clinic",
    name: "CareSync Specialty Care Hub",
    badge: "Specialty • Demo",
    shortDescription:
      "Focused outpatient care uniting respiratory, digestive, orthopedic, and oncology consultation rooms under one roof.",
    fullDescription:
      "An illustrative specialty hub entry showcasing department grouping, clinic hours, and care coordination details. Replace with verified clinic records when backend integration is active.",
    location: "Road 27, Dhanmondi, Dhaka (Sample Address)",
    hours: "Sun – Thu: 9:00 AM – 8:00 PM",
    phoneNotice: "Demo listing — live booking phone number unavailable",
    image: "/images/clinic-specialty-hub.jpg",
    departments: ["pulmonology", "gastroenterology", "orthopedics", "oncology"],
    services: ["Specialist referrals", "Chronic care monitoring", "Rehabilitation consultations", "Report review visits"],
  },
  {
    id: "banani-family-wellness",
    name: "CareSync Family & Wellness Clinic",
    badge: "Family Care • Demo",
    shortDescription:
      "Welcoming neighborhood clinic focused on pediatric checkups, dermatology care, and everyday family medicine.",
    fullDescription:
      "An illustrative family wellness clinic profile highlighting accessible outpatient hours and family-oriented departments. All details shown here are placeholder demo data.",
    location: "Block E, Banani, Dhaka (Sample Address)",
    hours: "Sat – Fri: 9:00 AM – 7:00 PM",
    phoneNotice: "Demo listing — live booking phone number unavailable",
    image: "/images/clinic-family-wellness.jpg",
    departments: ["pediatrics", "dermatology", "general-medicine"],
    services: ["Child wellness checkups", "Skin & hair consultations", "General family care", "Immunization guidance"],
  },
  {
    id: "gulshan-diagnostic-pavilion",
    name: "CareSync Diagnostic & Heart Pavilion",
    badge: "Diagnostics • Demo",
    shortDescription:
      "Streamlined diagnostic and consultation clinic supporting imaging referrals, cardiac evaluations, and neurology reviews.",
    fullDescription:
      "An illustrative diagnostic pavilion listing showing how imaging and specialist review facilities can be browsed and filtered by department inside CareSync.",
    location: "Gulshan Avenue, Dhaka (Sample Address)",
    hours: "Sat – Thu: 7:30 AM – 10:00 PM",
    phoneNotice: "Demo listing — live booking phone number unavailable",
    image: "/images/clinic-diagnostic-pavilion.jpg",
    departments: ["radiology", "cardiology", "neurology", "orthopedics"],
    services: ["Imaging referral desk", "Cardiac screening visits", "Neurology consultations", "Digital report handoff"],
  },
];

export const helpQuickLinks: HelpLinkItem[] = [
  {
    label: "Find Specialists",
    description: "Browse doctors by specialty and experience",
    href: routes.specialistSearch,
  },
  {
    label: "How It Works",
    description: "See the four-step CareSync booking flow",
    href: routes.howItWorks,
  },
  {
    label: "Contact Support",
    description: "View CareSync support options",
    href: routes.contact,
  },
  {
    label: "Patient Login",
    description: "Access your CareSync account",
    href: routes.login,
  },
  {
    label: "Create an Account",
    description: "Register to get started with CareSync",
    href: routes.register,
  },
];
