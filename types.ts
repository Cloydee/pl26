
export interface CategoryMedals {
  gold: number;
  silver: number;
  bronze: number;
  total: number;
}

export interface Delegation {
  id: string;
  name: string;
  gold: number;
  silver: number;
  bronze: number;
  total: number;
  color: string;
  elementary: CategoryMedals;
  secondary: CategoryMedals;
}

export interface SportMedal {
  gold: number;
  silver: number;
  bronze: number;
}

export interface SportData {
  [sportName: string]: {
    [districtId: string]: SportMedal;
  };
}

export interface NewsUpdate {
  id: string;
  time: string;
  content: string;
  category: 'Update' | 'Breaking' | 'Result';
}

export type SortField = 'gold' | 'total' | 'name';
