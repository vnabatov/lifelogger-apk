import { createApi } from '@reduxjs/toolkit/query/react';
import customFetchBase from 'redux/api/common/customFetchBase';
import { IEntitiesResponse } from 'redux/api/common/types';

export const entitiesApi = createApi({
  reducerPath: 'entitiesApi',
  baseQuery: customFetchBase,
  endpoints: (builder) => ({
    loadEntities: builder.query<IEntitiesResponse, void>({
      query: () => 'entities'
    })
  })
});

export const { useLoadEntitiesQuery, useLazyLoadEntitiesQuery } = entitiesApi;
