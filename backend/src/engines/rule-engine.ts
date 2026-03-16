import { WorkflowData, RuleEvaluationResult } from '../types/workflow.types';
import { ValidationError } from '../utils/app-error';
import { APP_CONSTANTS } from '../constants/app.constants';
import logger from '../utils/logger';

export const evaluateRule = (
  condition: string,
  data: WorkflowData,
  step: { id: string; name: string; stepType: string }
): RuleEvaluationResult => {
  try {
    if (condition.trim().toUpperCase() === APP_CONSTANTS.RULE_ENGINE.DEFAULT_KEYWORD) {
      return {
        matched: true,
        nextStepId: null,
        ruleId: 'default',
        condition: 'DEFAULT',
      };
    }

    const normalizedCondition = preprocessCondition(condition);
    const result = safeEvaluate(normalizedCondition, data);

    logger.debug('Rule evaluated', { condition, result, data });

    return {
      matched: result,
      nextStepId: null,
      ruleId: '',
      condition,
    };
  } catch (error) {
    logger.error('Rule evaluation error', { condition, error });
    throw new ValidationError(`Invalid rule condition: ${condition}`);
  }
};

export const findNextStep = (
  rules: { id: string; condition: string; nextStepId: string | null; priority: number }[],
  data: WorkflowData,
  step: { id: string; name: string; stepType: string }
): string | null => {
  const sortedRules = [...rules].sort((a, b) => a.priority - b.priority);

  for (const rule of sortedRules) {
    try {
      const result = evaluateRule(rule.condition, data, step);

      if (result.matched) {
        logger.info('Rule matched', {
          ruleId: rule.id,
          condition: rule.condition,
          nextStepId: rule.nextStepId,
        });

        return rule.nextStepId ?? null;
      }
    } catch (error) {
      logger.warn('Rule evaluation failed, trying next rule', {
        ruleId: rule.id,
        condition: rule.condition,
        error,
      });

      if (rule.condition.trim().toUpperCase() === APP_CONSTANTS.RULE_ENGINE.DEFAULT_KEYWORD) {
        return rule.nextStepId ?? null;
      }
    }
  }

  const defaultRule = sortedRules.find(
    r => r.condition.trim().toUpperCase() === APP_CONSTANTS.RULE_ENGINE.DEFAULT_KEYWORD
  );

  if (defaultRule) {
    return defaultRule.nextStepId ?? null;
  }

  throw new ValidationError(APP_CONSTANTS.ERROR_MESSAGES.NO_MATCHING_RULE);
};

const preprocessCondition = (condition: string): string => {
  let processed = condition;

  processed = processed.replace(/&&/g, ' && ');
  processed = processed.replace(/\|\|/g, ' || ');

  const functionCalls: string[] = [];
  processed = processed.replace(
    /(contains|startsWith|endsWith)\s*\(\s*(\w+)\s*,\s*"([^"]+)"\s*\)/g,
    (match, fn, field, value) => {
      const placeholder = `__FUNC_${functionCalls.length}__`;
      let funcExpr = '';
      
      switch (fn) {
        case 'contains':
          funcExpr = `${field}.includes("${value}")`;
          break;
        case 'startsWith':
          funcExpr = `${field}.startsWith("${value}")`;
          break;
        case 'endsWith':
          funcExpr = `${field}.endsWith("${value}")`;
          break;
      }
      
      functionCalls.push(funcExpr);
      return placeholder;
    }
  );

  processed = processed.replace(/__FUNC_(\d+)__/g, (_, idx) => functionCalls[parseInt(idx)]);

  processed = processed.replace(/(\w+)\s*(!=|==|<=|>=|<|>)\s*(".*?"|\d+)/g, (_, field, op, value) => {
    const normalizedOp = op === '==' ? '===' : op === '!=' ? '!==' : op;
    return `${field} ${normalizedOp} ${value}`;
  });

  return processed;
};

const safeEvaluate = (condition: string, data: WorkflowData): boolean => {
  const allowedChars = /^[a-zA-Z0-9_.\s()&|="'<>!]+$/;
  
  if (!allowedChars.test(condition)) {
    throw new Error('Invalid characters in condition');
  }

  const keys = Object.keys(data);
  const values = Object.values(data);

  const evalFunc = new Function(...keys, `return ${condition}`);
  
  try {
    return evalFunc(...values);
  } catch (error) {
    logger.error('Safe evaluate error', { condition, error });
    throw new Error(`Evaluation failed: ${error}`);
  }
};

export default {
  evaluateRule,
  findNextStep,
};
