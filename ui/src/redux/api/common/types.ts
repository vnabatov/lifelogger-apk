export interface IUserItem {
  id: string;
  name: string;
}

export interface IUser {
  items: IUserItem[];
  totalAmount: number;
}

export interface IEntitiesResponse {
  items: string[];
  totalAmount: number;
}
