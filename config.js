// Supabase's anon key is designed for browser use. Database row-level security
// (see setup.sql) must stay enabled. Never put a service_role key here.
window.INSHOT_CONFIG = {
  supabaseUrl: "https://gelscbwcvmnbgkpmmmll.supabase.co",
  supabaseAnonKey: "sb_publishable_1G9MAJmz18p00cHIAZJgfQ_H1oa43iH",
  adminEmail: "shivanandsharma189@gmail.com",
  // Set true only after setup.sql has been applied to this Supabase project.
  databaseReady: false
};
