"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Upload,
  X,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import UserAvatar from "@/components/UserAvatar";
import {
  isSafeHttpUrl,
  updateMyProfileAvatarRequest,
  uploadImageToImgBB,
  validateProfileImageFile,
} from "@/lib/profile";

interface OperatorProfileAvatarSectionProps {
  isApproved: boolean;
  fallbackClassName?: string;
  uploadButtonClassName?: string;
  onSaved?: () => void;
}

type UploadStage = "idle" | "uploading-imgbb" | "saving-profile";

export default function OperatorProfileAvatarSection({
  isApproved,
  fallbackClassName = "bg-teal-600 text-white text-[28px] font-extrabold",
  uploadButtonClassName = "bg-teal-600 hover:bg-teal-700",
  onSaved,
}: OperatorProfileAvatarSectionProps) {
  const { user, fetchWithAuth, refreshCurrentUser } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  // If ImgBB succeeds but PATCH /api/profile/me fails, retain the hosted URL
  // so retrying Save does not re-upload the image unnecessarily.
  const [pendingHostedUrl, setPendingHostedUrl] = useState<string | null>(null);
  const [uploadStage, setUploadStage] = useState<UploadStage>("idle");
  const [toast, setToast] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Clean up object URLs on change or unmount to avoid memory leaks.
  useEffect(() => {
    if (!previewUrl) return;
    return () => {
      URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  // Auto-dismiss success toasts after 5 seconds.
  useEffect(() => {
    if (!toast || toast.type !== "success") return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  function clearSelection() {
    setSelectedFile(null);
    setPreviewUrl(null);
    setPendingHostedUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    setToast(null);
    const file = event.target.files?.[0];
    if (!file) return;

    const validationError = validateProfileImageFile(file);
    if (validationError) {
      setToast({ type: "error", message: validationError });
      event.target.value = "";
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setSelectedFile(file);
    setPreviewUrl(objectUrl);
    setPendingHostedUrl(null);
  }

  async function handleUploadAndSave() {
    if (uploadStage !== "idle" || (!selectedFile && !pendingHostedUrl)) {
      return;
    }

    setToast(null);

    try {
      let hostedUrl = pendingHostedUrl;

      if (!hostedUrl && selectedFile) {
        setUploadStage("uploading-imgbb");
        const uploadResult = await uploadImageToImgBB(selectedFile);
        if (!uploadResult.ok) {
          setToast({ type: "error", message: uploadResult.message });
          return;
        }
        hostedUrl = uploadResult.url;
        setPendingHostedUrl(hostedUrl);
      }

      if (!hostedUrl) {
        setToast({
          type: "error",
          message: "No hosted image URL available to save.",
        });
        return;
      }

      setUploadStage("saving-profile");
      const saveResult = await updateMyProfileAvatarRequest(
        fetchWithAuth,
        hostedUrl,
      );

      if (!saveResult.ok) {
        setToast({
          type: "error",
          message: `${saveResult.message} Your uploaded image is ready — click Retry Save to try saving again without re-uploading.`,
        });
        return;
      }

      // Sync AuthProvider state directly from MongoDB via /api/auth/me so Navbar,
      // DashboardShell, and dashboard profile views stay consistent.
      await refreshCurrentUser();
      onSaved?.();

      clearSelection();
      setToast({
        type: "success",
        message: "Profile picture uploaded and saved successfully.",
      });
    } finally {
      setUploadStage("idle");
    }
  }

  const isBusy = uploadStage !== "idle";
  const currentSavedUrl = isSafeHttpUrl(user?.profileImage)
    ? user?.profileImage
    : undefined;
  const displayAvatarSrc = previewUrl ?? currentSavedUrl;

  return (
    <div className="rounded-2xl border border-[#e3eaf6] bg-[#f8faff] p-5">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <div className="relative shrink-0 self-start">
          {previewUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={previewUrl}
              alt="Selected profile picture preview"
              className="size-24 rounded-full border-2 border-primary object-cover object-top shadow-sm"
            />
          ) : (
            <UserAvatar
              src={currentSavedUrl}
              name={user?.name}
              className="size-24 border-2 border-white shadow-sm"
              fallbackClassName={fallbackClassName}
            />
          )}
          {previewUrl && (
            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-white shadow-sm">
              Preview
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-2.5">
          <div>
            <h3 className="text-[14px] font-extrabold text-navy">
              Profile Picture
            </h3>
            <p className="mt-0.5 text-[12px] text-slate-ink">
              {isApproved
                ? "Upload a JPG, JPEG, PNG, or WebP image (max 5 MB). Saved pictures appear across your dashboard and navigation bar."
                : "Profile picture uploads are enabled for approved operator accounts."}
            </p>
          </div>

          {isApproved && (
            <div className="flex flex-wrap items-center gap-2.5">
              <input
                ref={fileInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                disabled={isBusy}
                className="sr-only"
                aria-label="Choose profile picture"
              />

              <button
                type="button"
                disabled={isBusy}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#d6e0f0] bg-white px-3.5 text-[12px] font-bold text-navy transition-colors hover:bg-[#f4f7fc] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Camera size={14} className="text-primary" aria-hidden="true" />
                {selectedFile ? "Change Picture" : "Select Picture"}
              </button>

              {(selectedFile || pendingHostedUrl) && (
                <>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleUploadAndSave()}
                    className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl px-4 text-[12px] font-bold text-white shadow-sm transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${uploadButtonClassName}`}
                  >
                    {isBusy ? (
                      <>
                        <Loader2
                          size={14}
                          className="animate-spin"
                          aria-hidden="true"
                        />
                        {uploadStage === "uploading-imgbb"
                          ? "Uploading image…"
                          : "Saving profile…"}
                      </>
                    ) : pendingHostedUrl ? (
                      <>
                        <RefreshCw size={14} aria-hidden="true" />
                        Retry Save
                      </>
                    ) : (
                      <>
                        <Upload size={14} aria-hidden="true" />
                        Upload &amp; Save
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={clearSelection}
                    className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-xl border border-[#e2e8f0] bg-white px-3 text-[12px] font-semibold text-[#58698b] transition-colors hover:bg-[#f8fafc] hover:text-navy disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <X size={14} aria-hidden="true" />
                    Cancel
                  </button>
                </>
              )}
            </div>
          )}

          {selectedFile && !toast && (
            <p className="text-[11px] font-medium text-[#58698b]">
              Selected: <span className="font-semibold text-navy">{selectedFile.name}</span>{" "}
              ({(selectedFile.size / (1024 * 1024)).toFixed(2)} MB)
              {pendingHostedUrl ? " · Uploaded, awaiting backend save" : ""}
            </p>
          )}
        </div>
      </div>

      {/* Inline toast notification */}
      {toast && (
        <div
          role={toast.type === "error" ? "alert" : "status"}
          className={`mt-4 flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-[12.5px] font-medium ${
            toast.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-[#fecaca] bg-[#fef2f2] text-red-700"
          }`}
        >
          <div className="flex items-start gap-2">
            {toast.type === "success" ? (
              <CheckCircle2
                size={16}
                className="mt-0.5 shrink-0 text-emerald-600"
                aria-hidden="true"
              />
            ) : (
              <AlertCircle
                size={16}
                className="mt-0.5 shrink-0 text-red-600"
                aria-hidden="true"
              />
            )}
            <span>{toast.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="shrink-0 rounded p-0.5 opacity-70 hover:opacity-100"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      )}

      {!displayAvatarSrc && !isApproved && (
        <p className="mt-2 text-[11px] text-[#64748b]">No profile picture set.</p>
      )}
    </div>
  );
}
