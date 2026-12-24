"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  Pill,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { formatSlotDateLabel, type SafeAppointment } from "@/lib/booking";
import {
  createConsultationNoteRequest,
  createPrescriptionRequest,
  fetchConsultationNoteByAppointmentRequest,
  fetchConsultationNotePdfDataRequest,
  fetchOperatorPrescriptionsRequest,
  type ConsultationNoteDetailData,
  type PrescriptionDetailData,
  type PrescriptionMedicine,
} from "@/lib/clinical";
import { downloadConsultationNotePdf } from "@/lib/consultation-notes-pdf";

export type ClinicalModalMode = "prescription" | "notes";

interface OperatorClinicalModalProps {
  appointment: SafeAppointment;
  initialMode: ClinicalModalMode;
  onClose: () => void;
}

const EMPTY_MEDICINE: PrescriptionMedicine = {
  name: "",
  dosage: "",
  frequency: "",
  duration: "",
  instructions: "",
};

export default function OperatorClinicalModal({
  appointment,
  initialMode,
  onClose,
}: OperatorClinicalModalProps) {
  const { fetchWithAuth } = useAuth();
  const [mode, setMode] = useState<ClinicalModalMode>(initialMode);

  // Prescription state
  const [prescriptions, setPrescriptions] = useState<PrescriptionDetailData[]>([]);
  const [rxLoading, setRxLoading] = useState(true);
  const [rxError, setRxError] = useState<string | null>(null);
  const [rxSubmitting, setRxSubmitting] = useState(false);
  const [rxSuccess, setRxSuccess] = useState<string | null>(null);
  const [showRxForm, setShowRxForm] = useState(false);
  const [diagnosis, setDiagnosis] = useState("");
  const [additionalAdvice, setAdditionalAdvice] = useState("");
  const [medicines, setMedicines] = useState<PrescriptionMedicine[]>([
    { ...EMPTY_MEDICINE },
  ]);

  // Consultation notes state
  const [savedNote, setSavedNote] = useState<ConsultationNoteDetailData | null>(null);
  const [noteLoading, setNoteLoading] = useState(true);
  const [noteError, setNoteError] = useState<string | null>(null);
  const [noteSuccess, setNoteSuccess] = useState<string | null>(null);
  const [noteSubmitting, setNoteSubmitting] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const [chiefComplaint, setChiefComplaint] = useState("");
  const [symptoms, setSymptoms] = useState("");
  const [clinicalObservations, setClinicalObservations] = useState("");
  const [noteDiagnosis, setNoteDiagnosis] = useState("");
  const [treatmentPlan, setTreatmentPlan] = useState("");
  const [followUpInstructions, setFollowUpInstructions] = useState("");
  const [additionalNotes, setAdditionalNotes] = useState("");

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadClinicalData() {
      setRxLoading(true);
      setNoteLoading(true);
      setRxError(null);
      setNoteError(null);

      try {
        const [rxRes, noteRes] = await Promise.all([
          fetchOperatorPrescriptionsRequest(
            fetchWithAuth,
            { appointmentId: appointment.id, limit: 20 },
            controller.signal,
          ),
          fetchConsultationNoteByAppointmentRequest(
            fetchWithAuth,
            appointment.id,
            controller.signal,
          ),
        ]);

        if (controller.signal.aborted) return;

        if (rxRes.ok) {
          setPrescriptions(rxRes.data.prescriptions);
          setShowRxForm(rxRes.data.prescriptions.length === 0);
        } else {
          setRxError(rxRes.message);
        }

        if (noteRes.ok) {
          setSavedNote(noteRes.data.note);
        } else {
          setNoteError(noteRes.message);
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setRxError("Could not load prescription records.");
        setNoteError("Could not load consultation notes.");
      } finally {
        if (!controller.signal.aborted) {
          setRxLoading(false);
          setNoteLoading(false);
        }
      }
    }

    void loadClinicalData();
    return () => controller.abort();
  }, [appointment.id, fetchWithAuth]);

  function updateMedicine(
    index: number,
    field: keyof PrescriptionMedicine,
    value: string,
  ) {
    setMedicines((prev) =>
      prev.map((med, i) => (i === index ? { ...med, [field]: value } : med)),
    );
  }

  function addMedicineRow() {
    setMedicines((prev) => [...prev, { ...EMPTY_MEDICINE }]);
  }

  function removeMedicineRow(index: number) {
    setMedicines((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== index)));
  }

  async function handleCreatePrescription(event: React.FormEvent) {
    event.preventDefault();
    setRxError(null);
    setRxSuccess(null);

    if (diagnosis.trim().length < 2) {
      setRxError("Diagnosis must be at least 2 characters.");
      return;
    }

    const cleanedMedicines: PrescriptionMedicine[] = [];
    for (let i = 0; i < medicines.length; i += 1) {
      const med = medicines[i];
      if (!med) continue;
      if (
        !med.name.trim() ||
        !med.dosage.trim() ||
        !med.frequency.trim() ||
        !med.duration.trim()
      ) {
        setRxError(
          `Medicine #${i + 1}: name, dosage, frequency, and duration are required.`,
        );
        return;
      }
      cleanedMedicines.push({
        name: med.name.trim(),
        dosage: med.dosage.trim(),
        frequency: med.frequency.trim(),
        duration: med.duration.trim(),
        ...(med.instructions?.trim() ? { instructions: med.instructions.trim() } : {}),
      });
    }

    setRxSubmitting(true);
    try {
      const result = await createPrescriptionRequest(fetchWithAuth, appointment.id, {
        diagnosis: diagnosis.trim(),
        medicines: cleanedMedicines,
        ...(additionalAdvice.trim()
          ? { additionalAdvice: additionalAdvice.trim() }
          : {}),
      });

      if (!result.ok) {
        setRxError(result.message);
        return;
      }

      setPrescriptions((prev) => [result.data, ...prev]);
      setDiagnosis("");
      setAdditionalAdvice("");
      setMedicines([{ ...EMPTY_MEDICINE }]);
      setShowRxForm(false);
      setRxSuccess("Digital prescription created and saved.");
    } finally {
      setRxSubmitting(false);
    }
  }

  async function handleCreateNote(event: React.FormEvent) {
    event.preventDefault();
    setNoteError(null);
    setNoteSuccess(null);

    if (
      chiefComplaint.trim().length < 2 ||
      symptoms.trim().length < 2 ||
      clinicalObservations.trim().length < 2 ||
      noteDiagnosis.trim().length < 2 ||
      treatmentPlan.trim().length < 2 ||
      followUpInstructions.trim().length < 2
    ) {
      setNoteError(
        "Please complete all required consultation note fields (at least 2 characters each).",
      );
      return;
    }

    setNoteSubmitting(true);
    try {
      const result = await createConsultationNoteRequest(
        fetchWithAuth,
        appointment.id,
        {
          chiefComplaint: chiefComplaint.trim(),
          symptoms: symptoms.trim(),
          clinicalObservations: clinicalObservations.trim(),
          diagnosis: noteDiagnosis.trim(),
          treatmentPlan: treatmentPlan.trim(),
          followUpInstructions: followUpInstructions.trim(),
          ...(additionalNotes.trim()
            ? { additionalNotes: additionalNotes.trim() }
            : {}),
        },
      );

      if (!result.ok) {
        setNoteError(result.message);
        return;
      }

      setSavedNote(result.data);
      setNoteSuccess("Consultation notes saved securely.");
    } finally {
      setNoteSubmitting(false);
    }
  }

  async function handleDownloadNotesPdf() {
    if (!savedNote || downloadingPdf) return;
    setNoteError(null);
    setNoteSuccess(null);
    setDownloadingPdf(true);
    try {
      const result = await fetchConsultationNotePdfDataRequest(
        fetchWithAuth,
        savedNote.note.id,
      );
      if (!result.ok) {
        setNoteError(result.message);
        return;
      }
      downloadConsultationNotePdf(result.data);
      setNoteSuccess(`PDF ${result.data.documentNumber} downloaded.`);
    } catch {
      setNoteError("Could not generate the consultation notes PDF.");
    } finally {
      setDownloadingPdf(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="clinical-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#091e42]/50 p-3 sm:p-6"
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#dce6f7] bg-white shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#e3eaf6] bg-[#f8faff] px-5 py-4">
          <div>
            <h2
              id="clinical-modal-title"
              className="text-[16px] font-extrabold text-navy"
            >
              Clinical Records · {appointment.patientName}
            </h2>
            <p className="mt-0.5 text-[12px] text-[#58698b]">
              {formatSlotDateLabel(appointment.date)} · {appointment.startTime}–
              {appointment.endTime} · Ref: {appointment.id.slice(-8).toUpperCase()}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close clinical records modal"
            className="rounded-lg border border-[#d6e0f0] bg-white p-1.5 text-slate-ink hover:bg-[#eef4ff] hover:text-navy"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="flex gap-2 border-b border-[#e3eaf6] bg-white px-5 pt-3">
          <button
            type="button"
            onClick={() => setMode("prescription")}
            className={`inline-flex cursor-pointer items-center gap-1.5 border-b-2 px-3 pb-2.5 text-[12.5px] font-bold transition ${
              mode === "prescription"
                ? "border-primary text-primary"
                : "border-transparent text-slate-ink hover:text-navy"
            }`}
          >
            <Pill size={14} aria-hidden="true" />
            Digital Prescription
          </button>
          <button
            type="button"
            onClick={() => setMode("notes")}
            className={`inline-flex cursor-pointer items-center gap-1.5 border-b-2 px-3 pb-2.5 text-[12.5px] font-bold transition ${
              mode === "notes"
                ? "border-teal-600 text-teal-700"
                : "border-transparent text-slate-ink hover:text-navy"
            }`}
          >
            <FileText size={14} aria-hidden="true" />
            Consultation Notes
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {mode === "prescription" && (
            <div className="space-y-4">
              {rxError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[12.5px] text-red-800"
                >
                  <AlertCircle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{rxError}</span>
                </div>
              )}
              {rxSuccess && (
                <div
                  role="status"
                  className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-[12.5px] text-emerald-800"
                >
                  <CheckCircle2 size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{rxSuccess}</span>
                </div>
              )}

              <div className="flex items-center justify-between gap-2">
                <p className="text-[13px] font-bold text-navy">
                  Prescription History ({prescriptions.length})
                </p>
                <button
                  type="button"
                  onClick={() => setShowRxForm((prev) => !prev)}
                  className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-3 text-[12px] font-bold text-white hover:bg-primary/90"
                >
                  <Plus size={14} aria-hidden="true" />
                  {showRxForm ? "Hide Form" : "New Prescription"}
                </button>
              </div>

              {showRxForm && (
                <form
                  onSubmit={(e) => void handleCreatePrescription(e)}
                  className="space-y-4 rounded-xl border border-[#dce6f7] bg-[#f8faff] p-4"
                >
                  <div>
                    <label
                      htmlFor="rx-diagnosis"
                      className="mb-1 block text-[12px] font-bold text-navy"
                    >
                      Diagnosis *
                    </label>
                    <input
                      id="rx-diagnosis"
                      type="text"
                      required
                      maxLength={500}
                      value={diagnosis}
                      onChange={(e) => setDiagnosis(e.target.value)}
                      placeholder="Enter primary clinical diagnosis"
                      className="w-full rounded-lg border border-[#d6e0f0] bg-white px-3 py-2 text-[12.5px] text-navy outline-none focus:border-primary"
                    />
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-bold text-navy">
                        Medicines *
                      </span>
                      <button
                        type="button"
                        onClick={addMedicineRow}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#cfdcf2] bg-white px-2.5 py-1 text-[11.5px] font-bold text-primary hover:bg-[#eef4ff]"
                      >
                        <Plus size={12} aria-hidden="true" />
                        Add Medicine
                      </button>
                    </div>

                    {medicines.map((med, idx) => (
                      <div
                        key={idx}
                        className="space-y-2.5 rounded-lg border border-[#e3eaf6] bg-white p-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold uppercase tracking-wide text-[#58698b]">
                            Medicine #{idx + 1}
                          </span>
                          {medicines.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeMedicineRow(idx)}
                              aria-label={`Remove medicine ${idx + 1}`}
                              className="cursor-pointer rounded p-1 text-red-600 hover:bg-red-50"
                            >
                              <Trash2 size={13} aria-hidden="true" />
                            </button>
                          )}
                        </div>
                        <div className="grid gap-2.5 sm:grid-cols-2">
                          <input
                            type="text"
                            required
                            maxLength={150}
                            value={med.name}
                            onChange={(e) => updateMedicine(idx, "name", e.target.value)}
                            placeholder="Medicine name *"
                            className="rounded-lg border border-[#d6e0f0] px-2.5 py-1.5 text-[12px] text-navy outline-none focus:border-primary"
                          />
                          <input
                            type="text"
                            required
                            maxLength={100}
                            value={med.dosage}
                            onChange={(e) => updateMedicine(idx, "dosage", e.target.value)}
                            placeholder="Dosage (e.g. 500mg) *"
                            className="rounded-lg border border-[#d6e0f0] px-2.5 py-1.5 text-[12px] text-navy outline-none focus:border-primary"
                          />
                          <input
                            type="text"
                            required
                            maxLength={100}
                            value={med.frequency}
                            onChange={(e) => updateMedicine(idx, "frequency", e.target.value)}
                            placeholder="Frequency (e.g. Twice daily) *"
                            className="rounded-lg border border-[#d6e0f0] px-2.5 py-1.5 text-[12px] text-navy outline-none focus:border-primary"
                          />
                          <input
                            type="text"
                            required
                            maxLength={100}
                            value={med.duration}
                            onChange={(e) => updateMedicine(idx, "duration", e.target.value)}
                            placeholder="Duration (e.g. 5 days) *"
                            className="rounded-lg border border-[#d6e0f0] px-2.5 py-1.5 text-[12px] text-navy outline-none focus:border-primary"
                          />
                        </div>
                        <input
                          type="text"
                          maxLength={300}
                          value={med.instructions ?? ""}
                          onChange={(e) =>
                            updateMedicine(idx, "instructions", e.target.value)
                          }
                          placeholder="Instructions (optional, e.g. After meals)"
                          className="w-full rounded-lg border border-[#d6e0f0] px-2.5 py-1.5 text-[12px] text-navy outline-none focus:border-primary"
                        />
                      </div>
                    ))}
                  </div>

                  <div>
                    <label
                      htmlFor="rx-advice"
                      className="mb-1 block text-[12px] font-bold text-navy"
                    >
                      Additional Advice (optional)
                    </label>
                    <textarea
                      id="rx-advice"
                      rows={2}
                      maxLength={1500}
                      value={additionalAdvice}
                      onChange={(e) => setAdditionalAdvice(e.target.value)}
                      placeholder="Lifestyle, diet, or follow-up advice"
                      className="w-full rounded-lg border border-[#d6e0f0] bg-white px-3 py-2 text-[12.5px] text-navy outline-none focus:border-primary"
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowRxForm(false)}
                      className="cursor-pointer rounded-lg border border-[#d6e0f0] bg-white px-3.5 py-2 text-[12px] font-bold text-navy hover:bg-[#eef4ff]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={rxSubmitting}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-[12px] font-bold text-white hover:bg-primary/90 disabled:opacity-60"
                    >
                      {rxSubmitting && (
                        <Loader2 size={13} className="animate-spin" aria-hidden="true" />
                      )}
                      Save Prescription
                    </button>
                  </div>
                </form>
              )}

              {rxLoading ? (
                <div className="flex items-center justify-center gap-2 py-8 text-[12.5px] text-slate-ink">
                  <Loader2 size={15} className="animate-spin text-primary" aria-hidden="true" />
                  Loading prescriptions…
                </div>
              ) : prescriptions.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#cfdcf2] bg-[#f8faff] py-8 text-center text-[12.5px] text-slate-ink">
                  No digital prescriptions saved for this appointment yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {prescriptions.map((item) => (
                    <article
                      key={item.prescription.id}
                      className="rounded-xl border border-[#e3eaf6] bg-white p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#eef3fb] pb-2.5">
                        <div>
                          <p className="text-[13.5px] font-extrabold text-navy">
                            Diagnosis: {item.prescription.diagnosis}
                          </p>
                          <p className="mt-0.5 text-[11.5px] text-[#58698b]">
                            {item.doctor.name}
                            {item.doctor.designation
                              ? ` · ${item.doctor.designation}`
                              : ""}
                          </p>
                        </div>
                        <span className="rounded-full border border-[#d6e2f5] bg-[#f8faff] px-2.5 py-0.5 text-[11px] font-semibold text-[#58698b]">
                          {new Date(item.prescription.prescribedAt).toLocaleString()}
                        </span>
                      </div>
                      <div className="mt-3 overflow-x-auto">
                        <table className="w-full min-w-[460px] text-left text-[12px]">
                          <thead className="border-b border-[#eef3fb] text-[10.5px] font-bold uppercase text-[#58698b]">
                            <tr>
                              <th className="py-1.5 pr-2">Medicine</th>
                              <th className="py-1.5 pr-2">Dosage</th>
                              <th className="py-1.5 pr-2">Frequency</th>
                              <th className="py-1.5 pr-2">Duration</th>
                              <th className="py-1.5">Instructions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#f2f6fc]">
                            {item.prescription.medicines.map((med, i) => (
                              <tr key={`${item.prescription.id}-med-${i}`}>
                                <td className="py-1.5 pr-2 font-bold text-navy">
                                  {med.name}
                                </td>
                                <td className="py-1.5 pr-2 text-slate-ink">
                                  {med.dosage}
                                </td>
                                <td className="py-1.5 pr-2 text-slate-ink">
                                  {med.frequency}
                                </td>
                                <td className="py-1.5 pr-2 text-slate-ink">
                                  {med.duration}
                                </td>
                                <td className="py-1.5 text-[#58698b]">
                                  {med.instructions || "—"}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      {item.prescription.additionalAdvice && (
                        <p className="mt-2.5 rounded-lg bg-[#f8faff] px-3 py-2 text-[12px] text-[#58698b]">
                          <strong className="text-navy">Advice:</strong>{" "}
                          {item.prescription.additionalAdvice}
                        </p>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {mode === "notes" && (
            <div className="space-y-4">
              {noteError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[12.5px] text-red-800"
                >
                  <AlertCircle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{noteError}</span>
                </div>
              )}
              {noteSuccess && (
                <div
                  role="status"
                  className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-[12.5px] text-emerald-800"
                >
                  <CheckCircle2 size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{noteSuccess}</span>
                </div>
              )}

              {noteLoading ? (
                <div className="flex items-center justify-center gap-2 py-8 text-[12.5px] text-slate-ink">
                  <Loader2 size={15} className="animate-spin text-teal-600" aria-hidden="true" />
                  Loading consultation notes…
                </div>
              ) : savedNote ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
                    <div>
                      <p className="text-[13px] font-bold text-emerald-900">
                        Consultation notes saved
                      </p>
                      <p className="text-[11.5px] text-emerald-800">
                        Recorded{" "}
                        {new Date(savedNote.note.consultationDate).toLocaleString()} by{" "}
                        {savedNote.doctor.name}
                        {savedNote.doctor.designation
                          ? ` (${savedNote.doctor.designation})`
                          : ""}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={downloadingPdf}
                      onClick={() => void handleDownloadNotesPdf()}
                      className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 text-[12px] font-bold text-white hover:bg-teal-700 disabled:opacity-60"
                    >
                      {downloadingPdf ? (
                        <>
                          <Loader2 size={13} className="animate-spin" aria-hidden="true" />
                          Generating PDF…
                        </>
                      ) : (
                        <>
                          <Download size={13} aria-hidden="true" />
                          Download Notes PDF
                        </>
                      )}
                    </button>
                  </div>

                  <dl className="grid gap-3">
                    {[
                      { label: "Chief Complaint", value: savedNote.note.chiefComplaint },
                      { label: "Symptoms", value: savedNote.note.symptoms },
                      {
                        label: "Clinical Observations",
                        value: savedNote.note.clinicalObservations,
                      },
                      { label: "Diagnosis", value: savedNote.note.diagnosis },
                      { label: "Treatment Plan", value: savedNote.note.treatmentPlan },
                      {
                        label: "Follow-Up Instructions",
                        value: savedNote.note.followUpInstructions,
                      },
                      ...(savedNote.note.additionalNotes
                        ? [
                            {
                              label: "Additional Notes",
                              value: savedNote.note.additionalNotes,
                            },
                          ]
                        : []),
                    ].map((field) => (
                      <div
                        key={field.label}
                        className="rounded-xl border border-[#e3eaf6] bg-[#f8faff] p-3.5"
                      >
                        <dt className="text-[11px] font-bold uppercase tracking-wide text-[#58698b]">
                          {field.label}
                        </dt>
                        <dd className="mt-1 whitespace-pre-wrap text-[12.5px] leading-relaxed text-navy">
                          {field.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ) : (
                <form
                  onSubmit={(e) => void handleCreateNote(e)}
                  className="space-y-3.5 rounded-xl border border-[#dce6f7] bg-[#f8faff] p-4"
                >
                  <p className="text-[12px] text-[#58698b]">
                    Once saved, consultation notes are locked against accidental
                    overwriting and can be downloaded as a printable PDF.
                  </p>

                  <div>
                    <label
                      htmlFor="note-complaint"
                      className="mb-1 block text-[12px] font-bold text-navy"
                    >
                      Chief Complaint *
                    </label>
                    <input
                      id="note-complaint"
                      type="text"
                      required
                      maxLength={500}
                      value={chiefComplaint}
                      onChange={(e) => setChiefComplaint(e.target.value)}
                      className="w-full rounded-lg border border-[#d6e0f0] bg-white px-3 py-2 text-[12.5px] text-navy outline-none focus:border-teal-600"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="note-symptoms"
                      className="mb-1 block text-[12px] font-bold text-navy"
                    >
                      Symptoms *
                    </label>
                    <textarea
                      id="note-symptoms"
                      rows={2}
                      required
                      maxLength={1500}
                      value={symptoms}
                      onChange={(e) => setSymptoms(e.target.value)}
                      className="w-full rounded-lg border border-[#d6e0f0] bg-white px-3 py-2 text-[12.5px] text-navy outline-none focus:border-teal-600"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="note-observations"
                      className="mb-1 block text-[12px] font-bold text-navy"
                    >
                      Clinical Observations *
                    </label>
                    <textarea
                      id="note-observations"
                      rows={3}
                      required
                      maxLength={2500}
                      value={clinicalObservations}
                      onChange={(e) => setClinicalObservations(e.target.value)}
                      className="w-full rounded-lg border border-[#d6e0f0] bg-white px-3 py-2 text-[12.5px] text-navy outline-none focus:border-teal-600"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="note-diagnosis"
                      className="mb-1 block text-[12px] font-bold text-navy"
                    >
                      Diagnosis *
                    </label>
                    <input
                      id="note-diagnosis"
                      type="text"
                      required
                      maxLength={1000}
                      value={noteDiagnosis}
                      onChange={(e) => setNoteDiagnosis(e.target.value)}
                      className="w-full rounded-lg border border-[#d6e0f0] bg-white px-3 py-2 text-[12.5px] text-navy outline-none focus:border-teal-600"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="note-plan"
                      className="mb-1 block text-[12px] font-bold text-navy"
                    >
                      Treatment Plan *
                    </label>
                    <textarea
                      id="note-plan"
                      rows={3}
                      required
                      maxLength={2500}
                      value={treatmentPlan}
                      onChange={(e) => setTreatmentPlan(e.target.value)}
                      className="w-full rounded-lg border border-[#d6e0f0] bg-white px-3 py-2 text-[12.5px] text-navy outline-none focus:border-teal-600"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="note-followup"
                      className="mb-1 block text-[12px] font-bold text-navy"
                    >
                      Follow-Up Instructions *
                    </label>
                    <textarea
                      id="note-followup"
                      rows={2}
                      required
                      maxLength={1500}
                      value={followUpInstructions}
                      onChange={(e) => setFollowUpInstructions(e.target.value)}
                      className="w-full rounded-lg border border-[#d6e0f0] bg-white px-3 py-2 text-[12.5px] text-navy outline-none focus:border-teal-600"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="note-additional"
                      className="mb-1 block text-[12px] font-bold text-navy"
                    >
                      Additional Notes (optional)
                    </label>
                    <textarea
                      id="note-additional"
                      rows={2}
                      maxLength={2000}
                      value={additionalNotes}
                      onChange={(e) => setAdditionalNotes(e.target.value)}
                      className="w-full rounded-lg border border-[#d6e0f0] bg-white px-3 py-2 text-[12.5px] text-navy outline-none focus:border-teal-600"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={noteSubmitting}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-[12px] font-bold text-white hover:bg-teal-700 disabled:opacity-60"
                    >
                      {noteSubmitting && (
                        <Loader2 size={13} className="animate-spin" aria-hidden="true" />
                      )}
                      Save Consultation Notes
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
