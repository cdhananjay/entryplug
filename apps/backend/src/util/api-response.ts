class ApiResponse {
	success: boolean;
	statusCode: number;
	data: unknown;

	constructor(statusCode: number, data: unknown = null) {
		this.success = true;
		this.statusCode = statusCode;
		this.data = data;
	}
}

type Pagination = {
	page: number;
	offset: number;
	pageSize: number;
	totalPages: number;
	totalItems: number;
};

class PaginatedApiResponse extends ApiResponse {
	pagination: Pagination;
	constructor(
		statusCode: number,
		pagination: Pagination,
		data: unknown = null,
	) {
		super(statusCode, data);
		this.pagination = pagination;
	}
}

export { ApiResponse, PaginatedApiResponse };
