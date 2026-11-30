declare module 'libbili_native.so' {
  export function setDataDir(path: string): void;
  export function invoke(cmd: string, argsJson: string): Promise<string>;
  export function takeEvents(): string[];
  export function downloadFile(req: Object): Promise<Object>;
  export function muxAv(req: Object): Promise<Object>;
  export function fileSha256(path: string): Promise<string>;
}
