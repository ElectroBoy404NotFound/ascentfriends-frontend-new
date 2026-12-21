import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import AuthShell, { Field } from "@/components/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { login } from "@/lib/auth";
import { errMsg } from "@/lib/nidofy";

export default function Login() {
  const navigate = useNavigate();
  const loc = useLocation();
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setPending(true);
    try {
      await login(loginId, password);
      const from = (loc.state as { from?: string } | null)?.from;
      navigate(from && from !== "/login" ? from : "/dashboard", { replace: true });
    } catch (err) {
      setError(/password|credential|value present|no such/i.test(errMsg(err)) ? "Wrong username/roll number or password." : errMsg(err));
    } finally {
      setPending(false);
    }
  };

  return (
    <AuthShell
      title="Login"
      subtitle="Use your username or 6-digit roll number"
      footer={<>New here? <Link to="/register" className="text-primary hover:underline" data-testid="login-register-link">Create an account</Link></>}
    >
      <form onSubmit={submit} className="space-y-4" data-testid="login-form">
        <Field label="Username or roll number" htmlFor="login-id">
          <Input id="login-id" autoComplete="username" required value={loginId} onChange={(e) => setLoginId(e.target.value)} className="h-10" data-testid="login-id-input" />
        </Field>
        <Field label="Password" htmlFor="login-password">
          <Input id="login-password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="h-10" data-testid="login-password-input" />
        </Field>
        {error && <div className="rounded border border-[#f5c2c7] bg-[#f8d7da] px-3 py-2 text-sm text-[#842029]" data-testid="login-error">{error}</div>}
        <div className="flex items-center justify-between pt-1">
          <Link to="/forgot-password" className="text-sm text-primary hover:underline" data-testid="login-forgot-link">Forgot password?</Link>
          <Button type="submit" disabled={pending} className="h-10 px-5" data-testid="login-submit-button">
            {pending && <Loader2 className="animate-spin" />} Login
          </Button>
        </div>
      </form>
    </AuthShell>
  );
}
