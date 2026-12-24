export interface ServerOptions {
  port?: number;
  host?: string | boolean;
  open?: boolean;
  /** A `port` that was asked for is that one or nothing, unless this says otherwise. */
  strictPort?: boolean;
}
