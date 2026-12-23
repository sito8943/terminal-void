/** The bundler gives the address of each picture. */
declare module "*.svg" {
  const src: string;
  export default src;
}
