/**
 * Role Helper Utilities
 * Provides consistent role checking across the app
 */

// Standard role values
export const ROLES = {
  OWNER: 'Owner',
  USER: 'User',
  ADMIN: 'Admin',
};

/**
 * Check if a role string matches Owner role
 * Handles case-insensitive comparison and whitespace
 * @param {string} role - The role to check
 * @returns {boolean}
 */
export const isOwnerRole = (role) => {
  if (!role) return false;
  const normalized = role.toString().trim().toLowerCase();
  return normalized === 'owner';
};

/**
 * Check if a role string matches User role
 * Handles case-insensitive comparison and whitespace
 * @param {string} role - The role to check
 * @returns {boolean}
 */
export const isUserRole = (role) => {
  if (!role) return false;
  const normalized = role.toString().trim().toLowerCase();
  return normalized === 'user';
};

/**
 * Check if a role string matches Admin role
 * Handles case-insensitive comparison and whitespace
 * @param {string} role - The role to check
 * @returns {boolean}
 */
export const isAdminRole = (role) => {
  if (!role) return false;
  const normalized = role.toString().trim().toLowerCase();
  return normalized === 'admin';
};

/**
 * Normalize role string to standard format
 * @param {string} role - The role to normalize
 * @returns {string} - Normalized role or empty string
 */
export const normalizeRole = (role) => {
  if (!role) return '';
  const normalized = role.toString().trim().toLowerCase();
  
  if (normalized === 'owner') return ROLES.OWNER;
  if (normalized === 'user') return ROLES.USER;
  if (normalized === 'admin') return ROLES.ADMIN;
  
  // Return original if no match (for debugging)
  return role.toString().trim();
};
