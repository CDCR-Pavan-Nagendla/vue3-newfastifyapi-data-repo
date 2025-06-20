'use strict';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.resizePhoto = exports.makeSMTPhotoFileNames = exports.getBodyscarsPhotoUrlParts = exports.getPhotoUrlParts = exports.makePhotoFileNames = exports.getFileNameString = exports.validPhotoFileNames = void 0;
const lzbase62_1 = __importDefault(require("lzbase62"));
const path_1 = __importDefault(require("path"));
const jimp_1 = __importDefault(require("jimp"));
exports.validPhotoFileNames = [
    'small.jpg',
    'small.webp',
    'medium.jpg',
    'medium.webp',
    'large.jpg',
    'large.webp',
    'full.jpg',
    'full.webp',
    'photo.jpg',
    'photo.webp',
];
const compressFilename = function (baselink, code, ext) {
    // let base64str = Buffer.from(`${baselink}/${code}`).toString('base64');
    // // If string ends with the filler byte '=', remove it.
    // if (base64str.endsWith('=')) {
    //   base64str = base64str.slice(0, -1);
    // }
    // base64str += ext;
    // return base64str;
    const compressed = lzbase62_1.default.compress(`${baselink}/${code}`) + ext;
    return compressed;
};
const decompressFilename = function (compressedFname) {
    // const fileMeta = Buffer.from(compressedFname, 'base64').toString('utf-8');
    const fileMeta = lzbase62_1.default.decompress(compressedFname);
    return fileMeta;
};
const getFilenamesObject = function (baselink) {
    const filenames = {
        small: compressFilename(baselink, 'S', '.webp'),
        medium: compressFilename(baselink, 'M', '.webp'),
        large: compressFilename(baselink, 'L', '.webp'),
        full: compressFilename(baselink, 'F', '.jpg'),
    };
    return filenames;
};
const getFileNameString = function (code, extension) {
    let newFileName;
    if (code === 'S') {
        newFileName = 'small';
    }
    else if (code === 'M') {
        newFileName = 'medium';
    }
    else if (code === 'L') {
        newFileName = 'large';
    }
    else if (code === 'F' || code === 'P') {
        newFileName = 'full';
    }
    else {
        newFileName = 'unknown';
    }
    newFileName = newFileName + extension;
    return newFileName;
};
exports.getFileNameString = getFileNameString;
const makePhotoFileNames = function (pid, photodate, phototime, phototype) {
    // build link: ex: 10197823/2019-11-25/11:29:26/S/P
    const baselink = `${pid}/${photodate}/${phototime}/${phototype}`;
    return getFilenamesObject(baselink);
};
exports.makePhotoFileNames = makePhotoFileNames;
const getPhotoUrlParts = function (base64Filename) {
    const ext = path_1.default.extname(base64Filename).toString();
    const fname = base64Filename.slice(0, base64Filename.lastIndexOf(ext));
    // const fileMeta = Buffer.from(fname, 'base64').toString('utf-8');
    const fileMeta = decompressFilename(fname);
    const [pid = '', photodate = '', phototime = '', phototype = '', fileNameCode = ''] = fileMeta.split('/');
    const newFileName = (0, exports.getFileNameString)(fileNameCode, ext);
    const photoParts = {
        pid: pid,
        photodate: photodate,
        phototime: phototime,
        phototype: phototype,
        filename: newFileName,
    };
    return photoParts;
};
exports.getPhotoUrlParts = getPhotoUrlParts;
const getBodyscarsPhotoUrlParts = function (base64Filename) {
    const ext = path_1.default.extname(base64Filename).toString();
    const fname = base64Filename.slice(0, base64Filename.lastIndexOf(ext));
    // const fileMeta = Buffer.from(fname, 'base64').toString('utf-8');
    const fileMeta = decompressFilename(fname);
    const [pid = '', scarmarklocation = '', scarmarkcode = '', scarmarkseqnbr = '', fileNameCode = ''] = fileMeta.split('/');
    const newFileName = (0, exports.getFileNameString)(fileNameCode, ext);
    const photoParts = {
        pid: pid,
        scarmarklocation: scarmarklocation,
        scarmarkcode: scarmarkcode,
        scarmarkseqnbr: scarmarkseqnbr,
        filename: newFileName,
    };
    return photoParts;
};
exports.getBodyscarsPhotoUrlParts = getBodyscarsPhotoUrlParts;
const makeSMTPhotoFileNames = function (pid, scarmarklocation, scarmarkcode, scarmarkseqnbr) {
    // / http://localhost/api/photos/bodyscars/10197823/RWR/TA/001/photo.jpg
    // ex: 10197823/RWR/TA/001/P
    const baselink = `${pid}/${scarmarklocation}/${scarmarkcode}/${scarmarkseqnbr}`;
    return getFilenamesObject(baselink);
};
exports.makeSMTPhotoFileNames = makeSMTPhotoFileNames;
/**
 * Resizes a buffer of photo data.
 * @param photoData Buffer of image data
 * @param fname filename prefix
 * @param ext filename extension
 * @returns resized buffer of image data
 * @throws if image cannot be resized
 */
const resizePhoto = async function (photoData, fname, ext) {
    let newPhotoData = photoData;
    let width = 100;
    let height = 125;
    let resizeImage = true;
    if (fname === 'tiny') {
        width = 75;
        height = 100;
    }
    else if (fname === 'small') {
        width = 100;
        height = 125;
    }
    else if (fname === 'medium') {
        width = 400;
        height = 500;
    }
    else if (fname === 'large') {
        width = 600;
        height = 750;
    }
    else if (fname === 'full' || fname === 'photo') {
        resizeImage = false; // Don't resize original photo size
    }
    if (resizeImage === true) {
        if (ext === 'webp') {
            let photo = await jimp_1.default.read(photoData);
            photo = await photo.cover(width, height);
            // photo = await photo.quality(70);
            photo.getBuffer(jimp_1.default.MIME_JPEG, (err, buffer) => {
                newPhotoData = buffer;
            });
            // await new sharp(photoData)
            //   .resize(width, height)
            //   .webp({ quality: 70 })
            //   .withMetadata()
            //   .toBuffer()
            //   .then((data) => {
            //     newPhotoData = data;
            //   });
        }
        else {
            let photo = await jimp_1.default.read(photoData);
            photo = await photo.cover(width, height);
            // photo = await photo.quality(70);
            photo.getBuffer(jimp_1.default.MIME_JPEG, (err, buffer) => {
                newPhotoData = buffer;
            });
            // await sharp(photoData)
            //   .resize({ width: width, height: height, fit: sharp.fit.cover })
            //   .jpeg({ quality: 80 })
            //   .withMetadata()
            //   .toBuffer()
            //   .then((data) => {
            //     newPhotoData = data;
            //   });
        }
    }
    else {
        if (ext === 'webp') {
            let photo = await jimp_1.default.read(photoData);
            // photo = await photo.quality(80);
            photo.getBuffer(jimp_1.default.MIME_JPEG, (err, buffer) => {
                newPhotoData = buffer;
            });
            // await sharp(photoData)
            //   .webp({ quality: 80 })
            //   .withMetadata()
            //   .toBuffer()
            //   .then((data) => {
            //     newPhotoData = data;
            //   });
        }
        else {
            // Return the original photo unmodified
        }
    }
    return newPhotoData;
};
exports.resizePhoto = resizePhoto;
