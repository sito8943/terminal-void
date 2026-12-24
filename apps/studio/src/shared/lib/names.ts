/** `C:\\games\\bell` or `/games/bell`: `bell`. */
export const folderName = (root: string) => root.split(/[\\/]/).findLast((part) => part !== "") ?? root;
