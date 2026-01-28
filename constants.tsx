
import React from 'react';
import { Delegation } from './types';

const emptyCategory = () => ({ gold: 0, silver: 0, bronze: 0, total: 0 });

/**
 * GOOGLE SHEET LIVE BACKEND SETTINGS
 */
export const GOOGLE_SHEET_CONFIG = {
  sheetId: '1MJwkmkBHxNfYG-WLkoGC8F3on1m-yWk-L5Ai1m8dfMM', 
  // Your provided Apps Script Web App URL
  scriptUrl: 'https://script.google.com/macros/s/AKfycbwNmlzI0pCxlhx0xV3XNHMXCXC-LBmr652XTka7Ie2mLH9yUuN-6A97biNIZ21TeoyB/exec', 
  refreshInterval: 15000, 
  enabled: true
};

export const INITIAL_DATA: Delegation[] = [
  { id: '2', name: 'DISTRICT OF CATARMAN', gold: 0, silver: 0, bronze: 0, total: 0, color: '#ef4444', elementary: emptyCategory(), secondary: emptyCategory() },
  { id: '5', name: 'DISTRICT OF GUINSILIBAN', gold: 0, silver: 0, bronze: 0, total: 0, color: '#3b82f6', elementary: emptyCategory(), secondary: emptyCategory() },
  { id: '3', name: 'DISTRICT OF MAHINOG', gold: 0, silver: 0, bronze: 0, total: 0, color: '#22c55e', elementary: emptyCategory(), secondary: emptyCategory() },
  { id: '1', name: 'DISTRICT OF MAMBAJAO', gold: 0, silver: 0, bronze: 0, total: 0, color: '#f97316', elementary: emptyCategory(), secondary: emptyCategory() },
  { id: '4', name: 'DISTRICT OF SAGAY', gold: 0, silver: 0, bronze: 0, total: 0, color: '#a855f7', elementary: emptyCategory(), secondary: emptyCategory() },
];

export const SPORTS_LIST = [
  "Arnis", "Athletics", "Badminton", "Baseball", "Basketball 5 on 5",
  "Basketball 3x3 Boys", "Basketball 3x3 Girls", "Chess", "Dance Sports",
  "Paragames", "Sepak Takraw", "Swimming", "Table Tennis", "Taekwondo",
  "Tennis Boys", "Tennis Girls", "Volleyball Boys", "Volleyball Girls",
  "Wrestling", "Wushu"
];

export const ICONS = {
  Gold: () => (
    <svg className="w-6 h-6 text-yellow-500" fill="currentColor" viewBox="0 0 20 20">
      <circle cx="10" cy="10" r="8" />
    </svg>
  ),
  Silver: () => (
    <svg className="w-6 h-6 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
      <circle cx="10" cy="10" r="8" />
    </svg>
  ),
  Bronze: () => (
    <svg className="w-6 h-6 text-orange-600" fill="currentColor" viewBox="0 0 20 20">
      <circle cx="10" cy="10" r="8" />
    </svg>
  ),
};
