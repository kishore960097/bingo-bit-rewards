// src/config/roles.ts
// Role constants — must stay UPPERCASE to match the DB check constraint.
// IMPORTANT: this email list MUST match the list inside the Supabase trigger
//            (public.handle_new_user) exactly.

export type AppRole = 'ADMIN' | 'STUDENT';

/** Emails that receive the ADMIN role at sign-up.
 *  Keep in sync with the DB trigger (supabase SQL step 2). */
export const ADMIN_EMAILS: string[] = [
    'admin@bingo.edu',
    'kishorecjd@gmail.com',
];

export function getRoleForEmail(email: string): AppRole {
    return ADMIN_EMAILS.includes(email.toLowerCase().trim()) ? 'ADMIN' : 'STUDENT';
}

/** Role guard helpers — use after reading profile.role */
export const isAdmin = (role?: string | null): boolean => role === 'ADMIN';
export const isStudent = (role?: string | null): boolean => role === 'STUDENT';
