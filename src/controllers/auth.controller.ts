import type { NextFunction, Request, Response } from 'express';

import * as authService from '../services/auth.service';

import z from 'zod';
import { loginSchema, registerSchema } from '../schemas/auth.schema';

export async function register(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const parsed = registerSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        error: {
          message: 'Invalid registration data',
          details: z.treeifyError(parsed.error),
        },
      });
    }

    const result = await authService.registerUser(parsed.data);

    return res
      .status(200)
      .json({ message: 'Registered successfully', data: result });
  } catch (error) {
    next(error);
  }
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = loginSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        error: {
          message: 'Invalid login data',
          details: z.treeifyError(parsed.error),
        },
      });
    }

    const result = await authService.loginUser(parsed.data);

    return res
      .status(200)
      .json({ message: 'Logged in successfully', data: result });
  } catch (error) {
    next(error);
  }
}

export async function me(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.auth) {
      return res.status(401).json({
        error: {
          message: 'Authentication required',
        },
      });
    }

    const user = await authService.getCurrentUser(req.auth.userId);

    return res.status(200).json({
      data: user,
    });
  } catch (error) {
    next(error);
  }
}
