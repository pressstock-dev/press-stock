import type {
  ArchiveReason,
  DataModificationReason,
} from "@anasnejmi/press-stock-contracts";

export const DataModificationReasonOptions: ReadonlyArray<{
  value: DataModificationReason;
  label: string;
}> = [
  { value: "RETURNED_TO_SHELF", label: "Exemplaires remis en rayon" },
  { value: "CORRECTION", label: "Correction après vérification" },
  { value: "OTHER", label: "Autre" },
];

export const archiveReasonOptions: ReadonlyArray<{
  value: ArchiveReason;
  label: string;
}> = [
  { value: "RETURN_COMPLETED", label: "Retour au distributeur effectué" },
  { value: "FORGOT_TO_RETURN", label: "Oublié, à retourner au distributeur" },
  { value: "TOO_OLD", label: "Trop vieux" },
  { value: "RETURNED_TO_SHELF", label: "Exemplaires remis en rayon" },
  { value: "CREATED_IN_ERROR", label: "Ajouté par erreur" },
  { value: "OTHER", label: "Autre" },
];

export function getArchiveReasonLabel(code: string | null): string {
  if (!code) return "—";
  return archiveReasonOptions.find((option) => option.value === code)?.label ?? code;
}

export function getQuantityReasonLabel(code: string | null): string {
  if (!code) return "—";
  return DataModificationReasonOptions.find((option) => option.value === code)?.label ?? code;
}
