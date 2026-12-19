import type {
	IAuthenticateGeneric,
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class AgentsvcApi implements ICredentialType {
	name = 'agentsvcApi';

	displayName = 'agentsvc.io API';

	icon: Icon = {
		light: 'file:../icons/agentsvc.svg',
		dark: 'file:../icons/agentsvc.dark.svg',
	};

	documentationUrl = 'https://agentsvc.io/start';

	properties: INodeProperties[] = [
		{
			displayName: 'API Token',
			name: 'apiToken',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description:
				'Prepaid credit token (sent as Bearer token). Get one with $0.10 free start credit at https://agentsvc.io/start.',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiToken}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: 'https://agentsvc.io',
			url: '/api/v1/credits',
			method: 'GET',
		},
	};
}
