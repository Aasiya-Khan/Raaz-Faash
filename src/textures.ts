/** Paper, felt, torn edges and printer's dots. They travel inside the script, so changing the look works with the internet off. */
const files = import.meta.glob<string>('./assets/textures/*.svg', { eager: true, query: '?raw', import: 'default' });

/** Hands each texture to the styles as a variable, such as --torn-top. */
export function loadTextures() {
  for (const [path, svg] of Object.entries(files)) {
    const name = path.slice(path.lastIndexOf('/') + 1, -4);
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    document.documentElement.style.setProperty(`--${name}`, `url(${url})`);
  }
}
