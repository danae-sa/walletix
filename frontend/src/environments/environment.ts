// Production build (npm run build)
export const environment = {
  production: true,
  // Empty: the published version (GitHub Pages) runs in demo mode, without a backend.
  // When the API is deployed, put its URL here (e.g. 'https://walletix-api.onrender.com').
  apiUrl: '',
  exchangeRatesUrl: 'https://open.er-api.com/v6/latest/PEN',
  // Second third-party API: public holidays in Peru (Nager.Date)
  holidaysUrl: 'https://date.nager.at/api/v3/NextPublicHolidays/PE',
};
