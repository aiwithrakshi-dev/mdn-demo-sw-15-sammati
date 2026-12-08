import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Check,
  ChevronDown,
  FileText,
  Loader2,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  Send,
  ShieldCheck,
} from "lucide-react";
import {
  Brand,
  Guidance,
  Panel,
  Seal,
  SourceRef,
  StatusPill,
} from "@/components/ui/product";
import { Button as ProductButton } from "@/components/ui/product";
import { api } from "@/lib/api";
import { APP_NAME, LAW_VERSION } from "@shared/product";
import "./PublicPages.css";
import {useBanner} from "@/lib/useBanner";

type RouteParams = {
  orgSlug?: string;
  propertySlug?: string;
  slug?: string;
  "*"?: string;
};

type JsonRecord = Record<string, unknown>;
type LegalKind = "privacy" | "terms";
type PublicPageState = "loading" | "ready" | "error";

type DemoEditorial = {
  key: string;
  title: string;
  descriptor: string;
  location: string;
  accent: string;
  intro: string;
  formTitle: string;
  formDescription: string;
};

const REQUEST_TYPES = [
  ["access", "Access my data"],
  ["correction", "Correct my data"],
  ["completion", "Complete missing data"],
  ["updating", "Update my data"],
  ["erasure", "Erase my data"],
  ["nominate", "Nominate someone"],
  ["grievance", "Raise a grievance"],
] as const;

const PURPOSE_LABELS: Record<string, string> = {
  necessary: "Necessary service operations",
  analytics: "Analytics and service improvement",
  marketing: "Marketing and relevant updates",
  support: "Customer support",
};

function record(value: unknown): JsonRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as JsonRecord)
    : {};
}

function stringValue(value: unknown, fallback = ""): string {
  return typeof value === "string" || typeof value === "number" ? String(value) : fallback;
}

function firstValue(...values: unknown[]): string {
  for (const value of values) {
    const result = stringValue(value).trim();
    if (result) return result;
  }
  return "";
}

function listValue(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function usePublicParams() {
  const params = useParams<RouteParams>();
  const parts = typeof window === "undefined" ? [] : window.location.pathname.split("/").filter(Boolean);
  return {
    orgSlug: params.orgSlug || parts[parts.indexOf("rights") + 1] || parts[parts.indexOf("preferences") + 1] || "",
    propertySlug: params.propertySlug || parts[parts.indexOf("n") + 2] || "",
    demoSlug: params.slug || params["*"]?.split("/").filter(Boolean)[0] || parts[parts.indexOf("demo-sites") + 1] || "",
  };
}

function errorMessage(error: unknown): string {
  return error instanceof Error && error.message ? error.message : "We could not complete that request. Please try again.";
}

function PublicHeader({
  orgSlug,
  propertySlug,
}: {
  orgSlug?: string;
  propertySlug?: string;
}) {
  const noticeHref = orgSlug ? `/n/${encodeURIComponent(orgSlug)}/${encodeURIComponent(propertySlug || "default")}` : "/law-pack";
  const rightsHref = orgSlug ? `/rights/${encodeURIComponent(orgSlug)}` : "/rights";
  const preferenceHref = orgSlug ? `/preferences/${encodeURIComponent(orgSlug)}` : "/preferences";

  return (
    <header className="public-header">
      <Brand />
      <nav className="public-nav" aria-label="Public pages">
        <a href={noticeHref}>Notice</a>
        {orgSlug ? <a href={rightsHref}>Your rights</a> : null}
        {orgSlug ? <a href={preferenceHref}>Privacy choices</a> : null}
        <a href="/law-pack">Law pack</a>
      </nav>
    </header>
  );
}

function PublicFrame({
  children,
  eyebrow,
  title,
  description,
  orgSlug,
  propertySlug,
  className = "",
}: {
  children: ReactNode;
  eyebrow?: string;
  title: string;
  description?: string;
  orgSlug?: string;
  propertySlug?: string;
  className?: string;
}) {
  return (
    <div className={`public-shell ${className}`}>
      <PublicHeader orgSlug={orgSlug} propertySlug={propertySlug} />
      <main className="public-main">
        <div className="public-heading">
          {eyebrow ? <p className="public-eyebrow">{eyebrow}</p> : null}
          <h1>{title}</h1>
          {description ? <p className="public-lede">{description}</p> : null}
        </div>
        {children}
      </main>
      <PublicFooter />
    </div>
  );
}

function PublicFooter() {
  return (
    <footer className="public-footer">
      <span>{APP_NAME} · {LAW_VERSION}</span>
      <span className="public-footer-links">
        <a href="/privacy">Privacy</a>
        <a href="/terms">Terms</a>
        <a href="/law-pack">Law pack</a>
      </span>
    </footer>
  );
}

function LoadingState({ label = "Loading this page" }: { label?: string }) {
  return (
    <div className="public-state" role="status" aria-live="polite">
      <Loader2 className="public-spin" size={22} aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="public-state public-state-error" role="alert">
      <AlertCircle size={22} aria-hidden="true" />
      <div>
        <strong>We could not load this page</strong>
        <p>{message}</p>
        {onRetry ? (
          <ProductButton variant="secondary" onClick={onRetry}>
            <RotateCcw size={16} aria-hidden="true" /> Try again
          </ProductButton>
        ) : null}
      </div>
    </div>
  );
}

function FieldError({ id, children }: { id: string; children?: ReactNode }) {
  return children ? <p className="public-field-error" id={id}><AlertCircle size={14} aria-hidden="true" />{children}</p> : null;
}

function TextField({
  id,
  label,
  value,
  onChange,
  type = "text",
  required = false,
  placeholder,
  autoComplete,
  error,
  helper,
}: {
  id: string;
  label: string;
  value?: string;
  onChange?: (value: string) => void;
  type?: string;
  required?: boolean;
  placeholder?: string;
  autoComplete?: string;
  error?: string;
  helper?: string;
}) {
  const describedBy = [helper ? `${id}-help` : "", error ? `${id}-error` : ""].filter(Boolean).join(" ") || undefined;
  return (
    <div className={`public-field ${error ? "has-error" : ""}`}>
      <label htmlFor={id}>{label}{required ? <span className="required-mark" aria-hidden="true"> *</span> : <span className="optional-mark"> (optional)</span>}</label>
      <input
        id={id}
        name={id}
        type={type}
        {...(value === undefined ? {} : { value })}
        onChange={onChange ? (event) => onChange(event.target.value) : undefined}
        required={required}
        placeholder={placeholder}
        autoComplete={autoComplete}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
      />
      {helper ? <p className="public-field-help" id={`${id}-help`}>{helper}</p> : null}
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  );
}

function NoticeContent({ content, language }: { content: unknown; language: string }) {
  const raw = record(content);
  const languageContent = raw[language] ?? raw.en ?? Object.values(raw)[0] ?? content;
  const sections = listValue(languageContent);
  if (sections.length) {
    return (
      <div className="notice-content">
        {sections.map((section, index) => {
          const item = record(section);
          const heading = firstValue(item.heading, item.title);
          const body = firstValue(item.body, item.text, item.content, section);
          return (
            <section key={`${heading}-${index}`}>
              {heading ? <h2>{heading}</h2> : null}
              {body.split(/\n{2,}/).map((paragraph, paragraphIndex) => <p key={paragraphIndex}>{paragraph}</p>)}
            </section>
          );
        })}
      </div>
    );
  }
  const text = firstValue(languageContent, "This notice is not available in the selected language yet.");
  return <div className="notice-content">{text.split(/\n{2,}/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>;
}

function normalizeNotice(payload: unknown): JsonRecord {
  const root = record(payload);
  const wrapped = root.notice ?? root.data;
  return record(wrapped) && Object.keys(record(wrapped)).length ? record(wrapped) : root;
}

export function NoticePage() {
  const { orgSlug, propertySlug } = usePublicParams();
  const [state, setState] = useState<PublicPageState>("loading");
  const [error, setError] = useState("");
  const [payload, setPayload] = useState<JsonRecord>({});
  const [language, setLanguage] = useState("en");

  const loadNotice = async () => {
    if (!orgSlug) {
      setState("error");
      setError("This notice link is missing its organisation reference.");
      return;
    }
    setState("loading");
    setError("");
    try {
      const query = propertySlug ? `?propertySlug=${encodeURIComponent(propertySlug)}` : "";
      const response = await api(`/public/notice/${encodeURIComponent(orgSlug)}${query}`);
      const notice = normalizeNotice(response);
      setPayload(notice);
      const available = Object.keys(record(notice.content));
      setLanguage(available[0] || stringValue(notice.language, "en"));
      setState("ready");
    } catch (requestError) {
      setState("error");
      setError(errorMessage(requestError));
    }
  };

  useEffect(() => { void loadNotice(); }, [orgSlug, propertySlug]);

  const content = payload.content ?? payload.body ?? payload.text ?? payload.sections;
  const languages = Object.keys(record(payload.content));
  const title = firstValue(payload.title, payload.name, "Privacy notice");
  const version = firstValue(payload.version, payload.noticeVersion, "Published");
  const pdfUrl = firstValue(payload.pdfUrl, payload.pdfPath, payload.pdf);

  return (
    <PublicFrame
      eyebrow="Published notice"
      title={title}
      description="Read how this organisation uses personal data, why it is needed, and how to exercise your rights."
      orgSlug={orgSlug}
      propertySlug={propertySlug}
      className="notice-page"
    >
      {state === "loading" ? <LoadingState label="Loading the published notice" /> : null}
      {state === "error" ? <ErrorState message={error} onRetry={() => void loadNotice()} /> : null}
      {state === "ready" ? (
        <>
          <div className="public-meta-row">
            <span className="public-seal-meta"><Seal size={28} /> {version}</span>
            {payload.publishedAt ? <span>Published {new Date(stringValue(payload.publishedAt)).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span> : null}
            {pdfUrl ? <a href={pdfUrl} className="public-inline-link">Download notice (PDF)</a> : null}
          </div>
          <Panel className="notice-panel">
            {languages.length > 1 ? (
              <div className="notice-language-row">
                <label htmlFor="notice-language">Language</label>
                <select id="notice-language" value={language} onChange={(event) => setLanguage(event.target.value)}>
                  {languages.map((item) => <option key={item} value={item}>{{en:"English",kn:"ಕನ್ನಡ",hi:"हिन्दी",ta:"தமிழ்",te:"తెలుగు"}[item]||item}</option>)}
                </select>
              </div>
            ) : null}
            <div lang={language}><NoticeContent content={content} language={language} /></div>
          </Panel>
          <div className="public-next-links">
            <a href={`/rights/${encodeURIComponent(orgSlug || "")}`}>Exercise your rights <ArrowRight size={16} aria-hidden="true" /></a>
            <a href={`/preferences/${encodeURIComponent(orgSlug || "")}`}>Review privacy choices <ArrowRight size={16} aria-hidden="true" /></a>
          </div>
          <Guidance />
        </>
      ) : null}
    </PublicFrame>
  );
}

export function RightsPage() {
  const { orgSlug } = usePublicParams();
  const [type, setType] = useState("access");
  const [contact, setContact] = useState("");
  const [description, setDescription] = useState("");
  const [reference, setReference] = useState("");
  const [otp, setOtp] = useState("");
  const [demoOtp, setDemoOtp] = useState("");
  const [requestStatus, setRequestStatus] = useState<unknown>(null);
  const [step, setStep] = useState<"form" | "verify" | "done">("form");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const submitRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!contact.trim()) nextErrors.contact = "Enter an email address or phone number so the organisation can contact you.";
    if (description.trim().length < 10) nextErrors.description = "Add a little more detail so the request can be routed correctly.";
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length || !orgSlug) {
      if (!orgSlug) setError("This rights link is missing its organisation reference.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const response = await api("/public/rights", { orgSlug, type, contact: contact.trim(), description: description.trim() });
      const body = record(response);
      setReference(firstValue(body.reference, body.requestReference, record(body.request).reference));
      setDemoOtp(firstValue(body.demoOtp, body.otp));
      setRequestStatus(body.status ?? body.request ?? null);
      setStep("verify");
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  };

  const verifyRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!otp.trim()) {
      setError("Enter the verification code shown in demo mode.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const response = await api("/public/rights/verify", { reference, otp: otp.trim() });
      setRequestStatus(record(response).status ?? record(response).request ?? response);
      setStep("done");
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  };

  return (
    <PublicFrame
      eyebrow="Data principal request"
      title="Exercise your rights"
      description="Use this form to ask for access, correction, erasure or grievance redressal. No account is needed."
      orgSlug={orgSlug}
      className="rights-page"
    >
      {step === "form" ? (
        <Panel title="Tell us what you need" meta="The organisation will use this information only to identify and route your request.">
          <form className="public-form" onSubmit={submitRequest} noValidate>
            <fieldset>
              <legend>Request type</legend>
              <div className="public-radio-list">
                {REQUEST_TYPES.map(([value, label]) => (
                  <label className="public-radio" key={value}>
                    <input type="radio" name="request-type" value={value} checked={type === value} onChange={() => setType(value)} />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <TextField
              id="contact"
              label="Email address or phone number"
              value={contact}
              onChange={setContact}
              required
              autoComplete="email"
              placeholder="you@example.com or +91 90000 00000"
              helper="We send a one-time verification code here."
              error={fieldErrors.contact}
            />
            <div className={`public-field ${fieldErrors.description ? "has-error" : ""}`}>
              <label htmlFor="description">What should we help with?<span className="required-mark" aria-hidden="true"> *</span></label>
              <textarea
                id="description"
                name="description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                required
                rows={5}
                aria-invalid={Boolean(fieldErrors.description)}
                aria-describedby={fieldErrors.description ? "description-error" : undefined}
                placeholder="For example: I would like a copy of the personal data held about me."
              />
              <FieldError id="description-error">{fieldErrors.description}</FieldError>
            </div>
            {error ? <div className="public-form-alert" role="alert"><AlertCircle size={16} aria-hidden="true" />{error}</div> : null}
            <ProductButton type="submit" loading={loading}>
              <Send size={16} aria-hidden="true" /> Send request
            </ProductButton>
          </form>
        </Panel>
      ) : null}
      {step === "verify" ? (
        <Panel title="Verify your request" meta={reference ? `Reference ${reference}` : "Your request has been received."}>
          <form className="public-form" onSubmit={verifyRequest}>
            <div className="public-otp-note" role="status">
              <ShieldCheck size={20} aria-hidden="true" />
              <div><strong>Demo mode: this code would be sent by SMS or email.</strong><span>Use the simulated code below to verify this request.</span></div>
            </div>
            {demoOtp ? <p className="public-demo-code">Demo verification code: <code>{demoOtp}</code></p> : null}
            <TextField id="otp" label="Verification code" value={otp} onChange={setOtp} required type="text" autoComplete="one-time-code" placeholder="Enter the code" />
            {error ? <div className="public-form-alert" role="alert"><AlertCircle size={16} aria-hidden="true" />{error}</div> : null}
            <ProductButton type="submit" loading={loading}><Check size={16} aria-hidden="true" /> Verify request</ProductButton>
          </form>
        </Panel>
      ) : null}
      {step === "done" ? (
        <Panel title="Request verified" className="public-success-panel">
          <div className="public-success-icon"><Check size={22} aria-hidden="true" /></div>
          <p>Your request is verified and has been added to the organisation’s queue.</p>
          {reference ? <p className="public-reference">Tracking reference <code>{reference}</code></p> : null}
          {requestStatus ? <p className="public-field-help">Status: {stringValue(record(requestStatus).status, stringValue(requestStatus, "Received"))}</p> : null}
          <Guidance />
        </Panel>
      ) : null}
      <p className="public-support-note"><Mail size={16} aria-hidden="true" /> If you cannot use this form, contact the organisation using the details in its published notice.</p>
    </PublicFrame>
  );
}

function normalizePreferences(payload: unknown): JsonRecord[] {
  const root=record(payload);
  const purposes=listValue(root.purposes);
  if(!root.lastEvent)return [];
  return purposes.map(purpose=>({purpose,status:root.lastEvent}));
}

export function PreferencesPage() {
  const { orgSlug } = usePublicParams();
  const [identifier, setIdentifier] = useState("");
  const [preferences, setPreferences] = useState<JsonRecord[]>([]);
  const [state, setState] = useState<PublicPageState>("ready");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const loadPreferences = async (value = identifier) => {
    if (!orgSlug || !value.trim()) {
      setError("Enter the email address or phone number used for consent.");
      return;
    }
    setState("loading");
    setError("");
    setMessage("");
    try {
      const response = await api("/public/preferences/lookup",{orgSlug,identifier:value.trim()});
      setPreferences(normalizePreferences(response));
      setIdentifier(value.trim());
      setState("ready");
    } catch (requestError) {
      setState("error");
      setError(errorMessage(requestError));
    }
  };

  const withdrawAll = async () => {
    if (!orgSlug || !identifier.trim()) return;
    setLoading(true);
    setError("");
    setMessage("");
    try {
      await api("/public/preferences", { orgSlug, identifier: identifier.trim(), purposes: [], event: "withdrawn" });
      setPreferences((current) => current.map((item) => ({ ...item, status: "withdrawn", event: "withdrawn" })));
      setMessage("Your optional consent choices have been withdrawn.");
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  };

  return (
    <PublicFrame
      eyebrow="Privacy choices"
      title="Review or withdraw consent"
      description="Demo preference lookup. This release does not verify ownership of an identifier; use fictional data only."
      orgSlug={orgSlug}
      className="preferences-page"
    >
      <Panel title="Find your choices" meta="Enter the same email address or phone number you used on this site.">
        <form className="public-form public-inline-form" onSubmit={(event) => { event.preventDefault(); void loadPreferences(); }}>
          <TextField id="identifier" label="Email, phone or first-party consent ID" value={identifier} onChange={setIdentifier} required autoComplete="email" placeholder="you@example.com or +91 90000 00000" />
          <ProductButton type="submit" loading={state === "loading"}><ChevronDown size={16} aria-hidden="true" /> Load choices</ProductButton>
        </form>
      </Panel>
      {state === "error" ? <ErrorState message={error} onRetry={() => void loadPreferences()} /> : null}
      {state === "loading" ? <LoadingState label="Loading your privacy choices" /> : null}
      {state === "ready" && identifier && preferences.length === 0 ? <div className="public-empty"><FileText size={22} aria-hidden="true" /><p>No recorded choices were found for this identifier.</p></div> : null}
      {state === "ready" && preferences.length > 0 ? (
        <Panel title="Recorded choices" meta="These are the purposes returned by the organisation’s consent ledger.">
          <ul className="preference-list">
            {preferences.map((item, index) => {
              const purpose = firstValue(item.purpose, item.name, item.key, `Purpose ${index + 1}`);
              const status = firstValue(item.status, item.event, item.consent, "Recorded");
              return <li key={`${purpose}-${index}`}><span><strong>{PURPOSE_LABELS[purpose] || purpose}</strong><small>{status.replaceAll("_", " ")}</small></span><StatusPill status={status} /></li>;
            })}
          </ul>
          <div className="public-action-row">
            <ProductButton variant="destructive" loading={loading} onClick={() => void withdrawAll()}>Withdraw all optional choices</ProductButton>
          </div>
          {message ? <div className="public-success-message" role="status"><Check size={16} aria-hidden="true" />{message}</div> : null}
          {error ? <div className="public-form-alert" role="alert"><AlertCircle size={16} aria-hidden="true" />{error}</div> : null}
        </Panel>
      ) : null}
      <Guidance />
    </PublicFrame>
  );
}

function normalizeLawPack(payload: unknown) {
  const root = record(payload);
  const pack = record(root.lawPack ?? root.pack ?? root.data);
  const source = root.obligations ?? root.items ?? pack.obligations ?? (Array.isArray(payload) ? payload : []);
  return { version: firstValue(root.version, pack.version, LAW_VERSION), obligations: listValue(source).map(record) };
}

export function LawPackPage() {
  const [state, setState] = useState<PublicPageState>("loading");
  const [error, setError] = useState("");
  const [pack, setPack] = useState<{ version: string; obligations: JsonRecord[] }>({ version: LAW_VERSION, obligations: [] });

  const loadPack = async () => {
    setState("loading");
    setError("");
    try {
      setPack(normalizeLawPack(await api("/law-pack")));
      setState("ready");
    } catch (requestError) {
      setError(errorMessage(requestError));
      setState("error");
    }
  };

  useEffect(() => { void loadPack(); }, []);

  return (
    <PublicFrame eyebrow="Published law pack" title="DPDP obligations, in plain language" description="A read-only library of the obligations Sammati uses to guide its checks. Each summary points back to the official source.">
      {state === "loading" ? <LoadingState label="Loading the published law pack" /> : null}
      {state === "error" ? <ErrorState message={error} onRetry={() => void loadPack()} /> : null}
      {state === "ready" ? (
        <>
          <div className="law-pack-banner"><Seal size={32} /><div><strong>{pack.version}</strong><span>Published version · summaries for guidance, not legal advice</span></div></div>
          {pack.obligations.length ? (
            <div className="law-pack-list">
              {pack.obligations.map((obligation, index) => (
                <article className="law-pack-item" key={firstValue(obligation.id, obligation.code, String(index))}>
                  <div className="law-pack-item-head"><span className="public-code">{firstValue(obligation.code, `O-${index + 1}`)}</span><StatusPill status={firstValue(obligation.status, "upcoming")} /></div>
                  <h2>{firstValue(obligation.title, "Unnamed obligation")}</h2>
                  <p>{firstValue(obligation.summary, obligation.description, "The published law pack does not include a summary for this entry.")}</p>
                  <div className="law-pack-item-meta"><SourceRef>{firstValue(obligation.sourceRef, obligation.source, "Official text")}</SourceRef>{obligation.effectiveDate ? <span>Effective {new Date(stringValue(obligation.effectiveDate)).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span> : null}</div>
                </article>
              ))}
            </div>
          ) : <div className="public-empty"><FileText size={22} aria-hidden="true" /><p>The published law pack has no entries yet.</p></div>}
          <Guidance />
        </>
      ) : null}
    </PublicFrame>
  );
}

function DemoForm({ site, slug, publicKey, orgSlug, propertySlug }: { site: DemoEditorial; slug: string; publicKey: string; orgSlug: string; propertySlug: string }) {
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setSubmitted(false);
    try {
      const values = Object.fromEntries(new FormData(event.currentTarget).entries());
      const body = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value instanceof File ? value.name : value]));
      const response = await fetch(`/api/v1/public/demo/${encodeURIComponent(slug)}/submit`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", "X-Requested-With": APP_NAME },
        body: JSON.stringify({kind:site.accent==='clay'?'booking':site.accent==='indigo'?'signup':'signup',payload:body}),
      });
      const responseBody = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(record(responseBody).error ? firstValue(record(record(responseBody).error).message) : "This demo form could not be sent. Please try again.");
      setSubmitted(true);
      document.querySelector<HTMLFormElement>(".demo-form")?.reset();
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="demo-form" onSubmit={submit}>
      <script type="text/plain" data-sammati-purpose="analytics">{"window.sammatiDemoAnalyticsStarted=true;"}</script>
      <script type="application/json" data-demo-tracker="Planted pre-consent analytics fixture">{"{\"simulated\":true}"}</script>
      <p className="public-field-help">Scanner fixture: a deliberately pre-selected non-consent preference and a missing in-form notice link. No real tracker requests are sent.</p><label className="public-checkbox"><input type="checkbox" defaultChecked name="plantedPreference" value="yes"/><span>Planted preference for scanner review (demo issue)</span></label>
      {site.accent === "pine" ? <><TextField id="fullName" label="Full name" required autoComplete="name" placeholder="Your name" /><TextField id="email" label="Email address" required type="email" autoComplete="email" placeholder="you@example.com" /><TextField id="phone" label="Phone number" required type="tel" autoComplete="tel" placeholder="+91 90000 00000" /><div className="public-field"><label htmlFor="address">Delivery address<span className="required-mark" aria-hidden="true"> *</span></label><textarea id="address" name="address" required rows={3} placeholder="Flat, street, city" /></div><label className="public-checkbox"><input type="checkbox" name="newsletter" value="yes" /><span>Send me occasional grocery offers (optional)</span></label></> : null}
      {site.accent === "clay" ? <><TextField id="patientName" label="Full name" required autoComplete="name" placeholder="Your name" /><TextField id="contact" label="Email address or phone number" required autoComplete="email" placeholder="you@example.com or +91 90000 00000" /><div className="public-field"><label htmlFor="healthDetails">Health details (optional)</label><textarea id="healthDetails" name="healthDetails" rows={4} placeholder="Tell the clinic anything relevant to this test" /><p className="public-field-help">Only share details needed to prepare for your appointment.</p></div><div className="public-field"><label htmlFor="prescription">Prescription (optional)</label><input id="prescription" name="prescription" type="file" accept="image/*,.pdf" /><p className="public-field-help">A file name is recorded in this demo; no real upload is retained.</p></div></> : null}
      {site.accent === "indigo" ? <><TextField id="childName" label="Child’s name" required autoComplete="name" placeholder="Child’s name" /><TextField id="age" label="Child’s age" required type="number" placeholder="8" /><TextField id="school" label="School" required placeholder="School name" /><TextField id="guardianName" label="Parent or guardian name" required autoComplete="name" placeholder="Your name" /><TextField id="guardianEmail" label="Parent or guardian email" required type="email" autoComplete="email" placeholder="you@example.com" /><label className="public-checkbox"><input type="checkbox" name="guardianConsent" value="yes" required /><span>I am the child’s parent or guardian and agree to be contacted about this learning profile.</span></label></> : null}
      {error ? <div className="public-form-alert" role="alert"><AlertCircle size={16} aria-hidden="true" />{error}</div> : null}
      {submitted ? <div className="public-success-message" role="status"><Check size={16} aria-hidden="true" />Thanks — this demo form was received.</div> : null}
      <ProductButton type="submit" loading={loading}><Send size={16} aria-hidden="true" /> {site.accent === "clay" ? "Request appointment" : site.accent === "indigo" ? "Create learning profile" : "Create account"}</ProductButton>
    </form>
  );
}

export function DemoSite() {
  const { demoSlug } = usePublicParams();
  const [config, setConfig] = useState<JsonRecord>({});
  const [configError, setConfigError] = useState("");
  useBanner(firstValue(config.publicKey));

  useEffect(() => {
    if (!demoSlug) return;
    let active = true;
    void api(`/public/demo/${encodeURIComponent(demoSlug)}`)
      .then((response) => { if (active) setConfig(record(record(response).config ?? record(response).demo ?? response)); })
      .catch((requestError) => { if (active) setConfigError(errorMessage(requestError)); });
    return () => { active = false; };
  }, [demoSlug]);

  const publicKey = firstValue(config.publicKey,config.public_key,config.key);
  const accent = demoSlug.includes('arogya')?'clay':demoSlug.includes('pragati')?'indigo':'pine';
  const site:DemoEditorial={key:publicKey,title:firstValue(config.name,'Sample website'),descriptor:'A hosted sample collection page for privacy-workflow testing.',location:'India',accent,intro:'Fictional demonstration. Do not enter real personal data.',formTitle:accent==='clay'?'Book a test':accent==='indigo'?'Start a learning profile':'Create your grocery account',formDescription:'Share fictional details only. This sample persists encrypted form evidence.'};
  if (!publicKey && !configError) return <PublicFrame title="Loading sample site"><LoadingState/></PublicFrame>;
  if (configError) {
    return <PublicFrame eyebrow="Demo sites" title="Demo site not found" description="Choose a planted demo site to inspect its forms and privacy banner."><ErrorState message={configError} /></PublicFrame>;
  }

  const property = record(config.property);
  const orgSlug = firstValue(config.orgSlug, config.organizationSlug, config.organization_slug);
  const propertySlug = firstValue(config.propertySlug, config.property_slug, property.slug, demoSlug);
  return (
    <div className={`demo-site demo-site-${site.accent}`}>
      <header className="demo-header"><a href="/" className="demo-brand"><span className="demo-brand-mark">{site.title.slice(0, 1)}</span><span>{site.title}</span></a><nav aria-label={`${site.title} navigation`}><a href="#shop">Explore</a><a href={`/preferences/${firstValue(config.orgSlug)}`}>Privacy choices</a></nav></header>
      <main>
        <section className="demo-hero" id="shop"><div><p className="demo-kicker">{site.location} · demo storefront</p><h1>{firstValue(config.name, config.title, site.title)}</h1><p>{firstValue(config.description, site.descriptor)}</p><a className="demo-outline-link" href="#form">{site.accent === "clay" ? "Book a test" : site.accent === "indigo" ? "Start learning" : "Shop groceries"}<ArrowRight size={16} aria-hidden="true" /></a></div><div className="demo-hero-card"><MapPin size={18} aria-hidden="true" /><span>{site.intro}</span></div></section>
        <section className="demo-content-grid"><div className="demo-editorial"><p className="demo-kicker">A considered collection</p><h2>{site.accent === "clay" ? "Care starts with the right questions." : site.accent === "indigo" ? "A learning space for every pace." : "Fresh staples for everyday tables."}</h2><p>{site.accent === "clay" ? "Appointments, reports and support are brought together in one calm place." : site.accent === "indigo" ? "Parents and guardians can explore a thoughtful start to their child’s learning journey." : "Browse a simple selection and tell us where to bring your order."}</p><div className="demo-editorial-rule" /></div><div className="demo-form-card" id="form"><div className="demo-form-heading"><span className="demo-form-icon"><ShieldCheck size={18} aria-hidden="true" /></span><div><h2>{site.formTitle}</h2><p>{site.formDescription}</p></div></div><DemoForm site={site} slug={demoSlug} publicKey={publicKey} orgSlug={orgSlug} propertySlug={propertySlug} /><p className="demo-form-footnote"><a href={`/n/${encodeURIComponent(orgSlug)}/${encodeURIComponent(propertySlug)}`}>Read the privacy notice</a> · <a href={`/rights/${encodeURIComponent(orgSlug)}`}>Your rights</a></p></div></section>
      </main>
      <footer className="demo-footer"><span>{site.title}</span><span><a href="/privacy">Privacy</a> · <a href="/terms">Terms</a> · <a href="/law-pack">Law pack</a></span>{configError ? <span className="demo-config-note" title={configError}>Banner config uses the demo public key.</span> : null}</footer>
    </div>
  );
}

const LEGAL_COPY: Record<LegalKind, { title: string; description: string; sections: Array<[string, string]> }> = {
  privacy: {
    title: "Privacy at Sammati",
    description: "This page is a plain-language summary of how Sammati handles information when you browse this site or use a public flow.",
    sections: [
      ["What we collect", "We collect information you choose to provide in a request or preference form, along with limited technical information needed to keep the service secure and available."],
      ["Why we use it", "We use information to operate the service, respond to rights requests, maintain consent records, prevent misuse and improve the product. We do not sell personal data."],
      ["Your choices", "You can ask for access, correction, updating, completion or erasure through the rights page for the organisation concerned. You can also withdraw optional consent through its preference centre."],
      ["Retention and safeguards", "Records are retained only for the stated operational, security or legal purpose. Sammati uses access controls, scoped public endpoints and an append-only consent ledger for the flows described here."],
      ["Questions", "For a Sammati question, use the contact details published with the relevant notice. This summary is guidance and does not replace the official notice or legal advice."],
    ],
  },
  terms: {
    title: "Terms of use",
    description: "These short terms explain the intended use of Sammati’s public pages and demo sites.",
    sections: [
      ["Use the pages honestly", "Use public forms only for yourself or where you are authorised to act for the person concerned. Do not test, overload or attempt to bypass the public endpoints."],
      ["Demo sites", "The Kirana Mart, Arogya Labs and Pragati Kids sites are planted demonstrations. Do not rely on them for real shopping, medical care, education or account creation."],
      ["Guidance, not legal advice", "The law pack, notices and explanations are summaries for guidance. Check the official text and consult qualified counsel for decisions about your obligations."],
      ["Availability", "We work to keep public pages available, but a demo or verification channel may be paused for maintenance, safety or abuse prevention."],
      ["Questions", "Questions about an organisation’s collection or use of personal data should be directed to the contact in its published notice."],
    ],
  },
};

export function LegalPage({ kind }: { kind: LegalKind }) {
  const copy = LEGAL_COPY[kind];
  return (
    <PublicFrame eyebrow="Sammati" title={copy.title} description={copy.description} className="legal-page">
      <Panel>
        <div className="legal-content">
          {copy.sections.map(([heading, body]) => <section key={heading}><h2>{heading}</h2><p>{body}</p></section>)}
        </div>
      </Panel>
      <div className="public-next-links"><a href="/law-pack">Read the public law pack <ArrowRight size={16} aria-hidden="true" /></a><a href="/rights">Find a rights request form <ArrowRight size={16} aria-hidden="true" /></a></div>
      <Guidance />
    </PublicFrame>
  );
}
