import { Request, Response, NextFunction } from 'express';

interface RateLimitStore {
  [key: string]: {
    count: number;
    resetTime: number;
  };
}

class RateLimiter {
  private store: RateLimitStore = {};
  private windowMs: number;
  private maxRequests: number;
  private cleanupInterval: NodeJS.Timeout | null;

  constructor(windowMs: number = 60000, maxRequests: number = 100) {
    this.windowMs = windowMs;
    this.maxRequests = maxRequests;
    
    // Clean up expired entries every 5 minutes
    this.cleanupInterval = setInterval(() => {
      this.cleanup();
    }, 300000);
  }

  private cleanup(): void {
    const now = Date.now();
    Object.keys(this.store).forEach(key => {
      if (this.store[key].resetTime < now) {
        delete this.store[key];
      }
    });
  }

  private getKey(req: Request): string {
    // Use IP address and user ID if available
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const userId = (req as any).user?.id || 'anonymous';
    return `${ip}:${userId}`;
  }

  check(req: Request): { allowed: boolean; remaining: number; resetIn: number } {
    const key = this.getKey(req);
    const now = Date.now();

    if (!this.store[key] || this.store[key].resetTime < now) {
      // First request or window expired
      this.store[key] = {
        count: 1,
        resetTime: now + this.windowMs,
      };
      return {
        allowed: true,
        remaining: this.maxRequests - 1,
        resetIn: this.windowMs,
      };
    }

    this.store[key].count++;

    if (this.store[key].count > this.maxRequests) {
      return {
        allowed: false,
        remaining: 0,
        resetIn: this.store[key].resetTime - now,
      };
    }

    return {
      allowed: true,
      remaining: this.maxRequests - this.store[key].count,
      resetIn: this.store[key].resetTime - now,
    };
  }

  destroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
  }
}

// Default rate limiters
export const globalRateLimiter = new RateLimiter(60000, 100); // 100 requests per minute
export const authRateLimiter = new RateLimiter(60000, 10); // 10 requests per minute for auth endpoints
export const apiRateLimiter = new RateLimiter(60000, 60); // 60 requests per minute for API

export function rateLimitMiddleware(limiter: RateLimiter) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = limiter.check(req);
    
    // Set rate limit headers
    res.setHeader('X-RateLimit-Limit', limiter['maxRequests']);
    res.setHeader('X-RateLimit-Remaining', result.remaining);
    res.setHeader('X-RateLimit-Reset', Math.ceil(result.resetIn / 1000));

    if (!result.allowed) {
      console.warn(`[RateLimit] Rate limit exceeded for ${req.ip}`);
      res.status(429).json({
        success: false,
        message: 'Too many requests. Please try again later.',
        error: 'RATE_LIMIT_EXCEEDED',
        retryAfter: Math.ceil(result.resetIn / 1000),
      });
      return;
    }

    next();
  };
}

export function globalRateLimit(req: Request, res: Response, next: NextFunction): void {
  rateLimitMiddleware(globalRateLimiter)(req, res, next);
}

export function authRateLimit(req: Request, res: Response, next: NextFunction): void {
  rateLimitMiddleware(authRateLimiter)(req, res, next);
}

export default {
  globalRateLimiter,
  authRateLimiter,
  apiRateLimiter,
  globalRateLimit,
  authRateLimit,
};