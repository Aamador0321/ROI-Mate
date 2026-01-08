import { db } from "./db";
import {
  calculations,
  type InsertCalculation,
  type Calculation
} from "@shared/schema";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  getCalculations(): Promise<Calculation[]>;
  createCalculation(calculation: InsertCalculation): Promise<Calculation>;
  deleteCalculation(id: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getCalculations(): Promise<Calculation[]> {
    return await db.select().from(calculations).orderBy(desc(calculations.createdAt));
  }

  async createCalculation(insertCalculation: InsertCalculation): Promise<Calculation> {
    const [calculation] = await db.insert(calculations).values({
      ...insertCalculation,
      cost: String(insertCalculation.cost),
      revenue: String(insertCalculation.revenue),
      roiPercentage: String(insertCalculation.roiPercentage)
    }).returning();
    return calculation;
  }

  async deleteCalculation(id: number): Promise<void> {
    await db.delete(calculations).where(eq(calculations.id, id));
  }
}

export const storage = new DatabaseStorage();
