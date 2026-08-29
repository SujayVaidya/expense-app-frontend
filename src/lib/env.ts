import { z } from 'zod';

const envSchema = z.object({
  VITE_API_URL: z.string().url(),
  VITE_SUPABASE_URL: z.string().url(),
  VITE_SUPABASE_ANON_KEY: z.string().min(1),
});

const parsed = envSchema.safeParse(import.meta.env);

if (!parsed.success) {
  // Fail fast with a readable message instead of undefined-URL fetch errors deep in the app.
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  throw new Error(
    'Missing/invalid environment variables. Copy .env.example to .env and fill in the values.',
  );
}

export const env = parsed.data;
