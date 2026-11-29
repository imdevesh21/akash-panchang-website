import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { SESSION_COOKIE, SUBSCRIBERS_FILE, readJson, verifySession } from '../../../../lib/serverStore.js';

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  const session = verifySession(token);
  if (!session) {
    return NextResponse.json({ ok: true, authenticated: false, user: null });
  }

  const list = await readJson(SUBSCRIBERS_FILE, []);
  const record = list.find(
    (s) => (session.uid && s.uid === session.uid) || (session.phone && s.phone === `+91${session.phone}`)
  );

  const user = {
    uid: record?.uid || session.uid || '',
    email: record?.email || session.email || '',
    name: record?.name ?? session.name ?? '',
    photoURL: record?.photoURL || session.photoURL || '',
    phone: session.phone || '',
    city: record?.cityIndex ?? session.city ?? 0,
    provider: record?.uid || session.uid ? 'firebase' : 'phone',
  };

  return NextResponse.json({ ok: true, authenticated: true, user });
}
