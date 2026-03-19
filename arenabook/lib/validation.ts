import { z } from 'zod';

export const CreateBookingSchema = z.object({
  venueId: z.string().min(1),
  courtId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startMinute: z.number().int().min(0).max(24 * 60 - 1),
  endMinute: z.number().int().min(1).max(24 * 60),
  paymentMethod: z.enum(['PIX', 'CARD', 'PAY_ON_SITE']),
  userName: z.string().min(2).max(80).optional(),
  userPhone: z.string().min(8).max(30).optional(),
});

export const CancelBookingSchema = z.object({
  reason: z.string().min(2).max(200).optional(),
});
