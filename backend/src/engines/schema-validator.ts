import { InputSchema, InputSchemaField, WorkflowData } from '../types/workflow.types';
import { ValidationError } from '../utils/app-error';

export const validateInput = (data: WorkflowData, schema: InputSchema): void => {
  const errors: string[] = [];

  for (const field of schema) {
    const value = data[field.name];

    if (field.required && (value === undefined || value === null || value === '')) {
      errors.push(`Field '${field.name}' is required`);
      continue;
    }

    if (value === undefined || value === null) {
      continue;
    }

    if (field.type === 'string' && typeof value !== 'string') {
      errors.push(`Field '${field.name}' must be a string`);
    }

    if (field.type === 'number' && typeof value !== 'number') {
      errors.push(`Field '${field.name}' must be a number`);
    }

    if (field.type === 'boolean' && typeof value !== 'boolean') {
      errors.push(`Field '${field.name}' must be a boolean`);
    }

    if (field.type === 'enum' && field.allowed_values) {
      if (!field.allowed_values.includes(String(value))) {
        errors.push(`Field '${field.name}' must be one of: ${field.allowed_values.join(', ')}`);
      }
    }

    if (field.type === 'string' && typeof value === 'string' && field.allowed_values && field.allowed_values.length > 0) {
      if (!field.allowed_values.includes(value)) {
        errors.push(`Field '${field.name}' must be one of: ${field.allowed_values.join(', ')}`);
      }
    }
  }

  if (errors.length > 0) {
    throw new ValidationError(errors.join('; '));
  }
};

export const getDefaultValues = (schema: InputSchema): WorkflowData => {
  const defaults: WorkflowData = {};

  for (const field of schema) {
    if (field.default_value !== undefined) {
      defaults[field.name] = field.default_value;
    }
  }

  return defaults;
};

export default {
  validateInput,
  getDefaultValues,
};
