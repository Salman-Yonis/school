import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm'

const SUPABASE_URL = 'https://jcezrdfqhwaxfgljcwjy.supabase.co'
const SUPABASE_KEY = 'sb_publishable_6rrDzQS6xqjPomiwFWT59g_zgbkA-w8'

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)

export { supabase }
