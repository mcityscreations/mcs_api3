const DEFAULT_ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'video/mp4'];
export function validateMimeType(
	mimeType: string,
	allowedMimeTypes: readonly string[] = DEFAULT_ALLOWED_MIME_TYPES,
): boolean {
	return allowedMimeTypes.includes(mimeType);
}
