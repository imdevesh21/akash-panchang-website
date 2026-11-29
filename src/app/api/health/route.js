import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: 'akash-panchang-nextjs-api',
    timestamp: new Date().toISOString(),
  });
}
