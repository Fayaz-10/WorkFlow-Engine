import jwt, { SignOptions } from 'jsonwebtoken';
import config from '../config/env';
import { UnauthorizedError } from './app-error';

export interface JwtPayload {
  id: string;
  email: string;
  role: string;
}

export const generateToken = (payload: JwtPayload): string => {
  return jwt.sign(payload, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn as string,
  } as SignOptions);
};

export const verifyToken = (token: string): JwtPayload => {
  try {
    const decoded = jwt.verify(token, config.jwt.secret) as JwtPayload;
    return decoded;
  } catch {
    throw new UnauthorizedError('Invalid or expired token');
  }
};

export const decodeToken = (token: string): JwtPayload | null => {
  const decoded = jwt.decode(token) as JwtPayload | null;
  return decoded;
};

export default {
  generateToken,
  verifyToken,
  decodeToken,
};
