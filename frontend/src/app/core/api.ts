import { environment } from '../../environments/environment';

// True when the request goes to the Walletix API (and not to a third-party service like the exchange rates).
// With apiUrl empty (published version without a backend) the API calls are relative: "/gastos", "/login"...
export function isApiRequest(url: string): boolean {
  const api = environment.apiUrl;
  return api ? url.startsWith(api) : url.startsWith('/');
}

// The part of the URL after the API base, without the query: "/gastos/5"
export function apiPath(url: string): string {
  const path = environment.apiUrl ? url.slice(environment.apiUrl.length) : url;
  return path.split('?')[0].replace(/\/+$/, '') || '/';
}

export const hasApi = environment.apiUrl !== '';
