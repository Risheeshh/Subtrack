import { getSummary } from '../services/summary.service.js';

export async function getSummaryController(req, res) {
  const summary = await getSummary(req.user.id);

  res.json({
    success: true,
    data: summary,
  });
}
