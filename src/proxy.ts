import { NextResponse, type NextRequest } from 'next/server';
import { LANG_COOKIE, langOfCountry } from '@/lib/i18n/langs';

/** The pages are static, the same for everyone. The language that suits the visitor's country travels next to them, in a cookie. */
export function proxy(request: NextRequest) {
  const lang = langOfCountry(request.headers.get('x-vercel-ip-country')), response = NextResponse.next();
  if (request.cookies.get(LANG_COOKIE)?.value !== lang) response.cookies.set(LANG_COOKIE, lang, { path: '/', sameSite: 'lax', secure: request.nextUrl.protocol === 'https:' });
  return response;
}

// the pages only: neither the API, nor the site's code, nor the files (they have a dot in their name)
export const config = { matcher: '/((?!api/|_next/|.*\\.).*)' };
