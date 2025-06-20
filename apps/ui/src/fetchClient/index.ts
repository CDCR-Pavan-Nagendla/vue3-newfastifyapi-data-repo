import { logger as mainLogger } from '@/logger';
import KeyCloakService from '@/security/keycloakService';
// import createError from 'http-errors';
import { StatusCodes } from 'http-status-codes';

const logger = mainLogger.getSubLogger({ name: 'fetchClient:index' });

const baseURL = '/api';

export const apiFetch = {
  get,
  getImageURL,
  post,
  patch,
  delete: _delete,
};

export type FetchOptions = {
  timeout?: number;
  query?: object;
  body?: string;
} & RequestInit;

async function getDefaultOptions(
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  options: FetchOptions
): Promise<FetchOptions> {
  const accessToken = KeyCloakService.GetAccesToken();
  if (!accessToken) {
    console.log('Unable to get a keycloak access token for the API servers');
    // throw createError(StatusCodes.UNAUTHORIZED, 'Unable to get a keycloak access token for the API servers');
  }
  const defaultOptions = {
    method: method,
    timeout: 30000,
    headers: { 'Content-Type': 'application/json', accept: 'application/json', Authorization: 'Bearer ' + accessToken },
  };
  const requestOptions = <FetchOptions>Object.assign({}, defaultOptions, options);
  requestOptions.method = method; // Ensure the method is properly set
  return requestOptions;
}

function normalizeURLOptions(url: string | URL, options: FetchOptions) {
  const requestOptions = <FetchOptions>Object.assign({}, options);
  if (requestOptions.timeout === undefined) {
    requestOptions.timeout = 5000;
  }
  if (requestOptions.headers === undefined) {
    requestOptions.headers = {};
  }

  // debugger;
  // let fetchURL = new URL(url);
  // if (options.query) {
  //   const tempURL = new URL(url);
  //   const finalparams = new URLSearchParams([
  //     ...Array.from(tempURL.searchParams.entries()), // [["a","hello"],["b","world"]]
  //     ...Object.entries(options.query), // [["c","a"],["d","2"],["e","false"]]
  //   ]).toString();
  //   fetchURL = new URL(`${tempURL.origin}${tempURL.pathname}?${finalparams}`);
  // }
  // console.log(fetchURL.href);

  let hostURL: URL;
  try {
    if (typeof url === 'string') {
      if (!url.toLocaleLowerCase().includes('http')) {
        hostURL = new URL(window.location.origin + (url.startsWith('/') ? url : '/' + url));
        if (baseURL) {
          const pathname = hostURL.pathname;
          hostURL.pathname = baseURL + pathname;
        }
      } else {
        hostURL = new URL(url);
      }
    } else {
      hostURL = url;
    }

    if (options.query) {
      const finalparams = new URLSearchParams([
        ...Array.from(hostURL.searchParams.entries()),
        ...Object.entries(options.query),
      ]).toString();
      hostURL = new URL(`${hostURL.origin}${hostURL.pathname}?${finalparams}`);
      delete options.query;
    }
  } catch (error) {
    logger.error(error);
    throw error;
  }
  return {
    url: hostURL,
    options: requestOptions,
  };
}

async function fetchData(type: 'DATA' | 'IMAGE', url: string | URL, options: FetchOptions): Promise<Response> {
  const requestOptions = normalizeURLOptions(url, options);

  logger.debug({
    message: 'onRequest',
    method: requestOptions.options.method,
    timeout: requestOptions.options.timeout,
    origin: requestOptions.url.origin,
    pathname: requestOptions.url.pathname,
    query: requestOptions.url.search,
    headers: requestOptions.options.headers,
  });

  const controller = new AbortController();
  const signal = controller.signal;
  options.signal = signal;

  // Cancel the fetch request after so many msecs
  setTimeout(() => controller.abort(), options.timeout);

  try {
    // logger.silly({ url: requestOptions.url, options: requestOptions.options });
    const t0 = performance.now();
    const response = await fetch(requestOptions.url, requestOptions.options);
    const t1 = performance.now();

    if (!response.ok) {
      logger.warn({
        message: 'onResponseError',
        method: requestOptions.options.method,
        origin: requestOptions.url.origin,
        pathname: requestOptions.url.pathname,
        query: requestOptions.url.search,
        statusCode: response.status,
        statusText: response.statusText,
        responseTime: `${t1 - t0} milliseconds.`,
      });
    }
    logger.debug({
      message: 'onResponse',
      method: requestOptions.options.method,
      origin: requestOptions.url.origin,
      pathname: requestOptions.url.pathname,
      query: requestOptions.url.search,
      statusCode: response.status,
      statusText: response.statusText,
      responseTime: `${t1 - t0} milliseconds.`,
    });
    return response;
  } catch (error) {
    logger.warn({
      message: 'onResponseError',
      method: requestOptions.options.method,
      origin: requestOptions.url.origin,
      pathname: requestOptions.url.pathname,
      query: requestOptions.url.search,
      // @ts-expect-error
      statusCode: error.code || '',
      // @ts-expect-error
      statusText: error.message || '',
    });
    throw error;
  }
}

async function callFetchJSON(url: string | URL, options: FetchOptions): Promise<JSON> {
  // This throws if data not received so we don't have to recatch it.
  const response = await fetchData('DATA', url, options);
  // const text = await response.text();
  // const data = text && JSON.parse(text);
  const data = response.json();
  return data;
}

async function callFetchImageURL(url: string | URL, options: FetchOptions): Promise<string> {
  // This throws if data not received so we don't have to recatch it.
  const response = await fetchData('IMAGE', url, options);
  const blob = await response.blob();
  const newURL = URL.createObjectURL(blob);
  logger.debug(`Image Object URL->${newURL}`);
  return newURL;
}

/**
 *
 * @param url Url to fetch from
 * @param options optional parameters supported by the fetch library
 * @returns promise that resolves to the returned data
 * @throws if the call doesn't return a 2XX code
 */
async function get(url: string | URL, options: FetchOptions = {}) {
  const fetchOptions = await getDefaultOptions('GET', options);
  return callFetchJSON(url, fetchOptions);
}

async function getImageURL(url: string | URL, options: FetchOptions = {}): Promise<string> {
  if (!url) {
    return '';
  }
  const fetchOptions = await getDefaultOptions('GET', options);
  return callFetchImageURL(url, fetchOptions);
}

async function post(url: string | URL, options: FetchOptions = {}) {
  const fetchOptions = await getDefaultOptions('POST', options);
  return callFetchJSON(url, fetchOptions);
}

async function patch(url: string | URL, options: FetchOptions = {}) {
  const fetchOptions = await getDefaultOptions('PATCH', options);
  return callFetchJSON(url, fetchOptions);
}

// prefixed with underscored because delete is a reserved word in javascript
async function _delete(url: string | URL, options: FetchOptions = {}) {
  const fetchOptions = await getDefaultOptions('DELETE', options);
  return callFetchJSON(url, fetchOptions);
}
