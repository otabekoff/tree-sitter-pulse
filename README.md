# tree-sitter-pulse

Tree-sitter grammar scaffold for the Pulse language.

## Development

```bash
npm install
npx tree-sitter generate
```

This generates parser sources in `src/`.

> Note: On Windows, Node.js v22 can fail with `EISDIR: lstat 'D:'` when running
> `tree-sitter generate`. If you hit this, use Node 20 LTS (via nvm/fnm) or
> run the command in WSL.
