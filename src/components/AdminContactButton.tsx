'use client';

import { useEffect, useState } from 'react';
import { MessageCircle, X, Send, CheckCircle2 } from 'lucide-react';

export const CONTACT_STORAGE_KEY = 'ftvision_admin_contact_v1';
export const MESSAGES_STORAGE_KEY = 'ftvision_admin_messages_v1';

export interface ContactSettings {
showContactButton: boolean;
contactLabel: string;
contactUrl: string;
}

export interface VisitorMessage {
id: string;
topic: string;
message: string;
page: string;
createdAt: string;
read: boolean;
}

export const DEFAULT_CONTACT_SETTINGS: ContactSettings = {
showContactButton: true,
contactLabel: 'تواصل مع الأدمن',
contactUrl: '',
};

export function getStoredContactSettings(): ContactSettings {
if (typeof window === 'undefined') return DEFAULT_CONTACT_SETTINGS;
try {
const raw = window.localStorage.getItem(CONTACT_STORAGE_KEY);
if (!raw) return DEFAULT_CONTACT_SETTINGS;
const parsed = JSON.parse(raw);
return {
  showContactButton:
    typeof parsed.showContactButton === 'boolean' ? parsed.showContactButton : true,
  contactLabel:
    typeof parsed.contactLabel === 'string' && parsed.contactLabel.trim()
      ? parsed.contactLabel
      : 'تواصل مع الأدمن',
  contactUrl: typeof parsed.contactUrl === 'string' ? parsed.contactUrl : '',
};
} catch {
return DEFAULT_CONTACT_SETTINGS;
}
}

export function getStoredVisitorMessages(): VisitorMessage[] {
if (typeof window === 'undefined') return [];
try {
const raw = window.localStorage.getItem(MESSAGES_STORAGE_KEY);
if (!raw) return [];
const parsed = JSON.parse(raw);
return Array.isArray(parsed) ? parsed : [];
} catch {
return [];
}
}

export default function AdminContactButton() {
const [settings, setSettings] = useState<ContactSettings>(DEFAULT_CONTACT_SETTINGS);
const [open, setOpen] = useState(false);
const [topic, setTopic] = useState('اقتراح أو استفسار');
const [message, setMessage] = useState('');
const [sent, setSent] = useState(false);

useEffect(() => {
setSettings(getStoredContactSettings());
const sync = () => setSettings(getStoredContactSettings());
window.addEventListener('storage', sync);
window.addEventListener('ftvision-contact-updated', sync);
return () => {
  window.removeEventListener('storage', sync);
  window.removeEventListener('ftvision-contact-updated', sync);
};
}, []);

if (!settings.showContactButton) return null;

const handleTrigger = () => {
if (settings.contactUrl && settings.contactUrl.trim()) {
  window.open(settings.contactUrl.trim(), '_blank', 'noopener,noreferrer');
  return;
}
setOpen(true);
setSent(false);
};

const handleSubmit = (e: React.FormEvent) => {
e.preventDefault();
const trimmed = message.trim();
if (!trimmed) return;

const current = getStoredVisitorMessages();
const entry: VisitorMessage = {
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  topic,
  message: trimmed,
  page: typeof window !== 'undefined' ? window.location.pathname : '/',
  createdAt: new Date().toLocaleString('ar-MA'),
  read: false,
};

window.localStorage.setItem(MESSAGES_STORAGE_KEY, JSON.stringify([entry, ...current]));
window.dispatchEvent(new Event('ftvision-messages-updated'));
setMessage('');
setSent(true);
setTimeout(() => {
  setSent(false);
  setOpen(false);
}, 1100);
};

return (
<>
  <button
    type="button"
    onClick={handleTrigger}
    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-500/15 hover:bg-orange-500 text-orange-300 hover:text-slate-950 border border-orange-500/40 text-xs font-black transition"
  >
    <MessageCircle className="w-3.5 h-3.5" />
    <span>{settings.contactLabel}</span>
  </button>

  {open && (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4" dir="rtl">
      <div className="bg-[#0b1120] border border-slate-800 rounded-2xl max-w-md w-full p-5 space-y-4 text-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="text-sm font-black text-orange-400">{settings.contactLabel}</h3>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="p-1.5 rounded-lg bg-slate-900 text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {sent ? (
          <div className="py-6 text-center text-emerald-400 text-xs font-bold flex items-center justify-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>تم إرسال رسالتك بنجاح!</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">الموضوع</label>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
              >
                <option value="اقتراح أو استفسار">اقتراح أو استفسار</option>
                <option value="إبلاغ عن رابط أو عرض">إبلاغ عن رابط أو عرض</option>
                <option value="ملاحظة تقنية">ملاحظة تقنية</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">الرسالة</label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="اكتب رسالتك هنا..."
                className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-white"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-orange-500 hover:bg-orange-400 text-slate-950 font-black py-2.5 text-xs flex items-center justify-center gap-2 transition"
            >
              <Send className="w-3.5 h-3.5" />
              <span>إرسال</span>
            </button>
          </form>
        )}
      </div>
    </div>
  )}
</>
);
}
