declare module '*.css';

/** A file's text, which Vite gives for this suffix. */
declare module '*?raw' {
  const text: string;
  export default text;
}
