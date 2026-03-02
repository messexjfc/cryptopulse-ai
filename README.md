# CryptoPulse AI

AI-Powered Trading Analysis Platform built with React, Vite, Tailwind CSS, and Supabase.

## Local Development

```bash
npm install
npm run dev
```

## Supabase Setup

Before the app will work, you need to complete the following steps to set up your Supabase backend.

### 1. Create a Supabase Project

- Go to [supabase.com](https://supabase.com) and create a new project
- Note your **Project URL** and **Anon Key** from Settings > API

### 2. Update Environment Variables

Update the `.env` file in the project root with your real values:

```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

### 3. Run the Database Migration

In the Supabase Dashboard:

1. Go to **SQL Editor**
2. Paste the contents of `supabase/migrations/001_initial_schema.sql`
3. Run the query

This creates:
- 4 tables: `analyses`, `stock_analyses`, `trading_recommendations`, `trade_results`
- Row Level Security (RLS) policies so users can only access their own data
- Indexes for performance
- A `chart-images` storage bucket for uploaded chart screenshots

### 4. Deploy the Edge Function

Install the Supabase CLI if you haven't already:

```bash
npm install -g supabase
```

Link your project and deploy:

```bash
supabase login
supabase link --project-ref your-project-ref
supabase functions deploy invoke-llm
```

Your project ref is the subdomain in your Supabase URL (e.g., `abcdefghijk` from `https://abcdefghijk.supabase.co`).

### 5. Set Edge Function Secrets

The `invoke-llm` Edge Function needs API keys set as secrets:

```bash
# Required - powers the AI analysis
supabase secrets set ANTHROPIC_API_KEY=sk-ant-your-key-here

# Optional - enables "add context from internet" feature (Brave Search API)
supabase secrets set SEARCH_API_KEY=your-brave-search-key-here
```

- Get an Anthropic API key at [console.anthropic.com](https://console.anthropic.com)
- Get a Brave Search API key at [brave.com/search/api](https://brave.com/search/api/) (optional)

### 6. Configure Storage Bucket (if not created by migration)

The migration SQL should create the `chart-images` bucket automatically. If it doesn't:

1. Go to **Storage** in the Supabase Dashboard
2. Create a new bucket called `chart-images`
3. Set it to **Public**
4. Add RLS policies:
   - Allow authenticated users to upload to their own folder (`{user_id}/*`)
   - Allow public read access for all files

### 7. Enable Auth

1. Go to **Authentication > Providers** in the Supabase Dashboard
2. Ensure **Email** provider is enabled
3. Create your first user account through the app's Sign Up page
