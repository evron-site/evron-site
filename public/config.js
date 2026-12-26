/* EVRON test / deployment settings.
 * Supabase URL + publishable key are public client configuration, NOT admin secrets.
 * Never place a service_role key or email/Telegram secret in this file.
 */
window.EVRON_CONFIG = {
  BACKEND_ENABLED: false,       // Keep backend disabled until live Supabase order flow is verified.
  TEST_MODE: true,              // Cart and demo order flow remain available; no real payment is collected.
  SUPABASE_URL: "",
  SUPABASE_ANON_KEY: "",
  BRAND: "EVRON",
  PRODUCT: {
    id: "evron-night-hawk",
    name: "EVRON NIGHT HAWK",
    price: 6999,                 // NIGHT HAWK satış fiyatı (TL).
    shippingFee: 0,
    packagingCost: 0
  },
  BANK_TRANSFER: {
    bankName: "",
    accountHolder: "",
    iban: ""                     // Add your real IBAN only when you are ready to accept payments.
  }
};
