import type { RequestHandler } from "express";
import { ApiError } from "@anasnejmi/press-stock-contracts";

export const routeNotFoundHandler: RequestHandler = (_req, _res, next) => {
  next(ApiError.routeNotFound());
};
