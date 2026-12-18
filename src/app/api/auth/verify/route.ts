import { NextResponse } from 'next/server';
import { APP_CONFIG } from '@/lib/config';

export async function POST(request: Request) {
  try {
    let body: { code?: unknown };
    try {
      body = (await request.json()) as { code?: unknown };
    } catch {
      return NextResponse.json({ error: 'Malformed JSON payload.' }, { status: 400 });
    }

    const { code } = body;
    if (!code || typeof code !== 'string' || !code.trim()) {
      return NextResponse.json({ error: 'Password is required' }, { status: 400 });
    }

    const trimmedCode = code.trim();

    // Only @1234 opens the Beauty Website; all other passwords (including @2021) are rejected
    if (trimmedCode === APP_CONFIG.disguiseCode) {
      return NextResponse.json({
        success: true,
        isDisguise: true,
      });
    }

    return NextResponse.json(
      { error: 'Invalid password' },
      { status: 401 }
    );
  } catch {
    return NextResponse.json(
      { error: 'Invalid password' },
      { status: 401 }
    );
  }
}
