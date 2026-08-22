/**
 * BlockBuilder — LogicalLine[] -> Block[] (`lab/hhhop/lexer.hhhop`, class BlockBuilder).
 * Builds the indentation tree of spec §3.1 and glues `->` continuation lines (§14).
 */

import type { Block, LogicalLine } from './types.mjs';

/**
 * Turns logical lines into an indentation tree.
 */
export class BlockBuilder {
	/**
	 * Builds the tree. Blank and comment-only lines are dropped (they stay in `Document.lines`).
	 * @param lines Lines from `Lexer.scan`.
	 * @returns Depth-0 blocks; everything else is reachable via `children`.
	 */
	public build(lines: LogicalLine[]): Block[] {
		const kept = lines.filter(line => line.kind !== 'blank' && line.kind !== 'comment');
		const glued = this.glueContinuations(kept);
		const roots: Block[] = [];
		const stack: Block[] = [];
		for (const line of glued) {
			const block: Block = { line, children: [], continuation: line.continuation ?? [] };
			while (stack.length > 0 && (stack[stack.length - 1] as Block).line.indent >= line.indent) stack.pop();
			if (stack.length === 0) roots.push(block);
			else (stack[stack.length - 1] as Block).children.push(block);
			stack.push(block);
		}
		return roots;
	}

	/**
	 * Glues a code line starting with `->` to the previous surviving code line.
	 * A `->` line with no previous code line is left in place for the parser to report.
	 * @param lines Lines without blanks and comments.
	 * @returns Lines with continuations merged; numbering of survivors is unchanged.
	 */
	public glueContinuations(lines: LogicalLine[]): GluedLine[] {
		const result: GluedLine[] = [];
		for (const line of lines) {
			const previous = result.length > 0 ? result[result.length - 1] : undefined;
			if (line.kind === 'code' && line.text.startsWith('->') && previous !== undefined && previous.kind === 'code' && previous.indent <= line.indent) {
				previous.text = `${previous.text} ${line.text}`;
				previous.continuation = [...(previous.continuation ?? []), line];
				previous.labels = [...previous.labels, ...line.labels];
				continue;
			}
			result.push({ ...line });
		}
		return result;
	}
}

/** A logical line that may carry glued continuation lines. */
export interface GluedLine extends LogicalLine {
	continuation?: LogicalLine[];
}
