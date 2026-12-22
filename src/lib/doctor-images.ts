/**
 * Permanent central filename-based mapping for doctor profile photographs.
 *
 * All files live in `public/images/` as static public assets (never ES imports),
 * so replacing any image file on disk with the same filename and extension
 * automatically updates the photo across the Homepage, Find Specialists,
 * Doctor Details, and Book Appointment pages without editing code.
 *
 * Gender convention:
 * - Odd keys  (doctor-1, doctor-3, doctor-5, doctor-7) => Male doctor
 * - Even keys (doctor-2, doctor-4, doctor-6, doctor-8) => Female doctor
 */
export const DOCTOR_IMAGES = {
  "doctor-1": "/images/doctor-1.png",
  "doctor-2": "/images/doctor-2.png",
  "doctor-3": "/images/doctor-3.png",
  "doctor-4": "/images/doctor-4.png",
  "doctor-5": "/images/doctor-5.png",
  "doctor-6": "/images/doctor-6.png",
  "doctor-7": "/images/doctor-7.png",
  "doctor-8": "/images/doctor-8.png",
} as const;

export type DoctorImageKey = keyof typeof DOCTOR_IMAGES;

export function getDoctorImagePath(imageKey: DoctorImageKey): string {
  return DOCTOR_IMAGES[imageKey];
}
