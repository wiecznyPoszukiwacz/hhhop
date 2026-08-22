/**
 * Public API of hhhop-cli: parser, loader, linter, report and types.
 */

export * from './types.mjs';
export { DiagnosticSink, spanOfLine, spanAt, compareSpans } from './diagnostics.mjs';
export { Lexer, EmptyPathError, maskProtected } from './lexer.mjs';
export { BlockBuilder } from './blocks.mjs';
export { TypeExpressionParser, splitTopLevel, findClosing } from './typeExpr.mjs';
export { HeaderParser } from './headers.mjs';
export { StepParser } from './steps.mjs';
export { Parser, isComponent, type ParserOptions } from './parser.mjs';
export { SpecLoader, UnreadableRootError } from './loader.mjs';
export { Linter, RULES } from './linter/index.mjs';
export { buildIndex, collectTypeNames, walkSteps } from './linter/context.mjs';
export { buildReport } from './report.mjs';
export { formatDiagnostics, formatSummary, formatReport, sortDiagnostics } from './format.mjs';
