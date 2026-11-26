export type StockEmployee = {
  id: string;
  firstName: string;
  lastName: string | null;
};

export type StockItem = {
  id: string;
  reference: string;
  title: string;
  category: string;
  quantity: number;
  coverUrl: string | null;
  coverTone: string;
  createdAt: string;
  createdBy: StockEmployee;
  updatedAt?: string | null;
  updatedBy?: StockEmployee | null;
};

export type CreateStockItemValues = {
  reference: string;
  title: string;
  category: string;
  quantity: number;
  employeeId: string;
};

export type UpdateStockQuantityValues = {
  quantity: number;
  employeeId: string;
  reason: string;
};

export type ArchiveStockItemValues = {
  employeeId: string;
  reason: string;
};
