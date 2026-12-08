class ApiError {
	success: boolean;
	statusCode: number;
	message: string;

	constructor(statusCode: number, message: string) {
		this.success = false;
		this.statusCode = statusCode;
		this.message = message;
	}
}

export { ApiError };
