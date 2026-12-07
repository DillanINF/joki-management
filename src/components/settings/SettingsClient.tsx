"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Database,
  KeyRound,
  Loader2,
  Save,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react";
import { updatePasswordAction } from "@/actions/auth";
import {
  seedInitialCatalogAction,
  updateBusinessSettingsAction,
  uploadProfilePictureAction,
} from "@/actions/settings";
import { useToast } from "@/components/ui/ToastProvider";
import {
  businessSettingsSchema,
  updatePasswordSchema,
} from "@/lib/validators";
import type { BusinessSettings } from "@/types/database";

interface SettingsClientProps {
  ownerEmail: string;
  settings: BusinessSettings;
  subjectsCount: number;
  servicesCount: number;
}

export function SettingsClient({
  ownerEmail,
  settings,
  subjectsCount,
  servicesCount,
}: SettingsClientProps) {
  const router = useRouter();
  const toast = useToast();

  // Business profile state
  const [ownerName, setOwnerName] = useState(settings.owner_name);
  const [businessName, setBusinessName] = useState(settings.business_name);
  const [businessTagline, setBusinessTagline] = useState(
    settings.business_tagline ?? ""
  );
  const [contactEmail, setContactEmail] = useState(
    settings.contact_email ?? ownerEmail
  );
  const [contactPhone, setContactPhone] = useState(
    settings.contact_phone ?? ""
  );
  const [defaultNotes, setDefaultNotes] = useState(
    settings.default_notes ?? ""
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Password change state
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  // Seed initial data
  const [seeding, setSeeding] = useState(false);

  // Profile picture upload
  const [uploadingPicture, setUploadingPicture] = useState(false);
  const [pictureError, setPictureError] = useState<string | null>(null);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileError(null);

    const parsed = businessSettingsSchema.safeParse({
      owner_name: ownerName,
      business_name: businessName,
      business_tagline: businessTagline,
      contact_email: contactEmail,
      contact_phone: contactPhone,
      default_notes: defaultNotes,
    });

    if (!parsed.success) {
      setProfileError(
        parsed.error.issues[0]?.message ?? "Periksa isian profil bisnis."
      );
      return;
    }

    setSavingProfile(true);
    try {
      const res = await updateBusinessSettingsAction(parsed.data);
      if (!res.success) {
        setProfileError(res.error);
        return;
      }
      toast.success("Pengaturan disimpan", "Profil bisnis berhasil diperbarui.");
      router.refresh();
    } catch {
      setProfileError("Gagal menyimpan pengaturan bisnis.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPasswordError(null);

    const parsed = updatePasswordSchema.safeParse({
      password,
      confirmPassword,
    });
    if (!parsed.success) {
      setPasswordError(
        parsed.error.issues[0]?.message ?? "Password baru tidak valid."
      );
      return;
    }

    setSavingPassword(true);
    try {
      const res = await updatePasswordAction(parsed.data);
      if (!res.success) {
        setPasswordError(res.error);
        return;
      }
      setPassword("");
      setConfirmPassword("");
      toast.success("Password diperbarui");
    } catch {
      setPasswordError("Gagal memperbarui password.");
    } finally {
      setSavingPassword(false);
    }
  }

  async function handleSeedCatalog() {
    setSeeding(true);
    try {
      const res = await seedInitialCatalogAction();
      if (!res.success) {
        toast.error("Gagal memuat data awal", res.error);
        return;
      }
      toast.success(
        "Katalog awal disinkronkan",
        "8 mata kuliah & 11 jenis layanan tersedia."
      );
      router.refresh();
    } catch {
      toast.error("Gagal memuat data awal.");
    } finally {
      setSeeding(false);
    }
  }

  async function handleProfilePictureUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setPictureError(null);
    setUploadingPicture(true);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await uploadProfilePictureAction(formData);
      if (!res.success) {
        setPictureError(res.error);
        return;
      }
      toast.success("Foto profil diperbarui");
      router.refresh();
    } catch {
      setPictureError("Gagal mengupload foto profil.");
    } finally {
      setUploadingPicture(false);
    }
  }

  async function handleRemoveProfilePicture() {
    setPictureError(null);
    setUploadingPicture(true);

    try {
      const res = await updateBusinessSettingsAction({
        ...settings,
        profile_picture_url: "null",
      });
      if (!res.success) {
        setPictureError(res.error);
        return;
      }
      toast.success("Foto profil dihapus");
      router.refresh();
    } catch {
      setPictureError("Gagal menghapus foto profil.");
    } finally {
      setUploadingPicture(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#172B4D]">
          Pengaturan
        </h1>
        <p className="mt-0.5 text-xs text-slate-500">
          Kelola profil pemilik, preferensi bisnis, keamanan akun, dan sinkronisasi katalog awal.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Business Settings Form */}
        <section className="lg:col-span-7 rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(23,43,77,0.03)]">
          <h2 className="text-base font-semibold text-[#172B4D]">
            Profil Pemilik &amp; Bisnis
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Informasi ini tampil pada sidebar dashboard dan header laporan PDF/Excel.
          </p>

          {/* Profile Picture Upload */}
          <div className="mt-4 flex items-center gap-4">
            <div className="relative h-20 w-20 shrink-0 rounded-full overflow-hidden border-2 border-[#E5E7EB] bg-[#F7F8FA]">
              {settings.profile_picture_url ? (
                <img
                  src={settings.profile_picture_url}
                  alt="Profile"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-[#172B4D] text-white text-lg font-semibold">
                  {ownerName
                    .split(" ")
                    .slice(0, 2)
                    .map((n) => n[0]?.toUpperCase() ?? "")
                    .join("") || "PB"}
                </div>
              )}
            </div>
            <div className="flex-1 space-y-2">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="profile-picture-upload"
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-medium text-[#172B4D] hover:bg-slate-50 cursor-pointer transition-colors"
                >
                  {uploadingPicture ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  {uploadingPicture ? "Mengupload..." : "Ganti Foto"}
                </label>
                <input
                  id="profile-picture-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleProfilePictureUpload}
                  disabled={uploadingPicture}
                  className="hidden"
                />
                {settings.profile_picture_url && (
                  <button
                    type="button"
                    onClick={handleRemoveProfilePicture}
                    disabled={uploadingPicture}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 text-xs font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-60 transition-colors"
                  >
                    <X className="h-3.5 w-3.5" />
                    Hapus
                  </button>
                )}
              </div>
              <p className="text-[11px] text-slate-500">
                Format: JPG, PNG. Maksimal 2MB. Rasio persegi disarankan.
              </p>
              {pictureError ? (
                <p className="text-[11px] text-rose-600">{pictureError}</p>
              ) : null}
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
            {profileError ? (
              <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{profileError}</span>
              </div>
            ) : null}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="setting-owner"
                  className="block text-xs font-medium text-[#172B4D]"
                >
                  Nama Pemilik <span className="text-rose-500">*</span>
                </label>
                <input
                  id="setting-owner"
                  type="text"
                  required
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm text-[#172B4D] focus:border-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/10"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="setting-business"
                  className="block text-xs font-medium text-[#172B4D]"
                >
                  Nama Bisnis <span className="text-rose-500">*</span>
                </label>
                <input
                  id="setting-business"
                  type="text"
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm text-[#172B4D] focus:border-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/10"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="setting-tagline"
                className="block text-xs font-medium text-[#172B4D]"
              >
                Tagline / Deskripsi Singkat
              </label>
              <input
                id="setting-tagline"
                type="text"
                value={businessTagline}
                onChange={(e) => setBusinessTagline(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm text-[#172B4D] focus:border-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/10"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="setting-email"
                  className="block text-xs font-medium text-[#172B4D]"
                >
                  Email Kontak
                </label>
                <input
                  id="setting-email"
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm text-[#172B4D] focus:border-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/10"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="setting-phone"
                  className="block text-xs font-medium text-[#172B4D]"
                >
                  Nomor WhatsApp / Kontak
                </label>
                <input
                  id="setting-phone"
                  type="text"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                  className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm text-[#172B4D] focus:border-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/10"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="setting-notes"
                className="block text-xs font-medium text-[#172B4D]"
              >
                Catatan Default Transaksi Baru
              </label>
              <textarea
                id="setting-notes"
                rows={2}
                value={defaultNotes}
                onChange={(e) => setDefaultNotes(e.target.value)}
                placeholder="Template catatan opsional yang otomatis terisi saat membuat transaksi baru..."
                className="w-full rounded-lg border border-[#E5E7EB] bg-white p-3 text-sm text-[#172B4D] focus:border-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/10"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#16845B] px-5 text-sm font-medium text-white hover:bg-[#126e4b] disabled:opacity-60 transition-colors"
              >
                {savingProfile ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Simpan Pengaturan
              </button>
            </div>
          </form>
        </section>

        {/* Security & Cloud Sync Column */}
        <div className="lg:col-span-5 space-y-6">
          {/* Password Update */}
          <section className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(23,43,77,0.03)]">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[#172B4D]" />
              <h2 className="text-base font-semibold text-[#172B4D]">
                Keamanan Akun
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Login aktif sebagai <strong className="text-[#172B4D]">{ownerEmail}</strong>.
            </p>

            <form onSubmit={handleChangePassword} className="mt-4 space-y-3">
              {passwordError ? (
                <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{passwordError}</span>
                </div>
              ) : null}

              <div className="space-y-1.5">
                <label
                  htmlFor="setting-new-pw"
                  className="block text-xs font-medium text-[#172B4D]"
                >
                  Password Baru
                </label>
                <input
                  id="setting-new-pw"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 8 karakter"
                  className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm text-[#172B4D] focus:border-[#172B4D] focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="setting-confirm-pw"
                  className="block text-xs font-medium text-[#172B4D]"
                >
                  Konfirmasi Password Baru
                </label>
                <input
                  id="setting-confirm-pw"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi password baru"
                  className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm text-[#172B4D] focus:border-[#172B4D] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={savingPassword}
                className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-[#172B4D] px-4 text-xs font-medium text-white hover:bg-[#10203b] disabled:opacity-60 transition-colors"
              >
                {savingPassword ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : null}
                Perbarui Password
              </button>
            </form>
          </section>

          {/* Cloud Database & Initial Seed Sync */}
          <section className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(23,43,77,0.03)] space-y-3">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-[#16845B]" />
              <h2 className="text-base font-semibold text-[#172B4D]">
                Database Cloud &amp; Katalog Awal
              </h2>
            </div>

            <div className="rounded-lg border border-[#E5E7EB] bg-[#F7F8FA] p-3 text-xs space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Penyimpanan Utama</span>
                <span className="inline-flex items-center gap-1 font-medium text-[#16845B]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Supabase PostgreSQL
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Keamanan Tabel</span>
                <span className="inline-flex items-center gap-1 font-medium text-[#172B4D]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#16845B]" />
                  Row Level Security (RLS)
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Mata Kuliah / Layanan</span>
                <span className="font-medium text-[#172B4D]">
                  {subjectsCount} MK · {servicesCount} Layanan
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              Seluruh data disinkronkan secara real-time ke cloud dan dapat diakses lintas perangkat (laptop &amp; HP). Jika 8 mata kuliah atau 11 layanan awal belum termuat, tekan tombol di bawah.
            </p>

            <button
              type="button"
              disabled={seeding}
              onClick={handleSeedCatalog}
              className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-4 text-xs font-medium text-[#172B4D] hover:bg-slate-50 disabled:opacity-60 transition-colors"
            >
              {seeding ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Database className="h-3.5 w-3.5 text-[#16845B]" />
              )}
              Sinkronkan Katalog Awal
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
