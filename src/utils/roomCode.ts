import type { MemberRole } from '../types/casasync';

const ROOM_STORAGE_KEY = 'casasync:active-room';
const ROLE_STORAGE_KEY = 'casasync:active-role';

export function generateRoomCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i += 1) {
    suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `CASA-${suffix}`;
}

export function normalizeRoomCode(raw: string): string {
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (!cleaned) return '';
  if (cleaned.startsWith('CASA-')) return cleaned;
  return cleaned.length <= 6 ? `CASA-${cleaned}` : cleaned;
}

export function resolveInitialSession(): { roomCode: string; role: MemberRole } {
  const params = new URLSearchParams(window.location.search);
  const urlRoom = params.get('room');
  const urlRole = params.get('role');

  let roomCode = urlRoom ? normalizeRoomCode(urlRoom) : '';
  if (!roomCode) {
    roomCode = localStorage.getItem(ROOM_STORAGE_KEY) || generateRoomCode();
  }
  localStorage.setItem(ROOM_STORAGE_KEY, roomCode);

  let role: MemberRole = 'me';
  if (urlRole === 'partner' || urlRole === 'me') {
    role = urlRole;
    // Save per-tab sessionStorage so two tabs in the same browser can keep different active roles
    sessionStorage.setItem(ROLE_STORAGE_KEY, role);
  } else {
    const tabRole = sessionStorage.getItem(ROLE_STORAGE_KEY);
    if (tabRole === 'partner' || tabRole === 'me') {
      role = tabRole;
    } else {
      const savedRole = localStorage.getItem(ROLE_STORAGE_KEY);
      if (savedRole === 'partner' || savedRole === 'me') {
        role = savedRole;
      }
      sessionStorage.setItem(ROLE_STORAGE_KEY, role);
    }
  }

  // Keep URL clean & shareable with the active room
  syncUrlWithRoom(roomCode);

  return { roomCode, role };
}

export function persistActiveRoom(roomCode: string): void {
  localStorage.setItem(ROOM_STORAGE_KEY, roomCode);
  syncUrlWithRoom(roomCode);
}

export function persistActiveRole(role: MemberRole): void {
  sessionStorage.setItem(ROLE_STORAGE_KEY, role);
  localStorage.setItem(ROLE_STORAGE_KEY, role);
}

export function buildInviteUrl(roomCode: string, role: MemberRole = 'partner'): string {
  const url = new URL(window.location.href);
  url.searchParams.set('room', roomCode);
  url.searchParams.set('role', role);
  return url.toString();
}

function syncUrlWithRoom(roomCode: string): void {
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.get('room') !== roomCode) {
      url.searchParams.set('room', roomCode);
      window.history.replaceState({}, '', url.toString());
    }
  } catch {
    // Ignore history API restrictions in non-browser environments
  }
}
