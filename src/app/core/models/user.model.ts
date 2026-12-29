export interface User {
  id: string;
  email: string;
  name: string;
  currency: string;
  theme: string;
  /** UI style (shape/effects), independent from the theme (colors). */
  uiStyle?: 'luminoso' | 'minimal' | 'sereno';
  language: string;
  createdAt: string;
  updatedAt: string;
}

