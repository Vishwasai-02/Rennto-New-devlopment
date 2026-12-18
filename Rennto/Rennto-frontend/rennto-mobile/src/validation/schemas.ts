import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const phoneSchema = z.string().regex(/^[6-9]\d{9}$/, 'Invalid Indian mobile number');
