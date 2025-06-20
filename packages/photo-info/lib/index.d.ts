export declare const validPhotoFileNames: string[];
export declare const getFileNameString: (code: string, extension: string) => string;
export declare const makePhotoFileNames: (pid: string, photodate: string, phototime: string, phototype: string) => {
    small: string;
    medium: string;
    large: string;
    full: string;
};
export declare const getPhotoUrlParts: (base64Filename: string) => {
    pid: string;
    photodate: string;
    phototime: string;
    phototype: string;
    filename: string;
};
export declare const getBodyscarsPhotoUrlParts: (base64Filename: string) => {
    pid: string;
    scarmarklocation: string;
    scarmarkcode: string;
    scarmarkseqnbr: string;
    filename: string;
};
export declare const makeSMTPhotoFileNames: (pid: string, scarmarklocation: string, scarmarkcode: string, scarmarkseqnbr: string) => {
    small: string;
    medium: string;
    large: string;
    full: string;
};
/**
 * Resizes a buffer of photo data.
 * @param photoData Buffer of image data
 * @param fname filename prefix
 * @param ext filename extension
 * @returns resized buffer of image data
 * @throws if image cannot be resized
 */
export declare const resizePhoto: (photoData: Buffer, fname: string, ext: string) => Promise<Buffer>;
