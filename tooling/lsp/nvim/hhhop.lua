-- Neovim (0.11+) integration of the hhhop language server.
--
-- Usage: require this file from your init.lua, adjusting SERVER below
-- if the repository lives elsewhere:
--
--   dofile('/home/arcymag/projects/hophophop/tooling/lsp/nvim/hhhop.lua')
--
-- Highlighting comes entirely from the server's semantic tokens; no
-- tree-sitter or syntax file is needed.

--- Absolute path of the built server entry point.
local SERVER = vim.fs.joinpath(
	vim.fs.dirname(vim.fs.dirname(debug.getinfo(1, 'S').source:sub(2))),
	'dist', 'src', 'server.mjs')

vim.filetype.add({ extension = { hhhop = 'hhhop' } })

vim.lsp.config('hhhop_lsp', {
	cmd = { 'node', SERVER, '--stdio' },
	filetypes = { 'hhhop' },
	-- The server walks upward to main.hhhop on its own; the client root
	-- only scopes the workspace, so the marker mirrors that rule.
	root_markers = { 'main.hhhop', '.git' },
})

vim.lsp.enable('hhhop_lsp')

-- Comment string for `gc` mappings; the language has `//` comments.
vim.api.nvim_create_autocmd('FileType', {
	pattern = 'hhhop',
	callback = function()
		vim.bo.commentstring = '// %s'
		vim.bo.expandtab = false
	end,
})
