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
    console.log('[RuleEngine] evaluateRule - condition:', condition);
    console.log('[RuleEngine] evaluateRule - data keys:', Object.keys(data));
    
    if (condition.trim().toUpperCase() === APP_CONSTANTS.RULE_ENGINE.DEFAULT_KEYWORD) {
      console.log('[RuleEngine] evaluateRule - matched DEFAULT');
      return {
        matched: true,
        nextStepId: null,
        ruleId: 'default',
        condition: 'DEFAULT',
      };
    }

    const normalizedCondition = preprocessCondition(condition);
    console.log('[RuleEngine] evaluateRule - normalized condition:', normalizedCondition);
    const result = safeEvaluate(normalizedCondition, data);

    console.log('[RuleEngine] evaluateRule - result:', result);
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
  console.log('[RuleEngine] findNextStep - rules count:', rules.length);
  console.log('[RuleEngine] findNextStep - data:', JSON.stringify(data));
  
  const sortedRules = [...rules].sort((a, b) => a.priority - b.priority);
  console.log('[RuleEngine] findNextStep - sorted rules:', sortedRules.map(r => ({ priority: r.priority, condition: r.condition })));

  for (const rule of sortedRules) {
    console.log('[RuleEngine] findNextStep - evaluating rule:', rule.condition, 'priority:', rule.priority);
    try {
      const result = evaluateRule(rule.condition, data, step);
      console.log('[RuleEngine] findNextStep - rule result:', result.matched);

      if (result.matched) {
        console.log('[RuleEngine] findNextStep - Rule matched, returning nextStepId:', rule.nextStepId);
        logger.info('Rule matched', {
          ruleId: rule.id,
          condition: rule.condition,
          nextStepId: rule.nextStepId,
        });

        return rule.nextStepId ?? null;
      }
    } catch (error) {
      console.log('[RuleEngine] findNextStep - rule error:', error);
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

  console.log('[RuleEngine] findNextStep - no rules matched, looking for DEFAULT');
  const defaultRule = sortedRules.find(
    r => r.condition.trim().toUpperCase() === APP_CONSTANTS.RULE_ENGINE.DEFAULT_KEYWORD
  );

  if (defaultRule) {
    console.log('[RuleEngine] findNextStep - DEFAULT rule found, returning nextStepId:', defaultRule.nextStepId);
    return defaultRule.nextStepId ?? null;
  }

  throw new ValidationError(APP_CONSTANTS.ERROR_MESSAGES.NO_MATCHING_RULE);
};

const preprocessCondition = (condition: string): string => {
  let processed = condition;

  console.log('[RuleEngine] preprocessCondition - input:', processed);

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
    // If value is a number (not quoted), wrap it with Number() to ensure numeric comparison
    if (/^\d+$/.test(value)) {
      return `${field} ${normalizedOp} Number(${value})`;
    }
    return `${field} ${normalizedOp} ${value}`;
  });

  console.log('[RuleEngine] preprocessCondition - output:', processed);
  return processed;
};

const safeEvaluate = (condition: string, data: WorkflowData): boolean => {
  const allowedChars = /^[a-zA-Z0-9_.\s()&|="'<>!]+$/;
  
  if (!allowedChars.test(condition)) {
    throw new Error('Invalid characters in condition');
  }

  // Convert string values to numbers for numeric fields
  const convertedData: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    if (typeof value === 'string' && /^\d+$/.test(value)) {
      convertedData[key] = Number(value);
      console.log(`[RuleEngine] Converted ${key} from string "${value}" to number ${convertedData[key]}`);
    } else {
      convertedData[key] = value;
    }
  }

  const keys = Object.keys(convertedData);
  const values = Object.values(convertedData);

  console.log('[RuleEngine] safeEvaluate - keys:', keys);
  console.log('[RuleEngine] safeEvaluate - values:', values);
  console.log('[RuleEngine] safeEvaluate - condition:', condition);
  console.log('[RuleEngine] safeEvaluate - data:', JSON.stringify(data));
  
  // Debug: show type of each value
  for (let i = 0; i < keys.length; i++) {
    console.log(`[RuleEngine] key: ${keys[i]}, value: ${values[i]}, type: ${typeof values[i]}`);
  }

  const evalFunc = new Function(...keys, `return ${condition}`);
  
  try {
    const result = evalFunc(...values);
    console.log('[RuleEngine] safeEvaluate - result:', result, 'type:', typeof result);
    return result;
  } catch (error) {
    logger.error('Safe evaluate error', { condition, error });
    throw new Error(`Evaluation failed: ${error}`);
  }
};

export default {
  evaluateRule,
  findNextStep,
};
