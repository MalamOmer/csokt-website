// Shared settings and validation for the membership registration API.
import { timingSafeEqual } from 'node:crypto';

export const ACCESS = 'private'; // the Blob store must be created as Private
export const MAX_FILE = 5 * 1024 * 1024;
export const FILE_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
export const REG_TYPES = ['CAC', 'State', 'LGA', 'Others'];
export const AREAS = [
  'Budget, governance and accountability',
  'Health',
  'Education',
  'Gender and social inclusion',
  'Women and children',
  'Persons with disabilities',
  'Youth development',
  'Livelihoods and entrepreneurship',
  'Agriculture and food security',
  'Peace and security',
  'Human rights and legal aid',
  'Environment and climate',
  'Water, sanitation and hygiene',
  'Humanitarian and IDP support',
  'Media and civic education',
  'Other'
];

export function storeReady() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

// Returns { data } or { errors } for a submitted registration.
export function validate(b) {
  const e = {};
  const d = {
    organisation: str(b.organisation, 200),
    registrationDate: str(b.registrationDate, 10),
    registrationType: str(b.registrationType, 20),
    registrationTypeOther: str(b.registrationTypeOther, 120),
    officeAddress: str(b.officeAddress, 400),
    areas: Array.isArray(b.areas) ? b.areas.map(a => str(a, 80)).filter(Boolean) : [],
    areaOther: str(b.areaOther, 120),
    leaderName: str(b.leaderName, 120),
    leaderDesignation: str(b.leaderDesignation, 120),
    contactName: str(b.contactName, 120),
    phone: str(b.phone, 30),
    email: str(b.email, 160).toLowerCase(),
    hasBoard: str(b.hasBoard, 3),
    certificatePath: str(b.certificatePath, 300),
    certificateName: str(b.certificateName, 200)
  };
  if (!d.organisation) e.organisation = 'Enter the name of the organisation.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.registrationDate) || isNaN(Date.parse(d.registrationDate)) || Date.parse(d.registrationDate) > Date.now() + 864e5)
    e.registrationDate = 'Enter a valid registration date, not in the future.';
  if (!REG_TYPES.includes(d.registrationType)) e.registrationType = 'Choose a registration type.';
  if (d.registrationType === 'Others' && !d.registrationTypeOther) e.registrationTypeOther = 'Say how the organisation is registered.';
  if (!d.officeAddress) e.officeAddress = 'Enter the office address.';
  d.areas = [...new Set(d.areas)].filter(a => AREAS.includes(a));
  if (!d.areas.length) e.areas = 'Choose at least one area of operation.';
  if (d.areas.length > 5) e.areas = 'Choose no more than five areas of operation.';
  if (d.areas.includes('Other') && !d.areaOther) e.areaOther = 'Describe the other area of operation.';
  if (!d.leaderName) e.leaderName = 'Enter the name of the organisation leader.';
  if (!d.leaderDesignation) e.leaderDesignation = "Enter the leader's designation.";
  if (!/^\+?[0-9 ()-]{7,20}$/.test(d.phone) || d.phone.replace(/\D/g, '').length < 10) e.phone = 'Enter a valid phone number.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) e.email = 'Enter a valid email address.';
  if (!['Yes', 'No'].includes(d.hasBoard)) e.hasBoard = 'Say whether the organisation has a Board of Trustees.';
  if (!d.certificatePath.startsWith('certificates/')) e.certificate = 'Upload the registration certificate.';
  return Object.keys(e).length ? { errors: e } : { data: d };
}

export function adminOk(key) {
  const want = process.env.ADMIN_KEY || '';
  if (!want || typeof key !== 'string') return false;
  const a = Buffer.from(key), b = Buffer.from(want);
  return a.length === b.length && timingSafeEqual(a, b);
}

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
