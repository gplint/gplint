import {assert} from 'chai';
import * as linter from '../../src/linter.js';
import { ErrorData, Rule, RuleSubConfig } from '../../src/types.js';

interface RuleErrorTemplate {
	messageElements?: Record<string, string | number | (string | number)[]>
	line: number
	column: number
}

type RunTestFunction = (featureFile: string, configuration: RuleSubConfig<unknown>, expected: RuleErrorTemplate[]) => Promise<void> ;

function interpolateMessage(messageTemplate: string, values: RuleErrorTemplate['messageElements'] = {}): string {
	return messageTemplate.replace(/<%=\s*([A-Za-z_$][\w$]*)\s*%>/g, (_match, key: string) => {
		const value = Object.hasOwn(values, key) ? values[key] : undefined;
		return value == null ? '' : String(value);
	});
}

export function createRuleTest(rule: Rule, messageTemplate: string): RunTestFunction {
	return async function runTest(featureFile: string, configuration: RuleSubConfig<unknown>, expected: RuleErrorTemplate[]): Promise<void> {
		const expectedErrors = expected.map(function(error: RuleErrorTemplate) {
			return {
				rule: rule.name,
				message: interpolateMessage(messageTemplate, error.messageElements),
				line: error.line,
				column: error.column,
			};
		});

		const { feature, pickles, file } = await linter.readAndParseFile(`test/rules/${featureFile}`);

		const errors = rule.run({ feature, pickles, file }, configuration);

		assert.sameDeepMembers(rule.buildRuleErrors ? errors.map(e => rule.buildRuleErrors(e as ErrorData)) : errors, expectedErrors);
	};
}

export function createRuleFixTest(rule: Rule) {
	return async function runTest(featureFile: string, configuration: RuleSubConfig<unknown>, expected: string | RegExp): Promise<void> {
		const { feature, pickles, file } = await linter.readAndParseFile(`test/rules/${featureFile}`);

		const errors = rule.run({ feature, pickles, file }, configuration);

		errors.forEach(error => {
			if (rule.fix) {
				rule.fix(error as ErrorData, file, configuration);
			}
		});
		if (expected instanceof RegExp) {
			assert.match(file.lines.join(file.EOL), expected);
		} else {
			assert.equal(file.lines.join(file.EOL), expected);
		}
	};
}
