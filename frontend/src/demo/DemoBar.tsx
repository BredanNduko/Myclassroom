import { useAuth } from '../context/AuthContext';
import { DEMO_KEY } from './storage';

export default function DemoBar() {
  const { user, logout } = useAuth();
  const reset = () => {
    localStorage.removeItem(DEMO_KEY);
    localStorage.removeItem('token');
    window.location.hash = '#/';
    window.location.reload();
  };
  return (
    <>
      {/* Leaves room at the end of the page, so the bar never covers the last buttons. */}
      <div className="h-24 sm:h-16" aria-hidden="true" />
      <div className="fixed bottom-3 left-3 z-40 flex flex-wrap items-center gap-x-4 gap-y-1 max-w-[calc(100vw-24px)] rounded-xl bg-gray-900 px-4 py-2 text-sm text-white shadow-lg">
        <span>Demo. Everything stays in this browser.</span>
        {user && <button type="button" onClick={logout} className="font-semibold underline underline-offset-2">Switch role</button>}
        <button type="button" onClick={reset} className="font-semibold underline underline-offset-2">Start over</button>
      </div>
    </>
  );
}
