const SUPABASE_URL = "https://aspemwgxtjjeyxgqnbdq.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_AUud1LH1vBP09fdToAngxA_NVY44QWc";

import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});
