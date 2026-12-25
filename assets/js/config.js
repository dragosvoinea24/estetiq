/*
  Configurație PUBLICĂ ESTETIQ FIT.

  Aici intră doar:
  - URL-ul proiectului Supabase;
  - cheia publishable / anon, destinată browserului și protejată de RLS.

  NU pune niciodată aici cheia secretă, service_role, parole sau tokenuri private.
  Înainte de publicare, înlocuiește placeholderul de mai jos cu cheia publishable
  din Supabase Dashboard → Project Settings → API Keys.
*/
window.ESTETIQ_CONFIG = Object.freeze({
  supabaseUrl: "https://utljkuefjdvdpmmzxnoi.supabase.co",
  supabasePublishableKey: "sb_publishable_dJNniaqWOEVQLDLFms6bDQ_zoaRJqvb",
  siteUrl: "https://estetiq.fit"
});
