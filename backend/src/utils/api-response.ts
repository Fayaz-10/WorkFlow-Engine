import { Response } from 'express';
import { HTTP_STATUS } from '../constants/app.constants';
import { ApiResponse } from '../types/workflow.types';

export const apiSuccess = <T = unknown>(
  res: Response,
  message: string = 'Request successful',
  data?: T,
  statusCode: number = HTTP_STATUS.OK
): Response => {
  const response: ApiResponse<T> = {
    success: true,
    message,
  };

  if (data !== undefined) {
    response.data = data;
  }

  return res.status(statusCode).json(response);
};

export const apiError = (
  res: Response,
  message: string = 'An error occurred',
  statusCode: number = HTTP_STATUS.INTERNAL_SERVER_ERROR,
  errors?: Array<{ field: string; message: string }>
): Response => {
  const response: ApiResponse = {
    success: false,
    message,
  };

  if (errors && errors.length > 0) {
    response.errors = errors;
  }

  return res.status(statusCode).json(response);
};

export const apiCreated = <T = unknown>(
  res: Response,
  message: string = 'Resource created successfully',
  data?: T
): Response => apiSuccess(res, message, data, HTTP_STATUS.CREATED);

export const apiNotFound = (
  res: Response,
  message: string = 'Resource not found'
): Response => apiError(res, message, HTTP_STATUS.NOT_FOUND);

export const apiUnauthorized = (
  res: Response,
  message: string = 'Unauthorized access'
): Response => apiError(res, message, HTTP_STATUS.UNAUTHORIZED);

export const apiForbidden = (
  res: Response,
  message: string = 'Forbidden'
): Response => apiError(res, message, HTTP_STATUS.FORBIDDEN);

export const apiBadRequest = (
  res: Response,
  message: string = 'Bad request',
  errors?: Array<{ field: string; message: string }>
): Response => apiError(res, message, HTTP_STATUS.BAD_REQUEST, errors);

export const apiConflict = (
  res: Response,
  message: string = 'Conflict'
): Response => apiError(res, message, HTTP_STATUS.CONFLICT);

export const apiNoContent = (res: Response): Response => {
  return res.status(HTTP_STATUS.NO_CONTENT).send();
};

export default {
  apiSuccess,
  apiError,
  apiCreated,
  apiNotFound,
  apiUnauthorized,
  apiForbidden,
  apiBadRequest,
  apiConflict,
  apiNoContent,
};
