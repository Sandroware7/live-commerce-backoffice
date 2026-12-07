import { Router, Request, Response, NextFunction } from 'express';
import { ReportesService } from './reportes.service';
import { authMiddleware } from '../../shared/middlewares/auth.middleware';

const router = Router();
const reportesService = new ReportesService();

router.use(authMiddleware);

router.get('/dashboard', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await reportesService.obtenerResumenGeneral(req.user!.negocioId);
    res.status(200).json({ ok: true, data });
  } catch (error) {
    next(error);
  }
});

router.get('/sesion/:sesionLiveId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await reportesService.obtenerReporteSesion(
      req.user!.negocioId,
      req.params.sesionLiveId
    );
    res.status(200).json({ ok: true, data });
  } catch (error) {
    next(error);
  }
});

export default router;