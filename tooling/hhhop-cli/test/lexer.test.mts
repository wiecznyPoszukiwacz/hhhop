/**
 * Tests of the lexical layer: Lexer and BlockBuilder.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BlockBuilder } from '../src/blocks.mjs';
import { EmptyPathError, Lexer } from '../src/lexer.mjs';

describe('Lexer', () => {
	const lexer = new Lexer();

	it('produces one logical line per physical line, losslessly', () => {
		const source = 'class Foo\n\tuses: none // no deps\n\n\t// only a comment\n\t~ prose here\n';
		const { lines, indentUnit } = lexer.scan(source, 'a.hhhop');
		assert.equal(indentUnit, 'tab');
		assert.equal(lines.length, 5);
		assert.deepEqual(lines.map(line => line.kind), ['code', 'code', 'blank', 'comment', 'prose']);
		assert.deepEqual(lines.map(line => line.raw), source.split('\n').slice(0, 5));
		assert.equal(lines[1]?.text, 'uses: none');
		assert.equal(lines[1]?.comment, ' no deps');
		assert.equal(lines[1]?.indent, 1);
		assert.equal(lines[3]?.indent, 0);
	});

	it('throws only for an empty path', () => {
		assert.throws(() => lexer.scan('anything', ''), EmptyPathError);
		assert.deepEqual(lexer.scan('', 'x.hhhop').lines, []);
	});

	it('handles CRLF and BOM', () => {
		const { lines } = lexer.scan('﻿type A string\r\n\tminLen 1\r\n', 'x.hhhop');
		assert.equal(lines.length, 2);
		assert.equal(lines[0]?.text, 'type A string');
		assert.equal(lines[1]?.text, 'minLen 1');
	});

	it('detects a space unit from the first indented line', () => {
		const { lines, indentUnit, indentWidth } = lexer.scan('class A\n    op x() -> void\n        steps:\n', 'x.hhhop');
		assert.equal(indentUnit, 'spaces');
		assert.equal(indentWidth, 4);
		assert.deepEqual(lines.map(line => line.indent), [0, 1, 2]);
	});

	it('does not treat // inside regexp, strings or fences as a comment', () => {
		assert.equal(lexer.splitComment('regexp /[a-f]+\\/$/ // hex').text, 'regexp /[a-f]+\\/$/ ');
		assert.equal(lexer.splitComment("value = 'a//b' // c").comment, ' c');
		assert.equal(lexer.splitComment("value = 'a//b' // c").text, "value = 'a//b' ");
		assert.equal(lexer.splitComment('```x // y```').comment, undefined);
		assert.equal(lexer.splitComment("~ user's cart // note").text, "~ user's cart ");
	});

	it('extracts labels anywhere in the line but not inside fences or strings', () => {
		assert.deepEqual(lexer.extractLabels('#ItemExists item.id exists in catalog'), ['ItemExists']);
		assert.deepEqual(lexer.extractLabels('mid #Here text #AndHere'), ['Here', 'AndHere']);
		assert.deepEqual(lexer.extractLabels("```'#no'``` and '#no' but #Yes"), ['Yes']);
	});
});

describe('BlockBuilder', () => {
	const lexer = new Lexer();
	const builder = new BlockBuilder();

	it('nests by indentation and drops blank/comment lines', () => {
		const { lines } = lexer.scan('class A\n\n\t// c\n\top x() -> void\n\t\tsteps:\n\t\t\t~ a\n\top y() -> void\n', 'x.hhhop');
		const roots = builder.build(lines);
		assert.equal(roots.length, 1);
		assert.equal(roots[0]?.children.length, 2);
		assert.equal(roots[0]?.children[0]?.children[0]?.line.text, 'steps:');
		assert.equal(roots[0]?.children[0]?.children[0]?.children[0]?.line.kind, 'prose');
	});

	it('glues -> continuation lines to the previous code line', () => {
		const { lines } = lexer.scan('class A\n\tfn v(login Login)\n\t\t-> deferred Result<true, E>\n\t\tsteps:\n', 'x.hhhop');
		const roots = builder.build(lines);
		const header = roots[0]?.children[0];
		assert.equal(header?.line.text, 'fn v(login Login) -> deferred Result<true, E>');
		assert.equal(header?.continuation.length, 1);
		assert.equal(header?.children[0]?.line.text, 'steps:');
	});
});
