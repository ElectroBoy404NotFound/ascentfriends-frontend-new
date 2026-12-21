import { Link } from "react-router-dom";
import { BookOpen, Camera, FileText, MessageSquare, Palette, ShieldCheck } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { useHasSession } from "@/lib/auth";
import { cn } from "@/lib/utils";

const HERO = "https://images.unsplash.com/photo-1515615200917-f9623be1d8b0?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200";

const FEATURES = [
  { icon: BookOpen, title: "Notes, chapter wise", text: "Every subject split into chapters. Upload notes, solved sums and references as text, PDFs or photos." },
  { icon: FileText, title: "Past test papers", text: "Question papers with their solution keys, page by page. Anyone can add the key later." },
  { icon: Camera, title: "Snap it in the browser", text: "No scanner needed: take photos of the pages right on the website, straight from your phone." },
  { icon: Palette, title: "A canvas for fun", text: "Doodle, sketch a diagram, or work out a sum. Keep it private or share it with the batch." },
  { icon: MessageSquare, title: "Quick messages", text: "A small board to pass around announcements, reminders and hints." },
  { icon: ShieldCheck, title: "Verified members only", text: "Every account is checked by the admin with a verification code. Every change is logged." },
];

export default function Landing() {
  const has = useHasSession();
  return (
    <div className="flex min-h-screen flex-col">
      <nav className="fixed inset-x-0 top-0 z-30 flex h-14 items-center bg-nav px-5 text-white">
        <span className="font-heading text-[17px] font-bold" data-testid="landing-brand">Ascent Study Hub</span>
        <div className="ml-auto flex items-center gap-1 text-sm">
          {has ? (
            <Link to="/dashboard" className="rounded px-3 py-1.5 text-white/70 transition-colors hover:text-white" data-testid="landing-nav-dashboard">Dashboard</Link>
          ) : (
            <>
              <Link to="/login" className="rounded px-3 py-1.5 text-white/70 transition-colors hover:text-white" data-testid="landing-nav-login">Login</Link>
              <Link to="/register" className="rounded px-3 py-1.5 text-white/70 transition-colors hover:text-white" data-testid="landing-nav-register">Register</Link>
            </>
          )}
        </div>
      </nav>

      <header className="flex min-h-[100vh] items-center bg-nav pt-14">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-6 py-16 lg:grid-cols-[1.1fr_1fr] lg:px-10">
          <div className="animate-rise text-center lg:text-left">
            <div className="mb-4 inline-block rounded-full border border-white/15 px-3 py-1 text-xs font-medium uppercase tracking-wider text-white/60">For our batch, by our batch</div>
            <h1 className="font-heading text-4xl font-extrabold leading-[1.1] tracking-tight text-white md:text-[56px]" data-testid="landing-headline">
              Ascent Study Hub: Learn It Together
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-lg text-white/50 lg:mx-0">
              Share your notes and sums subject by subject and chapter by chapter, keep every past test paper with its solution key, and doodle when you need a break.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
              <Link to={has ? "/dashboard" : "/register"} className={cn(buttonVariants({ size: "lg" }), "h-12 px-6 text-base")} data-testid="landing-cta-primary">
                {has ? "Open dashboard" : "Create your account"}
              </Link>
              {!has && (
                <Link to="/login" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-12 border-white/40 bg-transparent px-6 text-base text-white hover:bg-white hover:text-[#212529]")} data-testid="landing-cta-login">
                  I already have one
                </Link>
              )}
            </div>
          </div>
          <div className="animate-pop">
            <img src={HERO} alt="Students studying together" className="mx-auto w-full max-w-lg rounded-lg object-cover shadow-2xl" data-testid="landing-hero-image" />
          </div>
        </div>
      </header>

      <section className="bg-white py-20">
        <div className="mx-auto max-w-6xl px-6 lg:px-10">
          <h2 className="max-w-md font-heading text-3xl font-bold tracking-tight">Everything the batch needs, in one place.</h2>
          <div className="mt-10 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f, i) => (
              <div key={f.title} className="animate-rise" style={{ animationDelay: `${i * 60}ms` }} data-testid={`landing-feature-${i}`}>
                <div className="mb-4 grid size-12 place-items-center rounded-md bg-primary text-white"><f.icon className="size-6" /></div>
                <h3 className="text-lg font-bold">{f.title}</h3>
                <p className="mt-1 text-[15px] leading-relaxed text-muted-foreground">{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="mt-auto bg-nav py-5">
        <div className="mx-auto max-w-6xl px-6 text-sm text-white lg:px-10">Made with <span className="text-[#e63946]">&#10084;</span> by an SOS</div>
      </footer>
    </div>
  );
}
