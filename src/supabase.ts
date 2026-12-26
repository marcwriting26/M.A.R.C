import { createClient } from '@supabase/supabase-js';
// Read the incoming action before the SDK consumes and removes the URL fragment.
const initialParams = new URLSearchParams(window.location.hash.slice(1));
const initialQuery = new URLSearchParams(window.location.search);
export const incoming = { type: initialParams.get('type'), token: initialParams.get('access_token'), error: Boolean(initialParams.get('error') || initialParams.get('error_code') || initialQuery.get('error') || initialQuery.get('error_code')) };
// Only a public, RLS-scoped publishable key is embedded; never a service-role key.
export const supabase = createClient("https://jcldtlprgjxwmggesmmg.supabase.co", "sb_publishable_HA10jHogbo8y9esg6tNm1Q_z4RKdi5b", {auth:{flowType:'implicit',detectSessionInUrl:true,persistSession:true,autoRefreshToken:true}});
