import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import AuthShell, { Field } from "@/components/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, errMsg, qs } from "@/lib/nidofy";

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep] = useState<"email" | "otp">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [pw, setPw] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (fn: () => Promise<void>) => {
    setError(null);
    setPending(true);
    try {
      await fn();
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setPending(false);
    }
  };

  const sendOtp = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => {
      await api.get(`/userauth/resetPassword${qs({ email: email.trim() })}`);
      toast.success("OTP sent to your email");
      setStep("otp");
    });
  };

  const reset = (e: FormEvent) => {
    e.preventDefault();
    if (pw.length < 6) return setError("Password must be at least 6 characters.");
    void run(async () => {
      await api.post("/userauth/resetPassword", { email: email.trim(), otp: otp.trim(), newpassword: pw });
      toast.success("Password changed. Please log in.");
      navigate("/login");
    });
  };

  return (
    <AuthShell
      title="Password Recovery"
      subtitle={step === "email" ? "We'll email you a one-time code" : `Enter the code sent to ${email}`}
      footer={<Link to="/login" className="text-primary hover:underline" data-testid="forgot-back-link">Back to login</Link>}
    >
      {step === "email" ? (
        <form onSubmit={sendOtp} className="space-y-4" data-testid="forgot-email-form">
          <Field label="Email" htmlFor="fp-email">
            <Input id="fp-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="h-10" data-testid="forgot-email-input" />
          </Field>
          {error && <div className="rounded bg-[#f8d7da] px-3 py-2 text-sm text-[#842029]" data-testid="forgot-error">{error}</div>}
          <Button type="submit" disabled={pending} className="h-10 w-full" data-testid="forgot-send-button">
            {pending && <Loader2 className="animate-spin" />} Send code
          </Button>
        </form>
      ) : (
        <form onSubmit={reset} className="space-y-4" data-testid="forgot-reset-form">
          <Field label="OTP" htmlFor="fp-otp">
            <Input id="fp-otp" required value={otp} onChange={(e) => setOtp(e.target.value)} className="h-10 font-mono tracking-widest" data-testid="forgot-otp-input" />
          </Field>
          <Field label="New password" htmlFor="fp-pw">
            <Input id="fp-pw" type="password" required value={pw} onChange={(e) => setPw(e.target.value)} className="h-10" data-testid="forgot-newpassword-input" />
          </Field>
          {error && <div className="rounded bg-[#f8d7da] px-3 py-2 text-sm text-[#842029]" data-testid="forgot-error">{error}</div>}
          <Button type="submit" disabled={pending} className="h-10 w-full" data-testid="forgot-reset-button">
            {pending && <Loader2 className="animate-spin" />} Change password
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
