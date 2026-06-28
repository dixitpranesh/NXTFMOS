import { z } from 'zod';

export const laminateListQuerySchema = z.object({
  search: z.string().max(255).optional(),
  brand: z.string().max(100).optional(),
  category: z.string().max(255).optional(),
  catalog: z.string().max(255).optional(),
  finish: z.string().max(20).optional(),
  status: z.string().max(20).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(50),
});

export type LaminateListQuery = z.infer<typeof laminateListQuerySchema>;
