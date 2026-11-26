import { z } from "zod";

export const stockItemFormSchema = z.object({
  reference: z.string().trim().min(3, "La référence est obligatoire.").max(80),
  title: z.string().trim().min(2, "Le titre est obligatoire.").max(160),
  category: z.string().trim().min(1, "La catégorie est obligatoire.").max(80),
  quantity: z.number().int("La quantité doit être un nombre entier.").min(1, "La quantité doit être supérieure à zéro."),
  employeeId: z.string().min(1, "Sélectionnez la personne qui ajoute l'article."),
});

export const updateStockQuantitySchema = z.object({
  quantity: z.number().int("La quantité doit être un nombre entier.").min(0, "La quantité ne peut pas être négative."),
  employeeId: z.string().min(1, "Sélectionnez la personne qui effectue la modification."),
  reason: z.string().trim().min(2, "Indiquez un motif.").max(200),
});

export const archiveStockItemSchema = z.object({
  employeeId: z.string().min(1, "Sélectionnez la personne qui effectue l'archivage."),
  reason: z.string().trim().min(2, "Indiquez un motif.").max(200),
});

export type StockItemFormValues = z.infer<typeof stockItemFormSchema>;
export type UpdateStockQuantityFormValues = z.infer<typeof updateStockQuantitySchema>;
export type ArchiveStockItemFormValues = z.infer<typeof archiveStockItemSchema>;
