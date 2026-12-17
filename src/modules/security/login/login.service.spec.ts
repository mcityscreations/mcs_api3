import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { scryptSync } from 'node:crypto';
import type { IUser } from '../../identity/users/types/user.interface.js';
import type { UserRole } from '../../identity/roles/interfaces/roles.interface.js';
import { UsersService } from '../../identity/users/users.service.js';
import { WinstonLoggerService } from '../../../system/logger/logger-service/winston-logger.service.js';
import { JwtService } from '../jwt/jwt.service.js';
import { LoginService } from './login.service.js';

describe('LoginService', () => {
	const username = 'test-user';
	const password = 'correct-password';
	const salt = 'test-salt';
	const credentials = {
		passwordHash: scryptSync(password, salt, 64).toString('hex'),
		passwordSalt: salt,
	};
	const user: IUser = {
		idPublic: 'user-id',
		username,
		idPerson: 'person-id',
		isAccountActive: true,
		role: { id: 1, title: 'ARTIST' },
		createdAt: new Date('2024-01-01'),
		updatedAt: new Date('2024-01-01'),
	};

	let service: LoginService;
	let users: {
		getUserByUsername: jest.Mock<UsersService['getUserByUsername']>;
		getUserPasswordByUsername: jest.Mock<
			UsersService['getUserPasswordByUsername']
		>;
	};
	let jwt: { createToken: jest.Mock<JwtService['createToken']> };
	let logger: { error: jest.Mock };

	beforeEach(async () => {
		users = {
			getUserByUsername: jest
				.fn<UsersService['getUserByUsername']>()
				.mockResolvedValue(user),
			getUserPasswordByUsername: jest
				.fn<UsersService['getUserPasswordByUsername']>()
				.mockResolvedValue(credentials),
		};
		jwt = {
			createToken: jest
				.fn<JwtService['createToken']>()
				.mockReturnValue({ token: 'signed-token' }),
		};
		logger = { error: jest.fn() };

		const module = await Test.createTestingModule({
			providers: [
				LoginService,
				{ provide: UsersService, useValue: users },
				{ provide: JwtService, useValue: jwt },
				{ provide: WinstonLoggerService, useValue: logger },
			],
		}).compile();

		service = module.get(LoginService);
	});

	describe('authenticateUser', () => {
		it('returns the authenticated username and role for a matching password', async () => {
			await expect(
				service.authenticateUser(username, password),
			).resolves.toEqual({ username, role: 'ARTIST' });
			expect(users.getUserByUsername).toHaveBeenCalledWith(username);
			expect(users.getUserPasswordByUsername).toHaveBeenCalledWith(username);
			expect(logger.error).not.toHaveBeenCalled();
		});

		it.each([
			['', password],
			['   ', password],
			[username, ''],
			[username, '  '],
		])('rejects missing or blank inputs', async (inputUser, inputPassword) => {
			await expect(
				service.authenticateUser(inputUser, inputPassword),
			).rejects.toBeInstanceOf(BadRequestException);
			expect(users.getUserByUsername).not.toHaveBeenCalled();
		});

		it('rejects an unknown user before looking up credentials', async () => {
			users.getUserByUsername.mockResolvedValue(null);

			await expect(
				service.authenticateUser(username, password),
			).rejects.toThrow(UnauthorizedException);
			expect(users.getUserPasswordByUsername).not.toHaveBeenCalled();
			expect(logger.error).not.toHaveBeenCalled();
		});

		it('rejects an inactive account before looking up credentials', async () => {
			users.getUserByUsername.mockResolvedValue({
				...user,
				isAccountActive: false,
			});

			await expect(
				service.authenticateUser(username, password),
			).rejects.toThrow('Votre compte a été désactivé.');
			expect(users.getUserPasswordByUsername).not.toHaveBeenCalled();
		});

		it.each([
			null,
			{ passwordHash: '', passwordSalt: salt },
			{ passwordHash: credentials.passwordHash, passwordSalt: '' },
		])('rejects missing credentials', async (storedCredentials) => {
			users.getUserPasswordByUsername.mockResolvedValue(storedCredentials);

			await expect(
				service.authenticateUser(username, password),
			).rejects.toThrow(UnauthorizedException);
			expect(logger.error).not.toHaveBeenCalled();
		});

		it('rejects an incorrect password', async () => {
			await expect(
				service.authenticateUser(username, 'wrong-password'),
			).rejects.toThrow(UnauthorizedException);
			expect(logger.error).not.toHaveBeenCalled();
		});

		it('logs and rejects an invalid role after password verification', async () => {
			users.getUserByUsername.mockResolvedValue({
				...user,
				role: { id: 99, title: 'INVALID' },
			});

			await expect(
				service.authenticateUser(username, password),
			).rejects.toThrow('Rôle utilisateur invalide.');
			expect(logger.error).toHaveBeenCalledTimes(1);
			expect(logger.error).toHaveBeenCalledWith(
				`Rôle invalide récupéré pour l'utilisateur : ${username}. ID rôle : 99`,
			);
		});

		it('logs and propagates unexpected dependency errors', async () => {
			const error = new Error('database unavailable');
			users.getUserPasswordByUsername.mockRejectedValue(error);

			await expect(service.authenticateUser(username, password)).rejects.toBe(
				error,
			);
			expect(logger.error).toHaveBeenCalledWith(
				`Critical error during authentication of ${username}: Error: database unavailable`,
			);
		});
	});

	describe('generateFinalToken', () => {
		it.each<UserRole>(['ADMIN', 'ARTIST', 'PROVIDER', 'VISITOR'])(
			'generates a token for the %s role',
			(role) => {
				expect(service.generateFinalToken(username, role)).toEqual({
					username,
					role,
					jwt_token: 'signed-token',
				});
				expect(jwt.createToken).toHaveBeenCalledWith({ username, role });
			},
		);

		it('rejects an empty username without creating a token', () => {
			expect(() => service.generateFinalToken('', 'ARTIST')).toThrow(
				BadRequestException,
			);
			expect(jwt.createToken).not.toHaveBeenCalled();
		});

		it.each(['', 'INVALID'])(
			'rejects a missing or invalid role without creating a token',
			(role) => {
				expect(() =>
					service.generateFinalToken(username, role as UserRole),
				).toThrow(BadRequestException);
				expect(jwt.createToken).not.toHaveBeenCalled();
			},
		);

		it('propagates token generation errors', () => {
			const error = new Error('signing failed');
			jwt.createToken.mockImplementation(() => {
				throw error;
			});

			expect(() => service.generateFinalToken(username, 'ARTIST')).toThrow(
				error,
			);
		});
	});
});
