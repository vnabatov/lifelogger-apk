import jwt from 'jsonwebtoken';

export const SECRET = '1cmh&-&secret1';

export const createToken = email => {
  return jwt.sign({ data: email }, SECRET, { expiresIn: '1h' });
}

export const verifyToken = token => jwt.verify(token, SECRET);
