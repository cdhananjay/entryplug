class ApiError {
	success: boolean;
	statusCode: number;
	message: string;
	errors: { field: string; message: string }[];
	constructor(
		statusCode: number,
		message: string,
		errors: { field: string; message: string }[] = [],
	) {
		this.success = false;
		this.statusCode = statusCode;
		this.message = message;
		this.errors = errors;
	}
}

export { ApiError };
