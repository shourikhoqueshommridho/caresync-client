import {
  calculateConsultationFeeMinorUnits,
  normalizeSelectedModes,
  type SafeSlot,
} from "./booking";
import type { PublicDoctor } from "./doctor-directory";
import type { EducationEntry } from "./doctor-profile";
import { getDoctorById, type DoctorProfile } from "./doctors";

/**
 * Local adapter for the illustrative demo doctors in `@/lib/doctors`.
 * Demo slugs (for example `ahmed-rahman`) are not MongoDB ObjectIds, so they
 * are resolved from the demo dataset instead of the public doctor API.
 * No API requests or fake API responses are involved.
 */

const DEMO_TIMEZONE = "Asia/Dhaka";
const DEMO_UTC_OFFSET_HOURS = 6;
const DEMO_SLOT_DURATION_MINUTES = 30;
const MS_PER_DAY = 86_400_000;

export interface DemoDoctorResolution {
  doctor: PublicDoctor;
  slots: SafeSlot[];
}

/** Resolves a URL slug against the existing demo doctor dataset. */
export function getDemoDoctorBySlug(slug: string): DoctorProfile | undefined {
  return getDoctorById(slug.trim());
}

function utcDayNumber(isoDate: string | undefined): number | null {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    return null;
  }
  const parsed = Date.parse(`${isoDate}T00:00:00.000Z`);
  return Number.isNaN(parsed) ? null : Math.floor(parsed / MS_PER_DAY);
}

/**
 * Maps the static demo schedule days onto upcoming calendar dates starting
 * tomorrow, preserving the original spacing between scheduled days so demo
 * slots stay bookable regardless of when the demo is viewed.
 */
function getUpcomingDemoDates(demo: DoctorProfile): string[] {
  const now = new Date();
  const firstUpcomingDay = Math.floor(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate() + 1,
    ) / MS_PER_DAY,
  );
  const originalFirstDay = utcDayNumber(demo.demoSchedule[0]?.date);

  return demo.demoSchedule.map((day, index) => {
    const originalDay = utcDayNumber(day.date);
    const offset =
      originalFirstDay !== null && originalDay !== null
        ? Math.max(0, originalDay - originalFirstDay)
        : index;
    return new Date((firstUpcomingDay + offset) * MS_PER_DAY)
      .toISOString()
      .slice(0, 10);
  });
}

function parseDemoTime(
  time: string,
): { hour24: number; minute: number; label: string } | null {
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(time.trim());
  if (!match) {
    return null;
  }

  let hour = Number.parseInt(match[1], 10);
  const minute = Number.parseInt(match[2], 10);
  const meridiem = match[3].toUpperCase();
  if (hour < 1 || hour > 12 || minute < 0 || minute > 59) {
    return null;
  }

  if (meridiem === "AM") {
    hour %= 12;
  } else {
    hour = (hour % 12) + 12;
  }

  return { hour24: hour, minute, label: match[0] };
}

function formatDemoClock(hour24: number, minute: number): string {
  const meridiem = hour24 < 12 ? "AM" : "PM";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${String(hour12).padStart(2, "0")}:${String(minute).padStart(2, "0")} ${meridiem}`;
}

/** Builds bookable demo slots from the doctor dataset's `demoSchedule`. */
export function getDemoDoctorSlots(demo: DoctorProfile): SafeSlot[] {
  const dates = getUpcomingDemoDates(demo);
  const modes = normalizeSelectedModes(demo.consultationModes);
  const feeMinorUnits = calculateConsultationFeeMinorUnits(modes) ?? 0;

  return demo.demoSchedule.flatMap((day, dayIndex) => {
    const date = dates[dayIndex];
    if (!date) {
      return [];
    }

    return day.slots.flatMap((slot) => {
      if (!slot.available) {
        return [];
      }
      const parsed = parseDemoTime(slot.time);
      if (!parsed) {
        return [];
      }

      const startAt = new Date(
        `${date}T${String(parsed.hour24).padStart(2, "0")}:${String(parsed.minute).padStart(2, "0")}:00+0${DEMO_UTC_OFFSET_HOURS}:00`,
      );
      if (Number.isNaN(startAt.getTime())) {
        return [];
      }

      const endAt = new Date(
        startAt.getTime() + DEMO_SLOT_DURATION_MINUTES * 60_000,
      );
      const endTimeHour =
        (endAt.getUTCHours() + DEMO_UTC_OFFSET_HOURS) % 24;
      const endTimeMinute = endAt.getUTCMinutes();

      return [
        {
          id: `${demo.id}-${date}-${slot.id}`,
          operatorId: demo.id,
          date,
          startTime: parsed.label,
          endTime: formatDemoClock(endTimeHour, endTimeMinute),
          timezone: DEMO_TIMEZONE,
          startAt: startAt.toISOString(),
          endAt: endAt.toISOString(),
          consultationModes: [...modes],
          fee: feeMinorUnits / 100,
          feeMinorUnits,
          currency: "BDT",
          status: "AVAILABLE",
          createdAt: `${date}T00:00:00.000Z`,
          updatedAt: `${date}T00:00:00.000Z`,
        } satisfies SafeSlot,
      ];
    });
  });
}

function parseEducationEntry(entry: string): EducationEntry {
  const [rawDegrees = "", rawInstitution = ""] = entry.split("—");
  const yearMatch = /(?:\s*·\s*)(\d{4})\s*$/.exec(rawInstitution);
  return {
    degrees: rawDegrees.trim(),
    institution: yearMatch
      ? rawInstitution.slice(0, yearMatch.index).trim()
      : rawInstitution.trim(),
    passingYear: yearMatch
      ? Number.parseInt(yearMatch[1], 10)
      : 0,
  };
}

/** Projects a demo doctor onto the same `PublicDoctor` shape used by the UI. */
export function toDemoPublicDoctor(demo: DoctorProfile): PublicDoctor {
  const upcomingDate = getUpcomingDemoDates(demo)[0] ?? "2026-01-01";
  return {
    id: demo.id,
    name: demo.name,
    profileImage: demo.image,
    bio: demo.bio,
    location: demo.location,
    department: {
      id: demo.departmentSlug,
      name: demo.departmentName,
      slug: demo.departmentSlug,
    },
    specialties: [demo.specialty, ...demo.specializations],
    currency: "BDT",
    createdAt: `${upcomingDate}T00:00:00.000Z`,
    professionalProfile: {
      designation: demo.qualification,
      biography: `${demo.bio} ${demo.aboutExtended}`.trim(),
      yearsOfExperience: demo.yearsExperience,
      specialties: [demo.specialty, ...demo.specializations],
      languages: demo.languages,
      education: demo.education.map(parseEducationEntry),
      hospitalInfo: {
        hospitalName: demo.clinic,
        hospitalAddress: demo.location,
      },
      consultationInfo: {
        consultationCurrency: "BDT",
        consultationDuration: DEMO_SLOT_DURATION_MINUTES,
        consultationModes: normalizeSelectedModes(demo.consultationModes),
      },
    },
  };
}

export function resolveDemoDoctorProfile(
  slug: string,
): DemoDoctorResolution | null {
  const demo = getDemoDoctorBySlug(slug);
  if (!demo) {
    return null;
  }

  return {
    doctor: toDemoPublicDoctor(demo),
    slots: getDemoDoctorSlots(demo),
  };
}
