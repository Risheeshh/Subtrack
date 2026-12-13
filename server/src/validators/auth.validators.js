import { z } from 'zod';

const emailSchema = z.string().trim().email().max(254).toLowerCase();
const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .refine(
    (password) => Buffer.byteLength(password, 'utf8') <= 72,
    'Password must be at most 72 bytes',
  );

export const registerSchema = z.object({
  name: z.string().trim().min(1).max(80),
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1),
});

export const googleSignInSchema = z
  .object({
    credential: z.string().min(1).max(8192),
  })
  .strict();
