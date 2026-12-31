import { Router, Request, Response } from 'express';
import { employerService } from '../services/employer-service.js';
import { utils } from '../services/utils-service.js';
import { useValidate } from '../middlewares/validations/validate.js';
import {
  GetEmployerQuerySchema,
  GetEmployerQueryType,
} from '../types/employers.js';

const router = Router();

enum Format {
  CSV = 'text/csv',
  JSON = 'application/json',
}

/** /v1/employers?limit=&offset=&sort=&filter= */
router.get(
  '/',
  useValidate({ mode: 'query', schema: GetEmployerQuerySchema }),
  utils.asyncHandler(
    async (
      req: Request<undefined, undefined, undefined, GetEmployerQueryType>,
      res: Response,
    ) => {
      const outputFormat = req.accepts(Format.JSON) || req.accepts(Format.CSV);
      if (outputFormat === Format.CSV) {
        const csv = await employerService.getEmployerCSV(
          req.query.sort,
          req.query.filter,
        );
        return res
          .status(200)
          .setHeader('Content-Type', Format.CSV)
          .attachment('pay-transparency-employers.csv')
          .send(csv);
      }

      const info = await employerService.getEmployer(
        req.query.limit ?? 1000,
        req.query.offset ?? 0,
        req.query.sort,
        req.query.filter,
      );
      return res.status(200).json(info);
    },
  ),
);

export default router;
