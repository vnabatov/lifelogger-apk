import { createApi } from '@reduxjs/toolkit/query/react';
import customFetchBase from 'redux/api/common/customFetchBase';
import { IUser } from 'redux/api/common/types';

export const usersApi = createApi({
  reducerPath: 'usersApi',
  baseQuery: customFetchBase,
  endpoints: (builder) => ({
    loadusers: builder.query<IUser, void>({
      query: () => 'users'
    })
  })
});

export const { useLoadusersQuery, useLazyLoadusersQuery } = usersApi;
