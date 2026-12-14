import { z } from 'zod';
import { DEFAULT_RADIUS_KM, SessionModeSchema } from './enums.js';

export const NearbySearchSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  radiusKm: z.number().min(1).max(25).default(DEFAULT_RADIUS_KM),
  specialty: z.string().max(64).optional(),
  mode: SessionModeSchema.optional(),
});

export const CreateBookingInputSchema = z
  .object({
    therapistId: z.string().uuid(),
    startTime: z.string().datetime({ offset: true }),
    endTime: z.string().datetime({ offset: true }),
    mode: SessionModeSchema,
    patientAddress: z.string().min(4).max(240).optional(),
    chiefComplaint: z.string().min(3, 'Enter at least 3 characters').max(500),
  })
  .refine((v) => new Date(v.endTime).getTime() > new Date(v.startTime).getTime(), {
    message: 'End time must be after start time',
    path: ['endTime'],
  })
  .refine((v) => v.mode !== 'home_visit' || Boolean(v.patientAddress?.trim()), {
    message: 'Street and district are required for a home visit',
    path: ['patientAddress'],
  });
