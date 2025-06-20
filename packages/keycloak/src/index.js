import KcAdminClient from '@keycloak/keycloak-admin-client';
import * as dotenv from 'dotenv';
import { readFile } from 'node:fs/promises';
import { z } from 'zod';
// dotenv.config({ path: './.env' }); // load local .env file
dotenv.config({ path: '../../scripts/temp_env' });

export const AppSettingsSchema = z.object({
  KEYCLOAK_ADMIN_USER: z.string().min(1),
  KEYCLOAK_ADMIN_PASSWORD: z.string().min(1),
  KEYCLOAK_HOST_URL: z.string().url(),
  KEYCLOAK_HOST_PORT: z.string().optional(),
  KEYCLOAK_HTTP_RELATIVE_PATH: z.string().min(1),
  KEYCLOAK_REALM_AZURE_CLIENT_ID: z.string().min(36),
  KEYCLOAK_REALM_AZURE_CLIENT_SECRET: z.string().min(40),
});

// ==============================================================
// https://www.keycloak.org/docs-api/23.0.6/rest-api/index.html
// https://www.youtube.com/watch?v=LYF-NLHD2uQ
// https://www.youtube.com/watch?v=S1EJeK0A_Mo
// https://www.youtube.com/watch?v=YPkyPHzRcFo - securing vue app with keycloak
// ==============================================================

const appConfig = AppSettingsSchema.parse(process.env); // This throws if the config isn't correctly formed
// console.log(appConfig);

const realmFile = '../../keycloak/settings/realm.json';
const clientsFile = '../../keycloak/settings/clients.json';
const identityProvidersFile = '../../keycloak/settings/identity-providers.json';

const main = async () => {
  let keycloakRealmInfo = undefined;
  let keycloakIdentityProvidersInfo = undefined;
  let keycloakClientsInfo = undefined;

  try {
    keycloakRealmInfo = JSON.parse(await readFile(realmFile, { encoding: 'utf8', flag: 'r' }));
    keycloakIdentityProvidersInfo = JSON.parse(await readFile(identityProvidersFile, { encoding: 'utf8', flag: 'r' }));
    keycloakClientsInfo = JSON.parse(await readFile(clientsFile, { encoding: 'utf8', flag: 'r' }));
  } catch (e) {
    console.error(e);
    process.exit(1);
  }
  const REALM_NAME = keycloakRealmInfo.realm || '';
  console.log(`Realm Name in Realm config file : ${REALM_NAME}`);

  if (!REALM_NAME) {
    console.log('------------------------------------------------------------------------');
    console.log(`No realm name found in ${realmFile} file.`);
    console.log('The script exits here!');
    console.log('------------------------------------------------------------------------');
    process.exit(1);
  }

  const kcConfig = {
    baseUrl: `${appConfig.KEYCLOAK_HOST_URL}${appConfig.KEYCLOAK_HOST_PORT ? ':' + appConfig.KEYCLOAK_HOST_PORT : ''}${
      appConfig.KEYCLOAK_HTTP_RELATIVE_PATH
    }`,
    realmName: 'master',
  };
  // console.log(kcConfig);
  const kcAdminClient = new KcAdminClient(kcConfig);

  try {
    const credentials = {
      username: appConfig.KEYCLOAK_ADMIN_USER,
      password: appConfig.KEYCLOAK_ADMIN_PASSWORD,
      //clientSecret?: string;
      grantType: 'password',
      clientId: 'admin-cli',
    };
    // console.log(credentials)
    // @ts-expect-error
    await kcAdminClient.auth(credentials);
  } catch (e) {
    console.error(e);
    console.error('Unable to authenticate with keycloak');
    process.exit(1);
  }

  // See if the realm exists. If not, create it
  let realm = await kcAdminClient.realms.findOne({ realm: REALM_NAME });
  if (realm) {
    console.debug('Keycloak realm already exists.');
    process.exit(0);
    // console.debug('Deleting keycloak realm');
    // await kcAdminClient.realms.del({ realm: REALM_NAME });
    // realm = await kcAdminClient.realms.findOne({ realm: REALM_NAME });
  }
  if (!realm) {
    console.log('Creating Keycloak realm');
    await kcAdminClient.realms.create(keycloakRealmInfo);
    realm = await kcAdminClient.realms.findOne({ realm: REALM_NAME });
  }
  kcAdminClient.realmName = REALM_NAME; // Set the realm we are working on

  let identityProviders = await kcAdminClient.identityProviders.find({ realm: REALM_NAME });
  if (identityProviders) {
    // @ts-ignore
    for (const newidProv of keycloakIdentityProvidersInfo.identityProviders) {
      const found = identityProviders.some((provider) => {
        return provider.alias === newidProv.alias;
      });
      if (!found) {
        newidProv.config.clientId = appConfig.KEYCLOAK_REALM_AZURE_CLIENT_ID;
        newidProv.config.clientSecret = appConfig.KEYCLOAK_REALM_AZURE_CLIENT_SECRET;
        await kcAdminClient.identityProviders.create({ realm: REALM_NAME, ...newidProv });
      }
    }
  }
  // Re-read the identity providers to get the full list
  identityProviders = await kcAdminClient.identityProviders.find({ realm: REALM_NAME });

  // See if the clients exist.  If not, create them
  let clients = await kcAdminClient.clients.find({ realm: REALM_NAME });
  // console.log(clients)
  // See if the clients in the file exist in keycloak. If not, insert them into Keycloak
  if (clients) {
    // @ts-ignore
    for (const newClient of keycloakClientsInfo.clients) {
      const found = clients.some((kcClient) => {
        return kcClient.clientId === newClient.clientId;
      });
      if (!found) {
        const newClientData = Object.assign({}, { realm: REALM_NAME, ...newClient });
        delete newClientData.roles; // Remove this from the client data since it isn't part of the create client payload
        const createdClient = await kcAdminClient.clients.create(newClientData);
        newClient.id = createdClient.id; // Save off the newly created ID
        if (newClient.roles && newClient.roles.length) {
          const newClientRoles = [...newClient.roles]; // Save the roles so we can insert them
          for (const role of newClientRoles) {
            role.id = createdClient.id;
            try {
              // @ts-ignore
              const id = await kcAdminClient.clients.createRole(role);
              // console.log(id);
            } catch (e) {
              // @ts-ignore
              console.error(e.responseData);
              // console.error(e)
              process.exit(1);
            }
          }
        }
      }
    }
  }
  // Re-read the clients to make sure we have the total list
  clients = await kcAdminClient.clients.find({ realm: REALM_NAME });
  for (const client of clients) {
    try {
      if (client.id) {
        // @ts-ignore
        const clientRoles = await kcAdminClient.clients.listRoles({ realm: REALM_NAME, id: client.id });
        // console.log(clientRoles);
      }
    } catch (e) {
      // @ts-ignore
      console.warn(e.responseData);
      // console.error(e)
      // process.exit(1)
    }
  }

  // const executions = await kcAdminClient.authenticationManagement.getExecutions({ flow: 'browser' });
  // // console.log(executions);
  // if (executions && executions.length) {
  //   for (let ex of executions) {
  //     if (ex.providerId === 'identity-provider-redirector') {
  //       // console.log(ex);
  //       if (ex.authenticationConfig) {
  //         const config = await kcAdminClient.authenticationManagement.getConfig({ id: ex.authenticationConfig });

  //         if (config && config.id) {
  //           console.log('Updating identity provider redirector config');
  //           await kcAdminClient.authenticationManagement.updateConfig({
  //             id: ex.authenticationConfig,
  //             alias: 'microsoft',
  //             config: {
  //               defaultProvider: 'microsoft',
  //             },
  //           });
  //         }
  //       } else {
  //         console.log('Creating identity provider redirector config');
  //         await kcAdminClient.authenticationManagement.createConfig({
  //           id: ex.id,
  //           alias: 'microsoft',
  //           config: {
  //             defaultProvider: 'microsoft',
  //           },
  //         });
  //       }
  //       break;
  //     }
  //   }
  // }

  // const newrole = await kcAdminClient.roles.create({ name: 'for-delete' });
  // console.log(newrole);
  // const clientRoles = await kcAdminClient.roles.find({ realm: REALM_NAME });
  // console.log(clientRoles);
  process.exit(0);
};

try {
  main();
} catch (e) {
  console.error(e);
}
