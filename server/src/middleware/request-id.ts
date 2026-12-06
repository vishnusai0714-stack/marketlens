import { randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';

/** Correlates API errors with server logs without exposing internals. */
export const requestId: RequestHandler = (req, res, next) => {
  const incoming = req.header('x-request-id');
  const id = incoming && incoming.length <= 100 ? incoming : randomUUID();
  res.locals.requestId = id;
  res.setHeader('X-Request-Id', id);
  next();
};
