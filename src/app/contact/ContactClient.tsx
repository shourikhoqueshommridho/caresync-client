"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock,
  CreditCard,
  Headphones,
  HelpCircle,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  Send,
  ShieldAlert,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import {
  submitContactMessageRequest,
  type ContactCategory,
} from "@/lib/contact";
import { routes } from "@/lib/routes";

interface SupportCategory {
  id: ContactCategory;
  label: string;
  description: string;
  defaultSubject: string;
  icon: LucideIcon;
  iconBg: string;
  iconColor: string;
}

const supportCategories: readonly SupportCategory[] = [
  {
    id: "APPOINTMENT_SUPPORT",
    label: "Appointment Support",
    description: "Booking questions, slot availability, cancellations, or rescheduling guidance.",
    defaultSubject: "Appointment Support",
    icon: CalendarCheck,
    iconBg: "bg-blue-50",
    iconColor: "text-primary",
  },
  {
    id: "PAYMENT_ISSUES",
    label: "Payment Issues",
    description: "SSLCommerz checkout status, pending BDT transactions, or payment verification.",
    defaultSubject: "Payment Issue",
    icon: CreditCard,
    iconBg: "bg-emerald-50",
    iconColor: "text-emerald-600",
  },
  {
    id: "TECHNICAL_SUPPORT",
    label: "Technical Support",
    description: "Account access, login restoration, dashboard errors, or avatar upload issues.",
    defaultSubject: "Technical Support",
    icon: Wrench,
    iconBg: "bg-amber-50",
    iconColor: "text-amber-600",
  },
  {
    id: "GENERAL_INQUIRY",
    label: "General Inquiry",
    description: "Platform information, operator onboarding, department listings, or feedback.",
    defaultSubject: "General Inquiry",
    icon: MessageSquare,
    iconBg: "bg-indigo-50",
    iconColor: "text-indigo-600",
  },
];

interface ContactDetail {
  label: string;
  value: string;
  note: string;
  icon: LucideIcon;
  href?: string;
  external?: boolean;
  ariaLabel?: string;
}

const contactDetails: readonly ContactDetail[] = [
  {
    label: "Support Email",
    value: "shourikshommridho@gmail.com",
    note: "Opens your default email application with the address prefilled.",
    icon: Mail,
    href: "mailto:shourikshommridho@gmail.com",
    ariaLabel: "Email CareSync support at shourikshommridho@gmail.com",
  },
  {
    label: "Support Phone",
    value: "01611820485",
    note: "Call directly from a supported phone or calling app.",
    icon: Phone,
    href: "tel:+8801611820485",
    ariaLabel: "Call CareSync support at 01611820485",
  },
  {
    label: "Office Address",
    value: "Uttara Sector 12, Dhaka",
    note: "Opens the location in Google Maps in a new tab.",
    icon: MapPin,
    href: "https://www.google.com/maps/search/?api=1&query=Uttara%20Sector%2012%2C%20Dhaka",
    external: true,
    ariaLabel: "View Uttara Sector 12, Dhaka on Google Maps (opens in a new tab)",
  },
];

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

const faqItems: readonly FaqItem[] = [
  {
    id: "faq-booking",
    question: "How do I book an appointment with a specialist?",
    answer:
      "Browse verified doctors on the Find Specialists page, open a specialist profile, select an available time slot, and follow the booking checkout flow. Only approved, active specialists appear in the public directory.",
  },
  {
    id: "faq-payment",
    question: "How are consultation payments processed and verified?",
    answer:
      "Checkout uses SSLCommerz with BDT currency enforcement on the server. Appointments are confirmed only after the backend verifies the transaction directly with SSLCommerz's Validation API—never from redirect parameters alone.",
  },
  {
    id: "faq-accounts",
    question: "What is the difference between Patient, Operator, and Admin accounts?",
    answer:
      "Patients can discover doctors, book/cancel eligible appointments, and view payment history. Operators (doctors) must be approved by an Admin before publishing slots, managing patient queues, or viewing analytics. Admins oversee approvals, users, departments, and verified platform transactions.",
  },
  {
    id: "faq-online",
    question: "Can I use CareSync for online consultations and health questions?",
    answer:
      "CareSync supports both online and in-person consultation modes depending on each operator's published slots. For general everyday health education between visits, you can also use the AI Health Assistant—remembering it does not diagnose or replace a licensed doctor.",
  },
];

interface FormValues {
  fullName: string;
  email: string;
  subject: string;
  message: string;
}

interface FormErrors {
  fullName?: string;
  email?: string;
  subject?: string;
  message?: string;
}

const INITIAL_VALUES: FormValues = {
  fullName: "",
  email: "",
  subject: "",
  message: "",
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateForm(values: FormValues): FormErrors {
  const errors: FormErrors = {};
  const trimmedName = values.fullName.trim();
  const trimmedEmail = values.email.trim();
  const trimmedSubject = values.subject.trim();
  const trimmedMessage = values.message.trim();

  if (trimmedName.length < 2) {
    errors.fullName = "Please enter your full name (at least 2 characters).";
  } else if (trimmedName.length > 100) {
    errors.fullName = "Full name cannot exceed 100 characters.";
  }

  if (!trimmedEmail) {
    errors.email = "Please enter your email address.";
  } else if (trimmedEmail.length > 254) {
    errors.email = "Email address cannot exceed 254 characters.";
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = "Please enter a valid email address.";
  }

  if (trimmedSubject.length < 3) {
    errors.subject = "Please enter a subject (at least 3 characters).";
  } else if (trimmedSubject.length > 150) {
    errors.subject = "Subject cannot exceed 150 characters.";
  }

  if (trimmedMessage.length < 10) {
    errors.message = "Please enter a message of at least 10 characters.";
  } else if (trimmedMessage.length > 2000) {
    errors.message = "Message cannot exceed 2000 characters.";
  }

  return errors;
}

export default function ContactClient() {
  const [selectedCategory, setSelectedCategory] = useState<ContactCategory>("GENERAL_INQUIRY");
  const [values, setValues] = useState<FormValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusNotice, setStatusNotice] = useState<{
    type: "success" | "error";
    message: string;
    referenceId?: string;
  } | null>(null);
  const [openFaqId, setOpenFaqId] = useState<string | null>(faqItems[0]?.id ?? null);

  function handleSelectCategory(category: SupportCategory) {
    setSelectedCategory(category.id);
    setValues((current) => ({ ...current, subject: category.defaultSubject }));
    setErrors((current) => ({ ...current, subject: undefined }));
    if (statusNotice) {
      setStatusNotice(null);
    }
  }

  function handleFieldChange(field: keyof FormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    if (errors[field]) {
      setErrors((current) => ({ ...current, [field]: undefined }));
    }
    if (statusNotice) {
      setStatusNotice(null);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const validationErrors = validateForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setStatusNotice({
        type: "error",
        message: "Please review and fix the highlighted fields before continuing.",
      });
      return;
    }

    setErrors({});
    setIsSubmitting(true);
    setStatusNotice(null);

    try {
      const result = await submitContactMessageRequest({
        fullName: values.fullName,
        email: values.email,
        subject: values.subject,
        message: values.message,
        category: selectedCategory,
      });

      if (!result.ok) {
        setStatusNotice({
          type: "error",
          message: result.message,
        });
        return;
      }

      // Reset form only after backend confirms database persistence (HTTP 201 + success: true).
      setValues(INITIAL_VALUES);
      setSelectedCategory("GENERAL_INQUIRY");
      setStatusNotice({
        type: "success",
        message: result.message,
        referenceId: result.data.id,
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      {/* 1. Hero Section */}
      <section
        aria-labelledby="contact-hero-heading"
        className="hero-gradient relative overflow-hidden border-b border-blue-100/80"
      >
        <div className="mx-auto max-w-[1640px] px-5 py-12 sm:px-8 md:py-16 lg:px-12 lg:py-20">
          <div className="animate-rise max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-white/90 px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-primary shadow-sm">
              <Headphones size={14} aria-hidden="true" />
              Contact CareSync
            </span>
            <h1
              id="contact-hero-heading"
              className="text-balance mt-5 text-[38px] font-extrabold leading-[1.06] tracking-[-0.035em] text-navy sm:text-[48px] lg:text-[54px]"
            >
              We&apos;re Here to Help With Your Care Journey
            </h1>
            <p className="mt-4 max-w-2xl text-base font-medium leading-relaxed text-slate-ink sm:text-lg">
              Have a question about finding a specialist, booking a consultation slot, verifying an
              SSLCommerz payment, or managing your account? Choose a support topic below or review
              our quick answers.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a
                href="#contact-form"
                className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-primary px-6 text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-700"
              >
                Go to Contact Form
                <ArrowRight size={16} aria-hidden="true" />
              </a>
              <Link
                href={routes.specialistSearch}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-full border border-[#d6e2f5] bg-white px-6 text-sm font-bold text-navy transition-colors hover:bg-[#f4f7fc]"
              >
                Find Specialists
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1640px] space-y-12 px-5 py-12 sm:px-8 lg:space-y-16 lg:px-12 lg:py-16">
        {/* 2. Emergency Notice */}
        <section
          aria-labelledby="emergency-notice-heading"
          role="note"
          className="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50/90 p-5 text-rose-950 sm:flex-row sm:items-start sm:gap-4 sm:p-6"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
            <AlertTriangle size={20} aria-hidden="true" />
          </span>
          <div>
            <h2
              id="emergency-notice-heading"
              className="text-base font-extrabold text-rose-900"
            >
              Not an Emergency Medical Service
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-rose-900/90">
              CareSync is designed for non-emergency specialist scheduling and general health
              information. If you or someone else is experiencing chest pain, severe breathing
              difficulty, stroke symptoms, uncontrolled bleeding, or any life-threatening emergency,
              please call your <strong>local emergency services</strong> immediately or go to the
              nearest hospital emergency department.
            </p>
          </div>
        </section>

        {/* 3. Support Categories */}
        <section aria-labelledby="support-categories-heading">
          <div className="mb-6">
            <span className="text-xs font-extrabold uppercase tracking-wider text-primary">
              Support Topics
            </span>
            <h2
              id="support-categories-heading"
              className="mt-1 text-2xl font-extrabold tracking-tight text-navy sm:text-3xl"
            >
              How Can We Assist You?
            </h2>
            <p className="mt-1.5 text-sm text-slate-ink">
              Select a category to tag your inquiry and pre-fill your subject in the form below.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {supportCategories.map((category) => {
              const Icon = category.icon;
              const active = selectedCategory === category.id;
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => handleSelectCategory(category)}
                  aria-pressed={active}
                  className={`flex h-full cursor-pointer flex-col rounded-2xl border p-5 text-left transition-all ${
                    active
                      ? "border-primary bg-white shadow-md ring-2 ring-primary/15"
                      : "border-[#e3eaf6] bg-white hover:border-[#bfd3f5] hover:shadow-sm"
                  }`}
                >
                  <span
                    className={`flex size-11 items-center justify-center rounded-xl ${category.iconBg} ${category.iconColor}`}
                  >
                    <Icon size={20} aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-base font-extrabold text-navy">{category.label}</h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-slate-ink">
                    {category.description}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* 4. Contact Information & Contact Form */}
        <section
          id="contact-form"
          aria-labelledby="contact-form-heading"
          className="grid grid-cols-1 gap-8 lg:grid-cols-12"
        >
          {/* Contact Information */}
          <div className="space-y-4 lg:col-span-5">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-primary">
                Support Details
              </span>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-navy">
                Contact Information
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-ink">
                Reach CareSync directly using the email, phone number, or office address below.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
              {contactDetails.map(({ label, value, note, icon: Icon, href, external, ariaLabel }) => (
                <div
                  key={label}
                  className="card-surface flex items-start gap-3.5 rounded-2xl p-4 sm:p-5"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-primary">
                    <Icon size={18} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-slate-ink">
                      {label}
                    </p>
                    {href ? (
                      <a
                        href={href}
                        aria-label={ariaLabel}
                        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                        className="mt-0.5 inline-block break-words rounded-sm text-sm font-extrabold text-navy underline decoration-transparent underline-offset-4 transition-colors hover:text-primary hover:decoration-primary focus-visible:text-primary focus-visible:underline focus-visible:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2"
                      >
                        {value}
                      </a>
                    ) : (
                      <p className="mt-0.5 break-words text-sm font-extrabold text-navy">{value}</p>
                    )}
                    <p className="mt-1 text-xs text-slate-ink/85">{note}</p>
                  </div>
                </div>
              ))}

              {/* Support Availability */}
              <div className="card-surface rounded-2xl p-4 sm:col-span-2 sm:p-5 lg:col-span-1">
                <div className="flex items-start gap-3.5">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-primary">
                    <Clock size={18} aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-slate-ink">
                      Support Availability
                    </p>

                    <ul className="mt-2.5 space-y-2">
                      <li className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3 py-2">
                        <span className="inline-flex items-center gap-2 text-xs font-bold text-emerald-900">
                          <CalendarDays
                            size={14}
                            className="shrink-0 text-emerald-700"
                            aria-hidden="true"
                          />
                          Sunday – Thursday
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-800">
                          <span
                            className="size-1.5 rounded-full bg-emerald-600"
                            aria-hidden="true"
                          />
                          9:00 AM – 6:00 PM
                        </span>
                      </li>

                      <li className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e3eaf6] bg-[#f8faff] px-3 py-2">
                        <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-ink">
                          <CalendarDays
                            size={14}
                            className="shrink-0 text-slate-ink/70"
                            aria-hidden="true"
                          />
                          Friday – Saturday
                        </span>
                        <span className="rounded-full border border-[#d6e2f5] bg-white px-2.5 py-0.5 text-[11px] font-bold text-slate-ink">
                          Closed
                        </span>
                      </li>
                    </ul>

                    <div className="mt-2.5 flex items-start gap-2.5 rounded-xl border border-blue-200/80 bg-blue-50/60 px-3 py-2.5">
                      <MessageCircle
                        size={15}
                        className="mt-0.5 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      <p className="text-xs leading-relaxed text-navy">
                        <span className="font-bold">Support Response Time:</span>{" "}
                        <span className="font-extrabold text-primary">
                          Within 24–48 business hours.
                        </span>
                      </p>
                    </div>

                    <div className="mt-2 flex items-start gap-2.5 rounded-xl border border-rose-200/80 bg-rose-50/70 px-3 py-2.5">
                      <ShieldAlert
                        size={15}
                        className="mt-0.5 shrink-0 text-rose-700"
                        aria-hidden="true"
                      />
                      <p className="text-xs leading-relaxed text-rose-900">
                        <span className="font-bold">Emergency Medical Assistance:</span> Contact
                        local emergency services.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Contact Form */}
          <div className="card-surface rounded-3xl p-6 sm:p-8 lg:col-span-7">
            <div>
              <h2
                id="contact-form-heading"
                className="text-xl font-extrabold text-navy sm:text-2xl"
              >
                Send a Support Message
              </h2>
              <p className="mt-1 text-sm text-slate-ink">
                All fields are required. Please avoid including sensitive medical records or
                account passwords.
              </p>
            </div>

            <form
              onSubmit={(event) => void handleSubmit(event)}
              noValidate
              className="mt-6 space-y-5"
            >
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="contact-full-name"
                    className="mb-1.5 block text-xs font-bold text-navy"
                  >
                    Full Name <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="contact-full-name"
                    name="fullName"
                    type="text"
                    autoComplete="name"
                    value={values.fullName}
                    disabled={isSubmitting}
                    onChange={(event) => handleFieldChange("fullName", event.target.value)}
                    aria-invalid={Boolean(errors.fullName)}
                    aria-describedby={errors.fullName ? "contact-full-name-error" : undefined}
                    placeholder="Enter your full name"
                    className={`min-h-[44px] w-full rounded-xl border bg-[#f8faff] px-3.5 text-sm text-navy placeholder:text-[#7a89a8] transition-colors focus:bg-white ${
                      errors.fullName ? "border-rose-400" : "border-[#d6e2f5] focus:border-primary"
                    }`}
                  />
                  {errors.fullName && (
                    <p
                      id="contact-full-name-error"
                      role="alert"
                      className="mt-1.5 text-xs font-semibold text-rose-700"
                    >
                      {errors.fullName}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="contact-email"
                    className="mb-1.5 block text-xs font-bold text-navy"
                  >
                    Email Address <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={values.email}
                    disabled={isSubmitting}
                    onChange={(event) => handleFieldChange("email", event.target.value)}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? "contact-email-error" : undefined}
                    placeholder="you@example.com"
                    className={`min-h-[44px] w-full rounded-xl border bg-[#f8faff] px-3.5 text-sm text-navy placeholder:text-[#7a89a8] transition-colors focus:bg-white ${
                      errors.email ? "border-rose-400" : "border-[#d6e2f5] focus:border-primary"
                    }`}
                  />
                  {errors.email && (
                    <p
                      id="contact-email-error"
                      role="alert"
                      className="mt-1.5 text-xs font-semibold text-rose-700"
                    >
                      {errors.email}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="contact-subject"
                  className="mb-1.5 block text-xs font-bold text-navy"
                >
                  Subject <span className="text-rose-600">*</span>
                </label>
                <input
                  id="contact-subject"
                  name="subject"
                  type="text"
                  value={values.subject}
                  disabled={isSubmitting}
                  onChange={(event) => handleFieldChange("subject", event.target.value)}
                  aria-invalid={Boolean(errors.subject)}
                  aria-describedby={errors.subject ? "contact-subject-error" : undefined}
                  placeholder="How can we help?"
                  className={`min-h-[44px] w-full rounded-xl border bg-[#f8faff] px-3.5 text-sm text-navy placeholder:text-[#7a89a8] transition-colors focus:bg-white ${
                    errors.subject ? "border-rose-400" : "border-[#d6e2f5] focus:border-primary"
                  }`}
                />
                {errors.subject && (
                  <p
                    id="contact-subject-error"
                    role="alert"
                    className="mt-1.5 text-xs font-semibold text-rose-700"
                  >
                    {errors.subject}
                  </p>
                )}
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label htmlFor="contact-message" className="text-xs font-bold text-navy">
                    Message <span className="text-rose-600">*</span>
                  </label>
                  <span className="text-[11px] font-medium text-slate-ink">
                    {values.message.length}/2000
                  </span>
                </div>
                <textarea
                  id="contact-message"
                  name="message"
                  rows={5}
                  value={values.message}
                  disabled={isSubmitting}
                  onChange={(event) => handleFieldChange("message", event.target.value)}
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby={errors.message ? "contact-message-error" : undefined}
                  placeholder="Describe your question or issue in detail (minimum 10 characters)..."
                  className={`w-full resize-y rounded-xl border bg-[#f8faff] px-3.5 py-3 text-sm text-navy placeholder:text-[#7a89a8] transition-colors focus:bg-white ${
                    errors.message ? "border-rose-400" : "border-[#d6e2f5] focus:border-primary"
                  }`}
                />
                {errors.message && (
                  <p
                    id="contact-message-error"
                    role="alert"
                    className="mt-1.5 text-xs font-semibold text-rose-700"
                  >
                    {errors.message}
                  </p>
                )}
              </div>

              {statusNotice && (
                <div
                  role={statusNotice.type === "error" ? "alert" : "status"}
                  className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-[13px] font-medium ${
                    statusNotice.type === "success"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                      : "border-rose-200 bg-rose-50 text-rose-800"
                  }`}
                >
                  {statusNotice.type === "success" ? (
                    <CheckCircle2
                      size={17}
                      className="mt-0.5 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                  ) : (
                    <AlertCircle size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
                  )}
                  <div>
                    <p>{statusNotice.message}</p>
                    {statusNotice.referenceId && (
                      <p className="mt-1 text-xs font-semibold text-emerald-800">
                        Reference ID: <span className="font-mono">{statusNotice.referenceId}</span>
                      </p>
                    )}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <p className="text-xs text-slate-ink">
                  Category:{" "}
                  <span className="font-bold text-navy">
                    {supportCategories.find((c) => c.id === selectedCategory)?.label ??
                      "General Inquiry"}
                  </span>
                </p>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full bg-primary px-6 text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                      Sending…
                    </>
                  ) : (
                    <>
                      <Send size={15} aria-hidden="true" />
                      Send Message
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </section>

        {/* 5. Location Section */}
        <section aria-labelledby="location-heading">
          <div className="card-surface flex flex-col items-start justify-between gap-5 rounded-3xl p-6 sm:flex-row sm:items-center sm:p-8">
            <div className="flex items-start gap-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-primary">
                <MapPin size={22} aria-hidden="true" />
              </span>
              <div>
                <h2 id="location-heading" className="text-xl font-extrabold text-navy">
                  Office Location &amp; Map
                </h2>
                <a
                  href="https://www.google.com/maps/search/?api=1&query=Uttara%20Sector%2012%2C%20Dhaka"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Open Uttara Sector 12, Dhaka in Google Maps (opens in a new tab)"
                  className="mt-1 inline-block rounded-sm text-sm font-bold text-primary underline decoration-primary/40 underline-offset-4 transition-colors hover:text-blue-700 hover:decoration-blue-700 focus-visible:text-blue-700 focus-visible:decoration-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2"
                >
                  Uttara Sector 12, Dhaka
                </a>
                <p className="mt-1 text-xs text-slate-ink/85">
                  Opens the location in Google Maps in a new tab.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 6. FAQ Section */}
        <section aria-labelledby="faq-heading" className="pb-4">
          <div className="mb-6 flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-primary">
              <HelpCircle size={20} aria-hidden="true" />
            </span>
            <div>
              <h2
                id="faq-heading"
                className="text-2xl font-extrabold tracking-tight text-navy sm:text-3xl"
              >
                Frequently Asked Questions
              </h2>
              <p className="mt-1 text-sm text-slate-ink">
                Quick answers about booking, payments, accounts, and online consultations.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {faqItems.map((item) => {
              const isOpen = openFaqId === item.id;
              return (
                <article
                  key={item.id}
                  className="overflow-hidden rounded-2xl border border-[#e3eaf6] bg-white"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`${item.id}-panel`}
                    onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left text-sm font-extrabold text-navy transition-colors hover:bg-[#f8faff] sm:px-6 sm:text-[15px]"
                  >
                    <span>{item.question}</span>
                    <ChevronDown
                      size={18}
                      aria-hidden="true"
                      className={`shrink-0 text-primary transition-transform duration-200 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div
                      id={`${item.id}-panel`}
                      className="border-t border-[#eef2fa] px-5 py-4 text-sm leading-relaxed text-slate-ink sm:px-6"
                    >
                      {item.answer}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </>
  );
}
