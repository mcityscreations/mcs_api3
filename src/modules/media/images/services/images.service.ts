import { Injectable } from '@nestjs/common';

@Injectable()
export class ImagesService {
	public async resizeImage(
		file: Express.Multer.File,
		width: number,
		height: number,
	): Promise<Buffer> {
		// Implement image resizing logic here
		return Buffer.from([]);
	}
}
