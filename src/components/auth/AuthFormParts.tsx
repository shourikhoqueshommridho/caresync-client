import {
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { useState, type ReactNode } from "react";

export type AuthFeedback = {
  kind: "error" | "notice" | "success";
  message: string;
};

type AuthFieldProps = {
  id: string;
  name: string;
  label: string;
  type: "text" | "email" | "password";
  placeholder: string;
  value: string;
  autoComplete: string;
  icon: LucideIcon;
  error?: string;
  onChange: (value: string) => void;
  trailingControl?: ReactNode;
};

export function AuthField({
  id,
  name,
  label,
  type,
  placeholder,
  value,
  autoComplete,
  icon: Icon,
  error,
  onChange,
  trailingControl,
}: AuthFieldProps) {
  const errorId = `${id}-error`;

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-[14px] font-bold tracking-tight text-navy sm:text-[15px]">
        {label} <span aria-hidden="true" className="text-[#d33b59]">*</span>
      </label>
      <div
        className={`flex min-h-[52px] items-center gap-3 rounded-[16px] border bg-white/60 px-3.5 transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15 sm:min-h-[56px] sm:px-4 ${
          error ? "border-[#d33b59]" : "border-[#cbd9ff] hover:border-[#91b1ff]"
        }`}
      >
        <Icon size={21} strokeWidth={2.1} className="shrink-0 text-primary" aria-hidden="true" />
        <input
          id={id}
          name={name}
          type={type}
          value={value}
          onChange={(event) => onChange(event.currentTarget.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className="min-w-0 flex-1 bg-transparent py-3 text-[14px] font-medium text-navy outline-none placeholder:text-[#7180ad] sm:text-[15px]"
        />
        {trailingControl}
      </div>
      {error && (
        <p id={errorId} className="text-xs font-semibold text-[#ae2743]" aria-live="polite">
          {error}
        </p>
      )}
    </div>
  );
}

type AuthPasswordFieldProps = Omit<AuthFieldProps, "type" | "icon" | "trailingControl">;

export function AuthPasswordField(props: AuthPasswordFieldProps) {
  const [visible, setVisible] = useState(false);

  return (
    <AuthField
      {...props}
      type={visible ? "text" : "password"}
      icon={LockKeyhole}
      trailingControl={
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? `Hide ${props.label.toLowerCase()}` : `Show ${props.label.toLowerCase()}`}
          aria-pressed={visible}
          className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#52669f] transition-colors hover:bg-[#eaf1ff] hover:text-primary focus-visible:outline"
        >
          {visible ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
        </button>
      }
    />
  );
}

export function EmailField(props: Omit<AuthFieldProps, "type" | "icon" | "trailingControl">) {
  return <AuthField {...props} type="email" icon={Mail} />;
}

export function NameField(props: Omit<AuthFieldProps, "type" | "icon" | "trailingControl">) {
  return <AuthField {...props} type="text" icon={UserRound} />;
}

export function AuthFeedbackBanner({ feedback }: { feedback: AuthFeedback | null }) {
  if (!feedback) return null;

  const isError = feedback.kind === "error";
  const isSuccess = feedback.kind === "success";

  const toneClasses = isError
    ? "border-[#f1b8c2] bg-[#fff1f3] text-[#98263d]"
    : isSuccess
      ? "border-[#a7e6cf] bg-[#ecfdf5] text-[#0d6b49]"
      : "border-[#bdd8ff] bg-[#eef6ff] text-[#173d91]";

  return (
    <div
      role={isError ? "alert" : "status"}
      className={`rounded-xl border px-3.5 py-3 text-[12px] font-semibold leading-relaxed sm:text-[13px] ${toneClasses}`}
    >
      {feedback.message}
    </div>
  );
}

type SocialAuthOptionsProps = {
  onUnavailable: (provider: "Google" | "GitHub") => void;
  onGoogleClick?: () => void;
  googleDisabled?: boolean;
  googleLabel?: string;
};

export function SocialAuthOptions({
  onUnavailable,
  onGoogleClick,
  googleDisabled = false,
  googleLabel = "Continue with Google",
}: SocialAuthOptionsProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 text-[12px] font-semibold text-slate-ink sm:text-[13px]">
        <span className="h-px flex-1 bg-[#cbd8f5]" />
        <span>or continue with</span>
        <span className="h-px flex-1 bg-[#cbd8f5]" />
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          disabled={googleDisabled}
          onClick={() => {
            if (onGoogleClick) {
              onGoogleClick();
            } else {
              onUnavailable("Google");
            }
          }}
          className="flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-[15px] border border-[#cbd9ff] bg-white/65 px-2 text-[11px] font-bold text-navy shadow-[0_7px_18px_-15px_rgba(9,30,92,0.35)] transition-colors hover:bg-white focus-visible:outline disabled:cursor-wait disabled:opacity-70 sm:gap-2.5 sm:text-[13px]"
        >
          <GoogleGlyph />
          {googleLabel}
        </button>
        <button
          type="button"
          onClick={() => onUnavailable("GitHub")}
          className="flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-[15px] border border-[#cbd9ff] bg-white/65 px-2 text-[11px] font-bold text-navy shadow-[0_7px_18px_-15px_rgba(9,30,92,0.35)] transition-colors hover:bg-white focus-visible:outline sm:gap-2.5 sm:text-[13px]"
        >
          <GitHubGlyph />
          Continue with GitHub
        </button>
      </div>
    </div>
  );
}

function GoogleGlyph() {
  return (
    <svg viewBox="0 0 48 48" className="size-[21px] shrink-0" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.8 6.1-15Z" />
      <path fill="#4CAF50" d="M24 44c5.5 0 10.2-1.8 13.5-4.9l-6.6-5.1c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20 20 0 0 0 24 44Z" />
      <path fill="#1976D2" d="M12.6 27.6a12 12 0 0 1 0-7.2v-5.3H5.8a20 20 0 0 0 0 17.8l6.8-5.3Z" />
      <path fill="#E53935" d="M24 12c3 0 5.7 1 7.8 3.1l5.8-5.8A19.4 19.4 0 0 0 24 4 20 20 0 0 0 5.8 15.1l6.8 5.3C14.2 15.6 18.7 12 24 12Z" />
    </svg>
  );
}

function GitHubGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="size-[21px] shrink-0" fill="currentColor" aria-hidden="true">
      <path d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.56.1.76-.24.76-.54v-2.1c-3.1.67-3.76-1.31-3.76-1.31-.51-1.3-1.24-1.65-1.24-1.65-1.02-.7.08-.69.08-.69 1.13.08 1.72 1.16 1.72 1.16 1 1.71 2.62 1.22 3.26.93.1-.72.39-1.22.71-1.5-2.48-.28-5.09-1.24-5.09-5.51 0-1.22.44-2.22 1.16-3-.12-.28-.5-1.42.11-2.96 0 0 .95-.3 3.05 1.14a10.6 10.6 0 0 1 5.55 0c2.1-1.43 3.05-1.14 3.05-1.14.61 1.54.23 2.68.11 2.96.72.78 1.16 1.78 1.16 3 0 4.28-2.61 5.22-5.1 5.5.4.35.76 1.02.76 2.06v3.11c0 .3.2.65.77.54A11.1 11.1 0 0 0 12 .9Z" />
    </svg>
  );
}
