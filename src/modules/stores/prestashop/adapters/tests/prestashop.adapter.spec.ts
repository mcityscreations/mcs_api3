import { Test } from '@nestjs/testing';
import {
	afterEach,
	beforeEach,
	describe,
	expect,
	it,
	jest,
} from '@jest/globals';
import axios, { AxiosHeaders } from 'axios';
import { PeopleService } from '../../../../content/people/people.service.js';
import { CountryService } from '../../../../content/taxonomy/country/service/country.service.js';
import { InternalError } from '../../../../../system/errors/index.js';
import { WinstonLoggerService } from '../../../../../system/logger/logger-service/winston-logger.service.js';
import { StoresRepository } from '../../../repository/stores.repository.js';
import { PrestashopConfigService } from '../../configs/prestashop.config.js';
import { PrestashopAdapter } from '../prestashop.adapter.js';

describe('PrestashopAdapter.getLastInvoices', () => {
	const apiUrl = 'https://store.example.test/api';
	const authorizationKey = 'Basic test-key';
	const multipleInvoices = `
		<prestashop>
			<order_invoices>
				<order_invoice><id>43</id><id_order>20</id_order><number>100</number></order_invoice>
				<order_invoice><id>44</id><id_order>21</id_order><number>101</number></order_invoice>
			</order_invoices>
		</prestashop>`;
	const singleInvoice = `
		<prestashop>
			<order_invoices>
				<order_invoice><id>43</id><id_order>20</id_order><number>100</number></order_invoice>
			</order_invoices>
		</prestashop>`;

	let adapter: PrestashopAdapter;
	let repository: {
		getLastPrestashopInvoiceID: jest.Mock<
			StoresRepository['getLastPrestashopInvoiceID']
		>;
	};
	let get: jest.Spied<typeof axios.get>;

	beforeEach(async () => {
		repository = {
			getLastPrestashopInvoiceID:
				jest.fn<StoresRepository['getLastPrestashopInvoiceID']>(),
		};
		get = jest.spyOn(axios, 'get');

		const module = await Test.createTestingModule({
			providers: [
				PrestashopAdapter,
				{
					provide: PrestashopConfigService,
					useValue: { url: apiUrl, authorizationKey },
				},
				{ provide: WinstonLoggerService, useValue: { log: jest.fn() } },
				{ provide: StoresRepository, useValue: repository },
				{ provide: PeopleService, useValue: {} },
				{ provide: CountryService, useValue: {} },
			],
		}).compile();
		adapter = module.get(PrestashopAdapter);
	});

	afterEach(() => {
		jest.restoreAllMocks();
	});

	function respondWith(xml: string) {
		get.mockResolvedValue({
			data: xml,
			status: 200,
			statusText: 'OK',
			headers: {},
			config: { headers: new AxiosHeaders() },
		});
	}

	it('fetches all invoices from ID 1 and maps multiple XML records', async () => {
		repository.getLastPrestashopInvoiceID.mockResolvedValue(0);
		respondWith(multipleInvoices);

		await expect(adapter.getLastInvoices()).resolves.toEqual([
			{ id: '43', source_system: 'prestashop' },
			{ id: '44', source_system: 'prestashop' },
		]);
		expect(repository.getLastPrestashopInvoiceID).toHaveBeenCalledTimes(1);
		expect(get).toHaveBeenCalledTimes(1);
		expect(get).toHaveBeenCalledWith(`${apiUrl}/order_invoices`, {
			params: { 'filter[id]': '[1, 999999]', display: 'full' },
			paramsSerializer: { indexes: null },
			headers: { Authorization: authorizationKey },
		});
	});

	it('fetches after the last stored ID and maps a single XML record', async () => {
		repository.getLastPrestashopInvoiceID.mockResolvedValue(42);
		respondWith(singleInvoice);

		await expect(adapter.getLastInvoices()).resolves.toEqual([
			{ id: '43', source_system: 'prestashop' },
		]);
		expect(get).toHaveBeenCalledTimes(1);
		expect(get).toHaveBeenCalledWith(`${apiUrl}/order_invoices`, {
			params: { 'filter[id]': '[43, 999999]', display: 'full' },
			headers: { Authorization: authorizationKey },
		});
	});

	it.each([0, 42])(
		'returns an empty list for an empty response when the last ID is %i',
		async (lastId) => {
			repository.getLastPrestashopInvoiceID.mockResolvedValue(lastId);
			respondWith('<prestashop><order_invoices/></prestashop>');

			await expect(adapter.getLastInvoices()).resolves.toEqual([]);
		},
	);

	it.each([0, 42])(
		'wraps HTTP failures when the last ID is %i',
		async (lastId) => {
			repository.getLastPrestashopInvoiceID.mockResolvedValue(lastId);
			get.mockRejectedValue(new Error('Network error'));

			await expect(adapter.getLastInvoices()).rejects.toEqual(
				new InternalError(
					'Error fetching invoices from PrestaShop: Error: Network error',
				),
			);
		},
	);

	it.each([0, 42])(
		'wraps invalid invoice data when the last ID is %i',
		async (lastId) => {
			repository.getLastPrestashopInvoiceID.mockResolvedValue(lastId);
			respondWith(
				'<prestashop><order_invoices><order_invoice><id>43</id></order_invoice></order_invoices></prestashop>',
			);
			const logError = jest
				.spyOn(console, 'error')
				.mockImplementation(() => {});

			await expect(adapter.getLastInvoices()).rejects.toEqual(
				new InternalError(
					'Error fetching invoices from PrestaShop: InternalServerErrorException: Invalid invoice list data format received from PrestaShop',
				),
			);
			expect(logError).toHaveBeenCalledTimes(1);
		},
	);

	it('propagates repository failures without making an HTTP request', async () => {
		const error = new Error('Database unavailable');
		repository.getLastPrestashopInvoiceID.mockRejectedValue(error);

		await expect(adapter.getLastInvoices()).rejects.toBe(error);
		expect(get).not.toHaveBeenCalled();
	});
});
