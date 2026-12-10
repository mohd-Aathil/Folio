import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { BookOpen, LogOut, User } from 'lucide-react';
import { Logo } from '../ui/Logo';
import { Avatar } from '../ui/Avatar';
import { useAuthStore } from '../../stores/authStore';
import { logout } from '../../services/auth';
import { cn } from '../../utils/cn';

export function AppShell() {
  const profile = useAuthStore((s) => s.profile);
  const navigate = useNavigate();

  return (
    <div className="min-h-dvh bg-ivory">
      <header className="sticky top-0 z-30 border-b border-sand/80 bg-ivory/90 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Logo to="/app" />
            <nav className="hidden items-center gap-1 sm:flex">
              <NavLink
                to="/app"
                end
                className={({ isActive }) =>
                  cn(
                    'rounded-full px-3 py-1.5 text-sm transition-colors',
                    isActive ? 'bg-beige text-charcoal' : 'text-muted hover:text-charcoal',
                  )
                }
              >
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen size={15} /> Journals
                </span>
              </NavLink>
              <NavLink
                to="/app/profile"
                className={({ isActive }) =>
                  cn(
                    'rounded-full px-3 py-1.5 text-sm transition-colors',
                    isActive ? 'bg-beige text-charcoal' : 'text-muted hover:text-charcoal',
                  )
                }
              >
                <span className="inline-flex items-center gap-1.5">
                  <User size={15} /> You
                </span>
              </NavLink>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('/app/profile')}
              className="flex items-center gap-2 rounded-full border border-transparent py-1 pl-1 pr-3 transition-colors hover:border-sand hover:bg-cream"
              aria-label="Open your profile"
            >
              <Avatar name={profile?.displayName ?? 'Reader'} src={profile?.avatarUrl} size={30} />
              <span className="hidden text-sm text-charcoal sm:inline">{profile?.displayName}</span>
            </button>
            <button
              onClick={async () => {
                await logout();
                navigate('/');
              }}
              className="rounded-full p-2 text-muted transition-colors hover:bg-beige hover:text-charcoal"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </header>

      <main className="relative">
        <Outlet />
      </main>
    </div>
  );
}
