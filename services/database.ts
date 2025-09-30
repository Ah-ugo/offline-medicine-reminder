import * as SQLite from "expo-sqlite"

export interface Medicine {
  id?: number
  name: string
  dosage: string
  times: string // JSON string array
  frequency: string
  created_at?: string
}

export interface MedicineStatus {
  id?: number
  medicine_id: number
  date: string
  time: string
  status: "taken" | "missed"
  timestamp: string
}

class DatabaseServiceClass {
  private db: SQLite.SQLiteDatabase | null = null

  async init() {
    if (this.db) return

    this.db = await SQLite.openDatabaseAsync("medicines.db")

    await this.db.execAsync(`
      CREATE TABLE IF NOT EXISTS medicines (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        dosage TEXT NOT NULL,
        times TEXT NOT NULL,
        frequency TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `)

    await this.db.execAsync(`
      CREATE TABLE IF NOT EXISTS medicine_status (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        medicine_id INTEGER NOT NULL,
        date TEXT NOT NULL,
        time TEXT NOT NULL,
        status TEXT NOT NULL,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (medicine_id) REFERENCES medicines (id) ON DELETE CASCADE,
        UNIQUE(medicine_id, date, time)
      );
    `)
  }

  async addMedicine(medicine: Medicine): Promise<number> {
    await this.init()
    if (!this.db) throw new Error("Database not initialized")

    const result = await this.db.runAsync(
      "INSERT INTO medicines (name, dosage, times, frequency) VALUES (?, ?, ?, ?)",
      [medicine.name, medicine.dosage, medicine.times, medicine.frequency],
    )

    return result.lastInsertRowId
  }

  async getAllMedicines(): Promise<Medicine[]> {
    await this.init()
    if (!this.db) throw new Error("Database not initialized")

    const result = await this.db.getAllAsync("SELECT * FROM medicines ORDER BY created_at DESC")
    return result as Medicine[]
  }

  async getMedicine(id: number): Promise<Medicine | null> {
    await this.init()
    if (!this.db) throw new Error("Database not initialized")

    const result = await this.db.getFirstAsync("SELECT * FROM medicines WHERE id = ?", [id])
    return result as Medicine | null
  }

  async updateMedicine(id: number, medicine: Medicine): Promise<void> {
    await this.init()
    if (!this.db) throw new Error("Database not initialized")

    await this.db.runAsync("UPDATE medicines SET name = ?, dosage = ?, times = ?, frequency = ? WHERE id = ?", [
      medicine.name,
      medicine.dosage,
      medicine.times,
      medicine.frequency,
      id,
    ])
  }

  async deleteMedicine(id: number): Promise<void> {
    await this.init()
    if (!this.db) throw new Error("Database not initialized")

    await this.db.runAsync("DELETE FROM medicines WHERE id = ?", [id])
  }

  async recordMedicineStatus(
    medicineId: number,
    date: string,
    time: string,
    status: "taken" | "missed",
    timestamp: string,
  ): Promise<void> {
    await this.init()
    if (!this.db) throw new Error("Database not initialized")

    await this.db.runAsync(
      "INSERT OR REPLACE INTO medicine_status (medicine_id, date, time, status, timestamp) VALUES (?, ?, ?, ?, ?)",
      [medicineId, date, time, status, timestamp],
    )
  }

  async getMedicineStatus(medicineId: number, date: string, time: string): Promise<string | null> {
    await this.init()
    if (!this.db) throw new Error("Database not initialized")

    const result = await this.db.getFirstAsync(
      "SELECT status FROM medicine_status WHERE medicine_id = ? AND date = ? AND time = ?",
      [medicineId, date, time],
    )

    return result ? (result as any).status : null
  }

  async getMedicineHistory(medicineId?: number, days = 30): Promise<MedicineStatus[]> {
    await this.init()
    if (!this.db) throw new Error("Database not initialized")

    const cutoffDate = new Date()
    cutoffDate.setDate(cutoffDate.getDate() - days)
    const cutoffString = cutoffDate.toDateString()

    let query = `
      SELECT ms.*, m.name as medicine_name 
      FROM medicine_status ms 
      JOIN medicines m ON ms.medicine_id = m.id 
      WHERE date >= ?
    `
    const params: any[] = [cutoffString]

    if (medicineId) {
      query += " AND medicine_id = ?"
      params.push(medicineId)
    }

    query += " ORDER BY date DESC, time DESC"

    const result = await this.db.getAllAsync(query, params)
    return result as MedicineStatus[]
  }

  async getAdherenceStats(days = 30): Promise<{ taken: number; missed: number; total: number }> {
    await this.init()
    if (!this.db) throw new Error("Database not initialized")

    const cutoffDate = new Date()
    cutoffDate.setDate(cutoffDate.getDate() - days)
    const cutoffString = cutoffDate.toDateString()

    const result = await this.db.getAllAsync(
      `
      SELECT 
        SUM(CASE WHEN status = 'taken' THEN 1 ELSE 0 END) as taken,
        SUM(CASE WHEN status = 'missed' THEN 1 ELSE 0 END) as missed,
        COUNT(*) as total
      FROM medicine_status 
      WHERE date >= ?
    `,
      [cutoffString],
    )

    const stats = result[0] as any
    return {
      taken: stats.taken || 0,
      missed: stats.missed || 0,
      total: stats.total || 0,
    }
  }
}

export const DatabaseService = new DatabaseServiceClass()
