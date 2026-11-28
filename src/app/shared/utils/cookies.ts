export function getCookie(name: string): string | null {
  const cname = name + '=';
  const ca = document.cookie.split(';');

  for (const item of ca) {
    const cookie = item.trim();

    if (cookie.startsWith(cname)) {
      return cookie.slice(cname.length);
    }
  }

  return null;
}
