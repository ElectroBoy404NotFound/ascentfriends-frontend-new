import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import AuthShell, { Field } from "@/components/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { login } from "@/lib/auth";
import { api, errMsg } from "@/lib/nidofy";
import type { User } from "@/lib/types";

const EMPTY = { fullname: "", username: "", email: "", rollNumber: "", password: "", confirm: "" };

export default function Register() {
  const navigate = useNavigate();
  const [f, setF] = useState(EMPTY);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const validate = () => {
    if (f.fullname.trim().length < 2) return "Please enter your full name.";
    if (!/^[A-Za-z0-9_.]{3,32}$/.test(f.username)) return "Username: 3-32 letters, numbers, _ or .";
    if (!/^\d{6}$/.test(f.rollNumber)) return "Roll number must be exactly 6 digits.";
    if (f.password.length < 6) return "Password must be at least 6 characters.";
    if (f.password !== f.confirm) return "Passwords don't match.";
    return null;
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const v = validate();
    setError(v);
    if (v) return;
    setPending(true);
    try {
      await api.post<User>("/userauth/signup", {
        fullname: f.fullname.trim(), username: f.username.trim(), email: f.email.trim(), rollNumber: f.rollNumber, password: f.password,
      });
      await login(f.username.trim(), f.password);
      toast.success("Account created. Share your verification code with the admin.");
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setPending(false);
    }
  };

  return (
    <AuthShell
      title="Create Account"
      subtitle="An admin verifies every new account before content unlocks"
      footer={<>Have an account? <Link to="/login" className="text-primary hover:underline" data-testid="register-login-link">Go to login</Link></>}
    >
      <form onSubmit={submit} className="space-y-4" noValidate data-testid="register-form">
        <Field label="Full name" htmlFor="reg-fullname">
          <Input id="reg-fullname" required value={f.fullname} onChange={set("fullname")} className="h-10" data-testid="register-fullname-input" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Username" htmlFor="reg-username">
            <Input id="reg-username" autoComplete="username" required value={f.username} onChange={set("username")} className="h-10" data-testid="register-username-input" />
          </Field>
          <Field label="Roll number" htmlFor="reg-roll" hint="6 digits">
            <Input
              id="reg-roll"
              inputMode="numeric"
              maxLength={6}
              required
              value={f.rollNumber}
              onChange={(e) => setF({ ...f, rollNumber: e.target.value.replace(/\D/g, "").slice(0, 6) })}
              className="h-10 font-mono tracking-widest"
              placeholder="000000"
              data-testid="register-roll-input"
            />
          </Field>
        </div>
        <Field label="Email" htmlFor="reg-email" hint="Used for password reset">
          <Input id="reg-email" type="email" autoComplete="email" required value={f.email} onChange={set("email")} className="h-10" data-testid="register-email-input" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Password" htmlFor="reg-password">
            <Input id="reg-password" type="password" autoComplete="new-password" required value={f.password} onChange={set("password")} className="h-10" data-testid="register-password-input" />
          </Field>
          <Field label="Confirm password" htmlFor="reg-confirm">
            <Input id="reg-confirm" type="password" autoComplete="new-password" required value={f.confirm} onChange={set("confirm")} className="h-10" data-testid="register-confirm-input" />
          </Field>
        </div>
        {error && <div className="rounded border border-[#f5c2c7] bg-[#f8d7da] px-3 py-2 text-sm text-[#842029]" data-testid="register-error">{error}</div>}
        <Button type="submit" disabled={pending} className="h-10 w-full" data-testid="register-submit-button">
          {pending && <Loader2 className="animate-spin" />} Create account
        </Button>
      </form>
    </AuthShell>
  );
}
