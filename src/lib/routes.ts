/**
 * Route and section-anchor catalogue for CareSync.
 *
 * Centralized destinations keep navigation, auth redirects, and feature links
 * consistent across the application.
 */
export const routes = {
  paymentResult: "/payment/result",
  home: "/#home",
  login: "/login",
  register: "/register",
  dashboard: "/patient/dashboard",
  patientDashboard: "/patient/dashboard",
  operator: "/operator/dashboard",
  operatorDashboard: "/operator/dashboard",
  operatorPending: "/operator/dashboard",
  admin: "/admin/dashboard",
  adminDashboard: "/admin/dashboard",
  specialistSearch: "/find-specialists",
  hero: "/ai-health-assistant",
  specialists: "/#specialists",
  departments: "/departments",
  howItWorks: "/how-it-works",
  impact: "/#impact",
  testimonials: "/#testimonials",
  about: "/about",
  contact: "/contact",
  privacy: "/privacy-policy",
  terms: "/terms-of-service",
} as const;

export const departmentRoute = (slug: string) => `/departments/${slug}`;
export const doctorDetailsRoute = (id: string) => `/doctors/${id}`;
export const bookAppointmentRoute = (doctorId: string) => `/book-appointment/${doctorId}`;
