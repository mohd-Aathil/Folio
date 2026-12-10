import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, PenLine, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { Logo } from '../../components/ui/Logo';
import { useAuthStore } from '../../stores/authStore';

function NotebookMockup() {
  return (
    <div className="relative mx-auto w-full max-w-[430px]">
      <div className="absolute -right-3 top-6 h-[92%] w-[94%] rotate-[3.5deg] rounded-sm bg-[#cbbcA8] shadow-page" />
      <div className="absolute -right-1 top-3 h-[94%] w-[96%] rotate-[1.5deg] rounded-sm bg-[#ded1be] shadow-page" />
      <div className="relative rotate-[-1.5deg] overflow-hidden rounded-sm bg-[#6f7a5f] shadow-notebook cover-linen">
        <div className="flex items-center justify-between px-6 pb-2 pt-5">
          <span className="text-[10px] uppercase tracking-[0.28em] text-[#e6ddc8]/80">Folio</span>
          <span className="font-hand text-lg text-[#e6ddc8]/80">no. 07</span>
        </div>
        <div className="mx-6 mb-5 mt-2 rounded-sm bg-[#f7f1e4] px-2 py-2 shadow-soft">
          <div className="paper paper-lined h-[300px] px-6 py-5">
            <p className="font-hand text-[26px] leading-[1.65] text-[#40372f]">
              Sunday, slow light,
              <br />a cup that went cold
              <br />while I wrote this down.
            </p>
            <div className="mt-3 flex items-end gap-3">
              <span className="font-hand text-[22px] text-[#8b7d6e]">— A.</span>
              <span className="text-2xl">🌿</span>
            </div>
            <div className="mt-5 h-px w-2/3 bg-[#c39a88]/40" />
            <p className="mt-3 font-hand text-[19px] leading-[1.7] text-[#6f6357]">
              (draw a small map of the walk)
            </p>
            <svg viewBox="0 0 200 60" className="mt-2 h-14 w-full">
              <path
                d="M8 44 C 34 10, 58 54, 82 30 S 128 6, 152 34 S 184 50, 194 24"
                fill="none"
                stroke="#80664F"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-black/10 px-6 py-3">
          <span className="text-[10px] uppercase tracking-[0.2em] text-[#e6ddc8]/70">Ava’s journal</span>
          <span className="h-2 w-2 rounded-full bg-[#c39a88]" />
        </div>
      </div>
    </div>
  );
}

const FEATURES = [
  {
    icon: PenLine,
    title: 'Write like paper',
    body: 'Handwriting fonts, soft ruled pages and a workspace that stays out of the way.',
  },
  {
    icon: Sparkles,
    title: 'Draw and paste',
    body: 'A pen, a highlighter, photos, stickers and tape on the same page as your words.',
  },
  {
    icon: Users,
    title: 'Share a page of you',
    body: 'Invite someone by username, or let them request access with your notebook ID.',
  },
  {
    icon: ShieldCheck,
    title: 'Private by default',
    body: 'A notebook stays closed until you open it. Roles are checked on the server.',
  },
];

export function LandingPage() {
  const status = useAuthStore((s) => s.status);
  const profile = useAuthStore((s) => s.profile);
  const signedIn = status === 'signedIn' && Boolean(profile);

  return (
    <div className="min-h-dvh bg-ivory">
      <header className="mx-auto flex h-20 max-w-6xl items-center justify-between px-5 sm:px-8">
        <Logo />
        <nav className="flex items-center gap-1 sm:gap-3">
          <a href="#how" className="hidden rounded-full px-3 py-2 text-sm text-muted hover:text-charcoal sm:inline">
            How it works
          </a>
          <a href="#sharing" className="hidden rounded-full px-3 py-2 text-sm text-muted hover:text-charcoal sm:inline">
            Sharing
          </a>
          {signedIn ? (
            <Link
              to="/app"
              className="inline-flex h-10 items-center gap-2 rounded-folio border border-brown/80 bg-brown px-4 text-sm font-medium text-cream hover:bg-[#6f573f]"
            >
              Open my journals <ArrowRight size={15} />
            </Link>
          ) : (
            <>
              <Link to="/login" className="hidden px-3 py-2 text-sm text-charcoal hover:text-brown sm:inline">
                Sign in
              </Link>
              <Link
                to="/signup"
                className="inline-flex h-10 items-center gap-2 rounded-folio border border-brown/80 bg-brown px-4 text-sm font-medium text-cream hover:bg-[#6f573f]"
              >
                Start a journal
              </Link>
            </>
          )}
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-8 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:pb-24 lg:pt-14">
          <div className="animate-fade-rise">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-sand bg-cream px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-rose" /> a digital journal
            </p>
            <h1 className="max-w-xl text-[44px] leading-[1.06] tracking-[-0.02em] text-charcoal sm:text-[58px]">
              Every page holds
              <br />
              a piece of you.
            </h1>
            <p className="mt-5 max-w-md text-[16px] leading-relaxed text-muted">
              Folio is a soft place for your thoughts. Keep a notebook that looks and feels like paper,
              then share it with the people who matter — live, page by page.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to={signedIn ? '/app' : '/signup'}
                className="inline-flex h-12 items-center gap-2 rounded-folio border border-brown/80 bg-brown px-6 text-[15px] font-medium text-cream shadow-soft hover:bg-[#6f573f]"
              >
                {signedIn ? 'Open my journals' : 'Make your first journal'} <ArrowRight size={16} />
              </Link>
              <a
                href="#how"
                className="inline-flex h-12 items-center rounded-folio border border-sand bg-cream px-5 text-[15px] text-charcoal hover:bg-beige/60"
              >
                See how it feels
              </a>
            </div>
            <p className="mt-6 font-hand text-[21px] text-brown/80">
              A softer place to put your thoughts.
            </p>
          </div>
          <NotebookMockup />
        </section>

        <section className="border-y border-sand/70 bg-cream/50">
          <div className="mx-auto grid max-w-6xl gap-8 px-5 py-14 sm:grid-cols-2 sm:px-8 lg:grid-cols-4">
            {FEATURES.map(({ icon: Icon, title, body }) => (
              <div key={title}>
                <Icon size={19} className="text-brown" />
                <h3 className="mt-3 text-lg text-charcoal">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{body}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="how" className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
          <p className="text-[11px] uppercase tracking-[0.2em] text-rose">How it works</p>
          <h2 className="mt-2 max-w-lg text-[34px] leading-tight text-charcoal">
            Three small steps, then a habit that feels good.
          </h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-3">
            {[
              {
                n: '01',
                t: 'Name a notebook',
                b: 'Pick a cover, a paper style and an ID like FOLIO-TRAVEL. The first page is waiting.',
              },
              {
                n: '02',
                t: 'Write and draw',
                b: 'Switch between handwriting and ink. Add a photo, a sticker, a line of graphite.',
              },
              {
                n: '03',
                t: 'Turn the page',
                b: 'Everything saves as you go. Read it back like a real book, or invite someone in.',
              },
            ].map((step) => (
              <article key={step.n} className="rounded-2xl border border-sand bg-cream p-6 shadow-soft">
                <span className="font-hand text-[26px] text-rose">{step.n}</span>
                <h3 className="mt-1 text-lg text-charcoal">{step.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{step.b}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="sharing" className="border-y border-sand/70 bg-[#efe6d8]/60">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:px-8 lg:grid-cols-2 lg:py-20">
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-rose">Sharing</p>
              <h2 className="mt-2 text-[32px] leading-tight text-charcoal">
                An ID is a doorbell, not a key.
              </h2>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-muted">
                Every notebook has a public ID. Knowing it lets someone ask to come in — the owner
                decides. Choose invite-only, or let people request the page and approve them one by
                one.
              </p>
              <ul className="mt-6 space-y-3 text-sm text-charcoal">
                {[
                  'Owner controls covers, sharing and members.',
                  'Editors write and draw. Viewers only read.',
                  'Roles are enforced on the server, not just hidden in the UI.',
                  'Revoke anyone at any moment; the page closes immediately.',
                ].map((item) => (
                  <li key={item} className="flex gap-3">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-brown" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-sand bg-cream p-6 shadow-soft">
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-[0.18em] text-muted">Notebook ID</span>
                <span className="rounded-full bg-beige px-2 py-0.5 text-[10px] uppercase tracking-wider text-brown">
                  folio
                </span>
              </div>
              <p className="mt-3 font-mono text-xl tracking-[0.18em] text-charcoal">FOLIO-SUNDAYS</p>
              <div className="mt-5 space-y-2">
                {[
                  { name: 'Ava Bennett', role: 'Owner', tone: 'bg-brown/10 text-brown' },
                  { name: 'Theo Marsh', role: 'Editor', tone: 'bg-sage/15 text-sage' },
                  { name: 'Iris Chen', role: 'Viewer', tone: 'bg-beige text-muted' },
                ].map((member) => (
                  <div
                    key={member.name}
                    className="flex items-center justify-between rounded-folio border border-sand/70 bg-ivory/60 px-3 py-2"
                  >
                    <span className="text-sm text-charcoal">{member.name}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] uppercase tracking-wider ${member.tone}`}>
                      {member.role}
                    </span>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-xs leading-relaxed text-muted">
                Private notebooks are not indexed. Requests are logged, and can be revoked.
              </p>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-5 py-20 text-center sm:px-8">
          <BookOpen size={22} className="mx-auto text-brown" />
          <h2 className="mt-4 text-[34px] leading-tight text-charcoal">
            Start with one page. It can be short.
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted">
            You do not need a plan. Write the weather, a worry, a small win. Folio keeps it warm for
            you.
          </p>
          <div className="mt-7 flex justify-center">
            <Link
              to={signedIn ? '/app' : '/signup'}
              className="inline-flex h-12 items-center gap-2 rounded-folio border border-brown/80 bg-brown px-6 text-[15px] font-medium text-cream shadow-soft hover:bg-[#6f573f]"
            >
              {signedIn ? 'Open my journals' : 'Make your first journal'} <ArrowRight size={16} />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-sand/80 bg-cream/60">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <Logo />
          <p className="text-xs leading-relaxed text-muted">
            Folio — Every page holds a piece of you. Built with your privacy in mind.
          </p>
        </div>
      </footer>
    </div>
  );
}
