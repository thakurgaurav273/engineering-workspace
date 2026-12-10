import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { api } from "@/shared/lib/api";
import { storeAuth, type AuthUser } from "@/platform/auth/auth";
import { registerCurrentDevice } from "@/shared/lib/notifications";
import { brand } from "@/shared/lib/brand";
import { BrandMark } from "@/shared/components/brand-mark";
import { InstallAppLink } from "@/platform/pwa/install-app";

// Public demo account offered under the sign-in form (e.g. on a portfolio deploy), created by
// apps/api's demo seed. Both are inlined into the client bundle, so only ever set them to a
// throwaway demo login. Unset = no demo option.
const DEMO_EMAIL = process.env.NEXT_PUBLIC_DEMO_EMAIL;
const DEMO_PASSWORD = process.env.NEXT_PUBLIC_DEMO_PASSWORD;

type Mode = "login" | "register";
type AuthResponse = { accessToken: string; refreshToken: string; user: AuthUser };

const slugify = (name: string) =>
  name
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

/**
 * Sign in / create an organization. Built phone-first: the page scrolls normally instead of
 * centring a fixed-height box (which pushed the top off-screen on short screens), inputs use
 * 16px text on phones so iOS doesn't zoom on focus, and fields carry autocomplete hints so
 * password managers and the installed app fill them in.
 */
export function LoginPage() {
  // `/login?mode=register` opens straight on "Create organization" (linked from the landing
  // page). Safe to read window here: <Providers> only renders after client mount.
  const [mode, setModeState] = useState<Mode>(() =>
    new URLSearchParams(window.location.search).get("mode") === "register" ? "register" : "login",
  );
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState("");
  const [orgName, setOrgName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const navigate = useRouter();

  const setMode = (next: Mode) => {
    setModeState(next);
    setError("");
    const url = new URL(window.location.href);
    if (next === "register") url.searchParams.set("mode", "register");
    else url.searchParams.delete("mode");
    window.history.replaceState(null, "", url);
  };

  const finish = (data: AuthResponse) => {
    storeAuth(data.accessToken, data.refreshToken, data.user);
    void registerCurrentDevice();
    navigate.push("/");
  };

  const signIn = async (
    email: string,
    password: string,
    setPending: (pending: boolean) => void,
  ) => {
    setPending(true);
    setError("");
    try {
      finish(await api.post<AuthResponse>("/auth/login", { email, password }));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Sign-in failed");
    } finally {
      setPending(false);
    }
  };

  const handleLogin = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    void signIn(String(fd.get("email")).trim(), String(fd.get("password")), setLoading);
  };

  const handleRegister = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    const fd = new FormData(e.currentTarget);
    try {
      finish(
        await api.post<AuthResponse>("/auth/register", {
          email: String(fd.get("email")).trim(),
          password: fd.get("password"),
          firstName: String(fd.get("firstName")).trim(),
          lastName: String(fd.get("lastName")).trim(),
          organizationName: orgName.trim(),
          organizationSlug: slug || slugify(orgName),
        }),
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Couldn't create the organization");
    } finally {
      setLoading(false);
    }
  };

  const busy = loading || demoLoading;
  const hasDemo = !!(DEMO_EMAIL && DEMO_PASSWORD);

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="mx-auto flex w-full max-w-[420px] items-center px-5 pt-6 sm:pt-10">
        <Link href="/" className="flex items-center gap-2.5" aria-label={`${brand.name} home`}>
          <BrandMark name={brand.name} src={brand.logoUrl} className="h-7 w-7" />
          <span className="text-[15px] font-semibold tracking-tight">{brand.name}</span>
        </Link>
      </header>

      {/* my-auto centres the form when there's room and lets the page scroll when there isn't. */}
      <main className="mx-auto my-auto w-full max-w-[420px] px-5 py-8 sm:py-12">
        <div className="sm:rounded-xl sm:border sm:border-border sm:bg-card sm:p-8">
          <h1 className="text-[22px] font-semibold tracking-tight">
            {mode === "login" ? "Sign in" : "Create your organization"}
          </h1>
          <p className="mt-1.5 text-[14px] leading-relaxed text-muted-foreground sm:text-[13.5px]">
            {mode === "login"
              ? `Welcome back. Sign in to your ${brand.name} workspace.`
              : "Start on the Free plan for up to 5 people. No card needed."}
          </p>

          {error ? (
            <div
              role="alert"
              className="mt-5 rounded-md border border-rose-500/25 bg-rose-500/10 px-3 py-2.5 text-[13px] text-rose-600 dark:text-rose-400"
            >
              {error}
            </div>
          ) : null}

          {mode === "login" ? (
            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <Field
                label="Email"
                name="email"
                type="email"
                autoComplete="username"
                placeholder="you@company.com"
              />
              <PasswordField autoComplete="current-password" />
              <SubmitBtn loading={loading} disabled={busy}>
                Sign in
              </SubmitBtn>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="mt-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <Field
                  label="First name"
                  name="firstName"
                  autoComplete="given-name"
                  placeholder="Ava"
                />
                <Field
                  label="Last name"
                  name="lastName"
                  autoComplete="family-name"
                  placeholder="Chen"
                />
              </div>
              <Field
                label="Work email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="ava@company.com"
              />
              <PasswordField
                autoComplete="new-password"
                minLength={8}
                hint="At least 8 characters."
              />
              <Field
                label="Organization name"
                name="orgName"
                autoComplete="organization"
                placeholder="Acme Engineering"
                value={orgName}
                onChange={(v) => {
                  setOrgName(v);
                  if (!slugEdited) setSlug(slugify(v));
                }}
              />
              <Field
                label="Organization URL"
                name="orgSlug"
                required={false}
                placeholder="acme-engineering"
                autoCapitalize="none"
                value={slug}
                onChange={(v) => {
                  setSlugEdited(true);
                  setSlug(slugify(v));
                }}
                hint="Filled in from the name. Lowercase letters, numbers and dashes."
              />
              <SubmitBtn loading={loading} disabled={busy}>
                Create organization
              </SubmitBtn>
              <p className="text-[12px] leading-relaxed text-muted-foreground">
                By creating an organization you agree to the{" "}
                <Link href="/terms" className="underline underline-offset-2 hover:text-foreground">
                  terms
                </Link>{" "}
                and{" "}
                <Link
                  href="/privacy"
                  className="underline underline-offset-2 hover:text-foreground"
                >
                  privacy policy
                </Link>
                .
              </p>
            </form>
          )}

          <p className="mt-6 text-[14px] text-muted-foreground sm:text-[13px]">
            {mode === "login" ? "New to " + brand.name + "? " : "Already have an account? "}
            <button
              type="button"
              onClick={() => setMode(mode === "login" ? "register" : "login")}
              className="font-medium text-foreground underline underline-offset-2 hover:no-underline"
            >
              {mode === "login" ? "Create an organization" : "Sign in"}
            </button>
          </p>

          {hasDemo ? (
            <div className="mt-8 border-t border-border pt-6">
              <div className="text-[14px] font-medium sm:text-[13.5px]">Just looking around?</div>
              <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                Open a sample company with months of data, as its admin.
              </p>
              <button
                type="button"
                onClick={() => void signIn(DEMO_EMAIL!, DEMO_PASSWORD!, setDemoLoading)}
                disabled={busy}
                className="mt-3 h-11 w-full rounded-md border border-border bg-background text-[14px] font-medium transition-colors hover:bg-accent disabled:opacity-60 sm:h-10 sm:text-[13.5px]"
              >
                {demoLoading ? "Opening the demo…" : "Explore the demo"}
              </button>
            </div>
          ) : null}
        </div>
      </main>

      <footer className="mx-auto flex w-full max-w-[420px] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 pb-6 text-[12.5px] text-muted-foreground">
        <InstallAppLink />
        <nav className="flex gap-4">
          <Link href="/privacy" className="hover:text-foreground">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-foreground">
            Terms
          </Link>
        </nav>
      </footer>
    </div>
  );
}

const inputClass =
  "h-11 w-full rounded-md border border-border bg-background px-3 text-[16px] outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-ring focus:ring-2 focus:ring-ring/20 sm:h-10 sm:text-[14px]";
const labelClass = "mb-1.5 block text-[13px] font-medium";
const hintClass = "mt-1.5 text-[12px] text-muted-foreground";

function Field({
  label,
  name,
  type = "text",
  placeholder,
  required = true,
  autoComplete,
  autoCapitalize,
  value,
  onChange,
  hint,
}: {
  label: string;
  name: string;
  type?: string;
  placeholder?: string;
  required?: boolean;
  autoComplete?: string;
  autoCapitalize?: string;
  value?: string;
  onChange?: (value: string) => void;
  hint?: string;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
        {!required ? <span className="font-normal text-muted-foreground"> (optional)</span> : null}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        placeholder={placeholder}
        required={required}
        autoComplete={autoComplete}
        autoCapitalize={type === "email" ? "none" : autoCapitalize}
        spellCheck={type === "email" ? false : undefined}
        {...(onChange ? { value, onChange: (e) => onChange(e.target.value) } : {})}
        className={inputClass}
      />
      {hint ? <p className={hintClass}>{hint}</p> : null}
    </div>
  );
}

function PasswordField({
  autoComplete,
  minLength,
  hint,
}: {
  autoComplete: "current-password" | "new-password";
  minLength?: number;
  hint?: string;
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        Password
      </label>
      <div className="relative">
        <input
          id={id}
          name="password"
          type={visible ? "text" : "password"}
          required
          minLength={minLength}
          autoComplete={autoComplete}
          className={`${inputClass} pr-11`}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted-foreground hover:text-foreground"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {hint ? <p className={hintClass}>{hint}</p> : null}
    </div>
  );
}

function SubmitBtn({
  children,
  loading,
  disabled,
}: {
  children: React.ReactNode;
  loading: boolean;
  disabled: boolean;
}) {
  return (
    <button
      type="submit"
      disabled={disabled}
      className="h-11 w-full rounded-md bg-primary text-[14px] font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 disabled:opacity-60 sm:h-10 sm:text-[13.5px]"
    >
      {loading ? "Please wait…" : children}
    </button>
  );
}
