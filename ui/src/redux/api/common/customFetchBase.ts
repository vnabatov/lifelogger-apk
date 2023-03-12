import {
  BaseQueryFn,
  FetchArgs,
  fetchBaseQuery,
  FetchBaseQueryError
} from '@reduxjs/toolkit/query';

export const REQUEST_PREFIX = '/api/v1';
const baseUrl = process.env.ROOT_API_URL || REQUEST_PREFIX;

const DISPLAYING_FETCH_PROGRESS_TIMEOUT = 500;
let clearFetchProgressTimeout: ReturnType<typeof setTimeout>;

const before = () => {
  if (clearFetchProgressTimeout) {
    clearTimeout(clearFetchProgressTimeout);
  }

  document.body.classList.add('fetch-data-on');
};
const after = () => {
  clearFetchProgressTimeout = setTimeout(() => {
    document.body.classList.remove('fetch-data-on');
  }, DISPLAYING_FETCH_PROGRESS_TIMEOUT);
};

const baseQuery = fetchBaseQuery({
  baseUrl
  // prepareHeaders: (headers, { getState }) => {
  //   const token = getState().userState.token;
  //   if (token) {
  //      headers.set('authorization', `Bearer ${token}`)
  //      return headers
  //    }
  //   return headers;
  // }
});

const customFetchBase: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  before();
  const result = await baseQuery(args, api, extraOptions);
  after();

  return result;
};

export default customFetchBase;
