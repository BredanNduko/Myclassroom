import { useState } from 'react';
import { X, User as UserIcon, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiService, errorMessage } from '../services/api';

/** Modal for changing your display name and password. */
export default function AccountSettings({ onClose }: { onClose: () => void }) {
  const { user, updateUser } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const saveName = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setMessage(null);
    try {
      updateUser(await apiService.Auth.updateProfile(name));
      setMessage({ kind: 'ok', text: 'Name updated' });
    } catch (err) { setMessage({ kind: 'error', text: errorMessage(err, 'Could not update name') }); }
    finally { setBusy(false); }
  };

  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (next !== confirm) { setMessage({ kind: 'error', text: 'New passwords do not match' }); return; }
    setBusy(true); setMessage(null);
    try {
      await apiService.Auth.changePassword(current, next);
      setCurrent(''); setNext(''); setConfirm('');
      setMessage({ kind: 'ok', text: 'Password changed' });
    } catch (err) { setMessage({ kind: 'error', text: errorMessage(err, 'Could not change password') }); }
    finally { setBusy(false); }
  };

  const input = 'w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none';

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="bg-white rounded-xl max-w-md w-full p-6 space-y-6 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-semibold text-gray-800">Account</h3>
          <button onClick={onClose} className="p-1 text-gray-400 hover:text-gray-600" aria-label="Close"><X size={20} /></button>
        </div>
        <p className="text-sm text-gray-500">{user?.email} · <span className="capitalize">{user?.role}</span></p>

        {message && (
          <div className={`rounded-lg px-4 py-2 text-sm ${message.kind === 'ok' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>{message.text}</div>
        )}

        <form onSubmit={saveName} className="space-y-3">
          <h4 className="flex items-center gap-2 font-medium text-gray-700"><UserIcon size={16} /> Display name</h4>
          <input required value={name} onChange={(e) => setName(e.target.value)} className={input} />
          <button disabled={busy || !name.trim() || name === user?.name} className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium disabled:opacity-50">Save name</button>
        </form>

        <form onSubmit={savePassword} className="space-y-3 border-t pt-6">
          <h4 className="flex items-center gap-2 font-medium text-gray-700"><Lock size={16} /> Change password</h4>
          <input type="password" required placeholder="Current password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} className={input} />
          <input type="password" required minLength={6} placeholder="New password (min 6 characters)" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} className={input} />
          <input type="password" required placeholder="Confirm new password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={input} />
          <button disabled={busy} className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium disabled:opacity-50">Change password</button>
        </form>
      </div>
    </div>
  );
}
