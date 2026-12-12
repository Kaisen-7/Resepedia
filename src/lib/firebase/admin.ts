import { initializeApp, getApps, cert, App } from 'firebase-admin/app';
import { getFirestore, Firestore } from 'firebase-admin/firestore';
import { getAuth, Auth } from 'firebase-admin/auth';
import fs from 'fs';
import path from 'path';

const projectId =
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
  process.env.FIREBASE_PROJECT_ID ||
  'resepedia-d0a52';

const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
let privateKey = process.env.FIREBASE_PRIVATE_KEY;
if (privateKey) {
  privateKey = privateKey.trim();
  if (
    (privateKey.startsWith('"') && privateKey.endsWith('"')) ||
    (privateKey.startsWith("'") && privateKey.endsWith("'"))
  ) {
    privateKey = privateKey.slice(1, -1);
  }
  privateKey = privateKey.replace(/\\n/g, '\n');
}

const serviceAccountFile = path.join(process.cwd(), 'firebase-service-account.json');

export const hasAdminCredentials: boolean = Boolean(
  (typeof fs !== 'undefined' && fs.existsSync && fs.existsSync(serviceAccountFile)) ||
  (clientEmail && privateKey)
);

let adminApp: App | undefined;

if (hasAdminCredentials) {
  if (!getApps().length) {
    if (typeof fs !== 'undefined' && fs.existsSync && fs.existsSync(serviceAccountFile)) {
      try {
        const sa = JSON.parse(fs.readFileSync(serviceAccountFile, 'utf-8'));
        adminApp = initializeApp({
          credential: cert(sa),
          projectId: sa.project_id || projectId,
        });
      } catch (e) {
        console.error('[Resepedia Admin] Failed to parse service account file:', e);
      }
    } else if (clientEmail && privateKey) {
      try {
        adminApp = initializeApp({
          credential: cert({
            projectId,
            clientEmail,
            privateKey,
          }),
        });
      } catch (e) {
        console.error('[Resepedia Admin] Failed to initialize Firebase Admin with cert:', e);
      }
    }
  } else {
    adminApp = getApps()[0];
  }
}

let adminDbInstance: Firestore | null = null;
if (hasAdminCredentials && adminApp) {
  try {
    adminDbInstance = getFirestore(adminApp);
  } catch (err) {
    console.error('[Resepedia Admin] Failed to get Firestore instance:', err);
    adminDbInstance = null;
  }
}

export const adminDb: Firestore = adminDbInstance as Firestore;

/**
 * Firebase Admin Auth — hanya tersedia bila kredensial admin terkonfigurasi.
 * Dipakai halaman admin untuk memverifikasi ID token (verifyIdToken), bukan
 * untuk mempercayai uid/email yang dikirim client apa adanya.
 */
let adminAuthInstance: Auth | null = null;
if (hasAdminCredentials && adminApp) {
  try {
    adminAuthInstance = getAuth(adminApp);
  } catch (err) {
    console.error('[Resepedia Admin] Failed to get Admin Auth instance:', err);
    adminAuthInstance = null;
  }
}

export const adminAuth: Auth | null = adminAuthInstance;

/**
 * Daftar email admin dari env server `ADMIN_EMAILS` (comma-separated).
 * Contoh: ADMIN_EMAILS=admin@contoh.id,owner@contoh.id
 * Jangan hardcode email siapapun di kode — email admin diisi Master di
 * .env.local (lokal) dan di Vercel Env Vars (produksi). Lihat docs/ADMIN.md.
 * Gate utama admin adalah daftar ini + verifyIdToken, bukan field `role`
 * di dokumen user (field itu hanya pelengkap untuk masa depan).
 */
export function getAdminEmails(): string[] {
  const raw = process.env.ADMIN_EMAILS || '';
  return raw
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return getAdminEmails().includes(email.trim().toLowerCase());
}

export default adminApp;
