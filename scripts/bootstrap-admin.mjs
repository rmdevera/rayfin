import { readFile } from 'node:fs/promises';
import { createFunctionsApi } from '@microsoft/rayfin-functions';
import { ApiClient } from '@microsoft/rayfin-lib';

const deploymentFile = new URL('../.deployments.json', import.meta.url);

function requiredEnvironment(name) {
	const value = process.env[name]?.trim();
	if (!value) {
		throw new Error(`${name} is required.`);
	}
	return value;
}

async function getClientConfiguration() {
	if (process.env.RAYFIN_PUBLIC_API_URL && process.env.RAYFIN_PUBLIC_PUBLISHABLE_KEY) {
		return {
			baseUrl: requiredEnvironment('RAYFIN_PUBLIC_API_URL'),
			publishableKey: requiredEnvironment('RAYFIN_PUBLIC_PUBLISHABLE_KEY'),
		};
	}

	const deployments = JSON.parse(await readFile(deploymentFile, 'utf8'));
	const activeName = deployments.active;
	const active = deployments.deployments?.[activeName];
	if (!active?.fabricApiUrl || !active.publishableKey) {
		throw new Error('Rayfin client configuration is missing. Set RAYFIN_PUBLIC_API_URL and RAYFIN_PUBLIC_PUBLISHABLE_KEY.');
	}

	return { baseUrl: active.fabricApiUrl, publishableKey: active.publishableKey };
}

async function main() {
	const accessToken = requiredEnvironment('RAYFIN_ACCESS_TOKEN');
	const configuration = await getClientConfiguration();
	const apiClient = new ApiClient({
		...configuration,
		getAccessToken: () => accessToken,
	});
	const functions = createFunctionsApi(apiClient);

	const result = await functions.temporaryRepairAdministrator.invoke({
		_input: {},
	});
	const userRole = result.userRole;

	console.log('Bootstrap succeeded.');
	console.log(`UserRole email: ${userRole.email}`);
	console.log(`UserRole role: ${userRole.role}`);
	console.log(`UserRole active: ${userRole.active}`);
	console.log(JSON.stringify(result, null, 2));
}

main().catch((error) => {
	console.error('Bootstrap failed:');
	console.error(error instanceof Error ? error.stack ?? error.message : error);
	process.exitCode = 1;
});
