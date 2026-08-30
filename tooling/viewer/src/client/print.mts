/**
 * Text rendering of parser AST fragments for ribbon labels: type
 * expressions, parameters and operation signatures. Pure functions,
 * browser-safe, no runtime imports.
 */

import type {
	Operation, Parameter, Placeholder, TypeExpr,
} from '@hhhop/parser';

import type { OpSigParts } from './types.mjs';

/** Renders a placeholder as its source keyword (`TBD`, `REF Name`…). */
export function printPlaceholder(value: Placeholder): string {
	return 'ref' in value ? `${value.placeholder} ${value.ref}` : value.placeholder;
}

/** Renders a type expression back to compact hhhop-like syntax. */
export function printType(expr: TypeExpr): string {
	switch (expr.kind) {
		case 'named':
			return expr.args?.length
				? `${expr.name}<${expr.args.map(printType).join(', ')}>`
				: expr.name;
		case 'union':
			return expr.members.map(printType).join(' | ');
		case 'optional':
			return `${printType(expr.inner)}?`;
		case 'array':
			return `${printType(expr.element)}[]`;
		case 'fn':
			return `fn(${expr.params.map(printType).join(', ')}) -> ${printType(expr.returns)}`;
		case 'literal':
			return expr.value;
		case 'self':
			return 'self';
		case 'Self':
			return 'Self';
		case 'placeholder':
			return printPlaceholder(expr.value);
	}
}

/** Renders one parameter of an operation header. */
export function printParameter(parameter: Parameter): string {
	const type = parameter.type ?? parameter.resolvedType;
	const parts = [
		parameter.byRef ? 'ref ' : '',
		parameter.name,
		parameter.optional ? '?' : '',
		type ? `: ${printType(type)}` : '',
	];
	return parts.join('');
}

/** Renders the signature tail of an operation: type params, params, return, view. */
export function printOperationSignature(operation: Operation): string {
	const typeParams = operation.typeParams.length
		? `<${operation.typeParams.join(', ')}>`
		: '';
	const params = operation.parameters.map(printParameter).join(', ');
	const returns = operation.returnsSelf
		? ' -> Self'
		: operation.returnType
			? ` -> ${printType(operation.returnType)}`
			: '';
	const view = operation.view ? ' view' : '';
	return `${typeParams}(${params})${returns}${view}`;
}

/** Splits an operation signature into parts for two-level row rendering. */
export function printOperationParts(operation: Operation): OpSigParts {
	const params = operation.parameters.map((parameter) => {
		const type = parameter.type ?? parameter.resolvedType;
		return {
			name: `${parameter.byRef ? 'ref ' : ''}${parameter.name}${parameter.optional ? '?' : ''}`,
			type: type ? printType(type) : '',
		};
	});
	return {
		typeParams: operation.typeParams.length ? `<${operation.typeParams.join(', ')}>` : '',
		params,
		returns: operation.returnsSelf
			? 'Self'
			: operation.returnType ? printType(operation.returnType) : '',
		tail: operation.view ? ' view' : '',
	};
}
