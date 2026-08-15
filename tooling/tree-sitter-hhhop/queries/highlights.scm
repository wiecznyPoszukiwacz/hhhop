; Highlight queries for hhhop (spec v1).
; Identifiers are deliberately left uncaptured: hhhop bodies are prose-heavy,
; and colouring every word as a variable would flatten the picture. Keywords,
; types, declaration names, prose and literals carry the visual structure.

(comment) @comment

(prose) @string.special
(fence) @markup.raw
(label) @attribute

(string) @string
(regexp) @string.regexp
(number) @number

(keyword) @keyword

(declaration
  keyword: _ @keyword
  name: (_) @type)

(property_declaration
  keyword: _ @keyword
  name: (_) @property)

(method_declaration
  keyword: _ @keyword
  name: (_) @function)

(builtin_type) @type.builtin
(builtin_constant) @constant.builtin
(self) @variable.builtin

(type_identifier) @type

(operator) @operator
(punctuation) @punctuation.delimiter
