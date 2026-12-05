# Gold Star Awards

Year-end team awards: nominate, vote anonymously, reveal winners on a big screen, print certificates.
Stack: static front end (public/) + one Vercel function (api/[...path].js -> lib/handler.js) + Supabase. No npm dependencies.

## Deploy
1. Supabase: create a project, run supabase.sql in the SQL Editor, copy the Project URL and the service_role key.
2. Vercel: import this repo (Framework: Other). Add environment variables SUPABASE_URL, SUPABASE_SERVICE_KEY and optionally ANTHROPIC_API_KEY. Deploy.
