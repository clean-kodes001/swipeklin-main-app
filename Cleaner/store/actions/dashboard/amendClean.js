// Cleaner/store/actions/dashboard/amendClean.js
//
// Same endpoint + behaviour as `amend.js` — kept as a separate file because
// some screens import from this path. Delegates to the shared action so the
// success toast + navigation stay consistent.
import { amend } from './amend';

export const amendClean = amend;
export default amendClean;