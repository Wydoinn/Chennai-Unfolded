// Match file names only. Share this list between local cleanup and packaging.
export const temporaryFile =
  /^(?:\.DS_Store|\._.*|Thumbs\.db|npm-debug\.log(?:\.\d+)?)$|\.(?:pyc|pyo|tmp|swp|swo)$|~$/
