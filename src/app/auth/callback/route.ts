import { NextRequest, NextResponse } from 'next/server';
import { getSharedAuthClient } from '@/lib/supabase-auth';

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');

  if (code) {
    const supabase = getSharedAuthClient();
    await supabase.auth.exchangeCodeForSession(code);
  }

  // Redirect to rituals page after auth
  const redirectUrl = process.env.NEXT_PUBLIC_APP_URL || requestUrl.origin;
  return NextResponse.redirect(`${redirectUrl}/rituals`);
}
