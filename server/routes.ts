import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  app.get(api.calculations.list.path, async (req, res) => {
    const items = await storage.getCalculations();
    res.json(items);
  });

  app.post(api.calculations.create.path, async (req, res) => {
    try {
      // Coerce inputs to numbers for calculation safety check if needed, 
      // but schema handles string/number union.
      // We pass it to storage which converts to string for DB storage (numeric type)
      const input = api.calculations.create.input.parse(req.body);
      const calculation = await storage.createCalculation(input);
      res.status(201).json(calculation);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  app.delete(api.calculations.delete.path, async (req, res) => {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid ID" });
    }
    await storage.deleteCalculation(id);
    res.status(204).send();
  });

  return httpServer;
}

// Helper to seed initial data
async function seedDatabase() {
  const existing = await storage.getCalculations();
  if (existing.length === 0) {
    await storage.createCalculation({
      campaignName: "Q1 Social Media Blast",
      cost: "5000",
      revenue: "12000",
      roiPercentage: "140",
      currency: "USD"
    });
    await storage.createCalculation({
      campaignName: "Email Retargeting",
      cost: "1500",
      revenue: "4500",
      roiPercentage: "200",
      currency: "USD"
    });
    await storage.createCalculation({
      campaignName: "Influencer Partnership",
      cost: "10000",
      revenue: "8000",
      roiPercentage: "-20",
      currency: "USD"
    });
  }
}

// Call seed in the background
seedDatabase().catch(console.error);
