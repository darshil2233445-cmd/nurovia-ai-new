import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, User, Mail, Calendar, LogOut, Trash2, ShieldAlert, Check, RefreshCw, AlertCircle } from "lucide-react";

interface UserProfile {
  email: string;
  name: string;
  photoUrl?: string;
  createdAt?: string;
}

interface UserProfileModalProps {
  user: UserProfile;
  onClose: () => void;
  onUpdateProfile: (updated: Partial<UserProfile>) => Promise<boolean>;
  onSignOut: () => void;
  onDeleteAccount: () => Promise<boolean>;
}

export default function UserProfileModal({
  user,
  onClose,
  onUpdateProfile,
  onSignOut,
  onDeleteAccount,
}: UserProfileModalProps) {
  const [name, setName] = useState(user.name);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  
  // Danger zone flags for deleting account
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);
  const [deleteConfirmationEmail, setDeleteConfirmationEmail] = useState("");

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Name cannot be empty.");
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const ok = await onUpdateProfile({ name: name.trim() });
      if (ok) {
        setSuccess(true);
        setTimeout(() => setSuccess(false), 3000);
      } else {
        throw new Error("Failed to update name.");
      }
    } catch (err: any) {
      setError(err.message || "Could not save changes.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (deleteConfirmationEmail.toLowerCase().trim() !== user.email.toLowerCase().trim()) {
      setError("Email address does not match.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const ok = await onDeleteAccount();
      if (!ok) {
        throw new Error("Failed to delete account. Please try again.");
      }
      onSignOut(); // Sign out user locally
    } catch (err: any) {
      setError(err.message || "Failed to delete account.");
      setLoading(false);
    }
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "N/A";
    try {
      return new Date(dateStr).toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md overflow-y-auto selection:bg-blue-500/20">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
        className="relative w-full max-w-md bg-white border border-slate-200 rounded-3xl shadow-2xl p-6 sm:p-8 overflow-hidden text-slate-800"
        id="user-profile-modal-container"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-6">
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-6 bg-blue-600 rounded-full" />
            <h2 className="text-xl font-display font-extrabold text-slate-950">Your Profile</h2>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 hover:bg-slate-100 p-2 rounded-xl transition-all cursor-pointer"
            id="profile-modal-close"
          >
            <X size={18} />
          </button>
        </div>

        <AnimatePresence mode="wait">
          {!showConfirmDelete ? (
            <motion.div
              key="main-profile"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              {/* Profile Avatar and Info */}
              <div className="flex items-center gap-4 bg-slate-50 border border-slate-100 p-4 rounded-2xl">
                <img
                  src={user.photoUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(user.name)}`}
                  alt={user.name}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-xl shadow-inner border border-slate-200"
                />
                <div>
                  <h3 className="font-display font-bold text-slate-900 leading-none">{user.name}</h3>
                  <p className="text-xs text-slate-500 font-medium mt-1.5 flex items-center gap-1">
                    <Mail size={12} className="text-slate-400" />
                    <span>{user.email}</span>
                  </p>
                  <p className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
                    <Calendar size={12} className="text-slate-400" />
                    <span>Member since {formatDate(user.createdAt)}</span>
                  </p>
                </div>
              </div>

              {error && (
                <div className="flex items-start gap-2 bg-red-50 border border-red-100 text-red-600 p-3 rounded-xl text-xs">
                  <AlertCircle size={15} className="shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-100 text-emerald-600 p-3 rounded-xl text-xs">
                  <Check size={15} className="shrink-0" />
                  <span>Profile updated successfully!</span>
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleSave} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">Display Name</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <User size={15} />
                    </div>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your display name"
                      className="block w-full pl-10 pr-4 py-2.5 border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 rounded-xl text-slate-800 placeholder-slate-400 text-sm focus:outline-hidden transition-all bg-white"
                      disabled={loading}
                    />
                  </div>
                </div>

                <div className="flex gap-3 pt-2 border-t border-slate-100">
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50 text-white font-bold py-2.5 px-4 rounded-xl text-xs shadow-sm transition-all cursor-pointer"
                  >
                    {loading ? (
                      <RefreshCw size={13} className="animate-spin" />
                    ) : (
                      <Check size={13} />
                    )}
                    <span>Save Changes</span>
                  </button>

                  <button
                    type="button"
                    onClick={onSignOut}
                    className="flex items-center justify-center gap-2 bg-slate-50 border border-slate-200 hover:bg-slate-100 hover:text-slate-800 text-slate-600 font-bold py-2.5 px-4 rounded-xl text-xs transition-all cursor-pointer"
                    id="profile-signout-btn"
                  >
                    <LogOut size={13} />
                    <span>Sign Out</span>
                  </button>
                </div>
              </form>

              {/* Danger Zone */}
              <div className="pt-4 border-t border-slate-100">
                <div className="bg-red-50/50 border border-red-100/50 rounded-2xl p-4 flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-red-700">Delete Account</h4>
                    <p className="text-[10px] text-slate-500 leading-normal mt-0.5">Permanently erase your account, history, notes, and chats.</p>
                  </div>
                  <button
                    onClick={() => {
                      setShowConfirmDelete(true);
                      setError(null);
                    }}
                    className="bg-white border border-red-200 hover:bg-red-50 text-red-600 font-bold py-1.5 px-3 rounded-lg text-[10px] transition-all cursor-pointer"
                    id="profile-delete-account-trigger"
                  >
                    <Trash2 size={12} className="inline mr-1" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="confirm-delete"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-4"
              id="confirm-delete-panel"
            >
              <div className="flex items-start gap-3 bg-red-50 border border-red-100 p-4 rounded-2xl">
                <ShieldAlert className="text-red-600 shrink-0 mt-0.5" size={18} />
                <div>
                  <h3 className="font-display font-bold text-red-800 text-sm">Permanent Action</h3>
                  <p className="text-[11px] text-red-700/80 leading-relaxed mt-1">
                    This will delete your account and remove all synced data (chat history, settings, formula sheets, revision sheets). This cannot be undone.
                  </p>
                </div>
              </div>

              {error && (
                <div className="flex items-start gap-2 bg-red-50 border border-red-100 text-red-600 p-3 rounded-xl text-xs">
                  <AlertCircle size={15} className="shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-3">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  Type <span className="text-slate-800 font-mono font-bold">{user.email}</span> to confirm
                </label>
                <input
                  type="text"
                  required
                  value={deleteConfirmationEmail}
                  onChange={(e) => setDeleteConfirmationEmail(e.target.value)}
                  placeholder="Type your email address"
                  className="block w-full px-3.5 py-2.5 border border-red-200 focus:border-red-500 focus:ring-1 focus:ring-red-500/20 rounded-xl text-slate-800 text-sm focus:outline-hidden transition-all bg-white font-mono"
                  disabled={loading}
                />
              </div>

              <div className="flex gap-3 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={loading || deleteConfirmationEmail.toLowerCase().trim() !== user.email.toLowerCase().trim()}
                  className="flex-1 flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 active:bg-red-800 disabled:opacity-40 text-white font-bold py-2.5 px-4 rounded-xl text-xs shadow-sm transition-all cursor-pointer"
                  id="profile-confirm-delete-btn"
                >
                  {loading ? (
                    <RefreshCw size={13} className="animate-spin" />
                  ) : (
                    <Trash2 size={13} />
                  )}
                  <span>Permanently Delete Account</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowConfirmDelete(false);
                    setDeleteConfirmationEmail("");
                    setError(null);
                  }}
                  className="flex items-center justify-center bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-600 font-bold py-2.5 px-4 rounded-xl text-xs transition-all cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
