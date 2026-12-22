import { routes } from "@/lib/routes";

export const AI_ASSISTANT_API_ENDPOINT = "/api/ai-health-assistant";

export type ChatRole = "user" | "assistant" | "system";

export type MessageStatus = "sent" | "error" | "not-configured";

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  timestamp: string;
  status?: MessageStatus;
  disclaimer?: string;
  isEmergency?: boolean;
  retryPrompt?: string;
}

export interface ConversationSession {
  id: string;
  title: string;
  createdAt: string;
  messages: ChatMessage[];
}

export interface SuggestedQuestion {
  id: string;
  category: string;
  question: string;
}

export interface QuickActionCard {
  id: string;
  title: string;
  description: string;
  href: string;
  ctaLabel: string;
  iconKey: "search" | "building" | "phone";
}

export interface SafetyGuideline {
  id: string;
  title: string;
  detail: string;
}

export interface AssistantApiRequest {
  messages: Array<{
    role: "user" | "assistant";
    content: string;
  }>;
}

export interface AssistantApiResponse {
  reply?: string;
  disclaimer?: string;
  isEmergency?: boolean;
  provider?: string;
  model?: string;
  error?: string;
}

export const EMERGENCY_NUMBER = "999";

export const MEDICAL_DISCLAIMER =
  "This AI Health Assistant provides general health education only. It does not diagnose medical conditions, prescribe medications or dosages, or replace professional medical advice. Always consult a qualified healthcare professional for concerning symptoms or treatment decisions.";

export const SUGGESTED_QUESTIONS: SuggestedQuestion[] = [
  {
    id: "flu-symptoms",
    category: "Symptoms",
    question: "What are the common symptoms of flu?",
  },
  {
    id: "healthy-lifestyle",
    category: "Wellness",
    question: "How can I maintain a healthy lifestyle?",
  },
  {
    id: "headache-specialist",
    category: "Specialist Guidance",
    question: "Which medical specialist should I consult for a headache?",
  },
  {
    id: "dehydration-causes",
    category: "General Health",
    question: "What are the common causes of dehydration?",
  },
];

export const QUICK_ACTIONS: QuickActionCard[] = [
  {
    id: "find-specialists",
    title: "Find Specialists",
    description: "Browse qualified doctors by specialty, location, and availability.",
    href: routes.specialistSearch,
    ctaLabel: "Browse Doctors",
    iconKey: "search",
  },
  {
    id: "clinics-departments",
    title: "Clinics & Departments",
    description: "Explore CareSync medical departments and outpatient services.",
    href: routes.departments,
    ctaLabel: "View Departments",
    iconKey: "building",
  },
  {
    id: "contact-support",
    title: "Contact CareSync",
    description: "Reach our support team for platform help and general inquiries.",
    href: routes.contact,
    ctaLabel: "Get in Touch",
    iconKey: "phone",
  },
];

export const SAFETY_GUIDELINES: SafetyGuideline[] = [
  {
    id: "education-only",
    title: "General health education only",
    detail: "Designed to help you understand everyday health topics and prepare questions for a doctor.",
  },
  {
    id: "no-diagnosis",
    title: "No diagnosis or prescriptions",
    detail: "The assistant cannot confirm conditions, recommend drug dosages, or prescribe treatments.",
  },
  {
    id: "privacy-reminder",
    title: "Avoid sharing sensitive records",
    detail: "Do not enter passwords, payment details, or confidential medical IDs into the chat.",
  },
];
