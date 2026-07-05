import { Request, Response } from 'express';
import { pool } from '../db';

export async function getSettings(req: Request, res: Response) {
  try {
    const settingsRes = await pool.query('SELECT rg_percentage, tva_percentage FROM system_settings WHERE id = 1');
    if (settingsRes.rows.length === 0) {
      return res.status(404).json({ error: 'System settings not found' });
    }
    const settings = settingsRes.rows[0];
    return res.json({
      rg_percentage: parseFloat(settings.rg_percentage || '3.0'),
      tva_percentage: parseFloat(settings.tva_percentage || '20.0')
    });
  } catch (err) {
    console.error('Error fetching system settings:', err);
    return res.status(500).json({ error: 'Server error' });
  }
}

export async function updateSettings(req: Request, res: Response) {
  const { rg_percentage, tva_percentage } = req.body;

  const rgVal = parseFloat(rg_percentage);
  const tvaVal = parseFloat(tva_percentage);

  if (isNaN(rgVal) || isNaN(tvaVal)) {
    return res.status(400).json({ error: 'Percentages must be valid numbers' });
  }

  try {
    const updateRes = await pool.query(
      `INSERT INTO system_settings (id, rg_percentage, tva_percentage) 
       VALUES (1, $1, $2) 
       ON CONFLICT (id) 
       DO UPDATE SET rg_percentage = $1, tva_percentage = $2 
       RETURNING rg_percentage, tva_percentage`,
      [rgVal, tvaVal]
    );

    const row = updateRes.rows[0];
    return res.json({
      rg_percentage: parseFloat(row.rg_percentage || '3.0'),
      tva_percentage: parseFloat(row.tva_percentage || '20.0')
    });
  } catch (err) {
    console.error('Error updating system settings:', err);
    return res.status(500).json({ error: 'Server error' });
  }
}
