-- Neovim integration for the hhhop tree-sitter parser.
--
-- Usage: adjust HHHOP_REPO below, then require this file from your config
-- (or copy its contents into it) and run :TSInstall hhhop once.
-- Works with the nvim-treesitter `master` branch API.

local HHHOP_REPO = vim.fn.expand("~/projects/hophophop")

vim.filetype.add({ extension = { hhhop = "hhhop" } })

local parser_config = require("nvim-treesitter.parsers").get_parser_configs()
parser_config.hhhop = {
	install_info = {
		url = HHHOP_REPO .. "/tooling/tree-sitter-hhhop",
		files = { "src/parser.c" },
		generate_requires_npm = false,
		requires_generate_from_grammar = false,
	},
	filetype = "hhhop",
}

-- Make the bundled queries (queries/hhhop/*.scm) visible to Neovim.
vim.opt.runtimepath:append(HHHOP_REPO .. "/tooling/tree-sitter-hhhop/nvim")
