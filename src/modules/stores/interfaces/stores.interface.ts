import { IDateRangeFilter } from '../../../common/schemas/dates.schema.js';

export abstract class StoreAdapter {
	abstract uploadProduct(): void;
	abstract updateProduct(): void;
	abstract uploadProductImage(): void;

	abstract getProductCategories(): void;
	abstract getProductAttributes(): void;
	abstract getOrderDetails(
		elementID: number,
		elementType: 'invoice' | 'order',
	): Promise<unknown>;

	abstract getLastInvoices(): Promise<unknown>;
	abstract getInvoicesByDatePeriod(
		dateFilter: IDateRangeFilter,
	): Promise<unknown>;
}
