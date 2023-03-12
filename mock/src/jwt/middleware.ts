import express from 'express';
import { AUTH_TOKEN_KEY } from 'constant';
import { verifyToken } from 'jwt';

export default (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const token = req.cookies[AUTH_TOKEN_KEY];
  try {
    verifyToken(token);
    return next();
  }
  catch (e) {
    return res
      .status(401)
      .clearCookie(AUTH_TOKEN_KEY)
      .send({ message: 'Invalid token' });
  }
};
