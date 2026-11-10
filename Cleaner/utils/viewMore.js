// Cleaner/utils/viewMore.js
/**
 * Fetches the next page of a paginated list and appends it.
 *
 * Used by History and Payments screens when the user taps "More":
 *   <Button onPress={() => handleViewMore({ dispatch, pageUrl: nextPage, distructurer: 'histories', setNextPage, setPrevPage, setPage: setList, setLastViewedList })} />
 *
 * The `distructurer` value matches the key the backend wraps results in
 * (`histories`, `payments`, etc.) — kept as-is (typo preserved) to match
 * every existing caller.
 */
import { Client } from '../config/client';

const PATH_BY_DISTRUCTURER = {
  histories: 'history',
  payments: 'payments',
};

export const handleViewMore = async ({
  dispatch,
  pageUrl,
  distructurer,
  setNextPage,
  setPrevPage,
  setPage,
  setLastViewedList,
}) => {
  if (!pageUrl) return;

  try {
    // `pageUrl` is either a full URL or a relative path; hand both to Client
    // via `fullPath` when it already starts with http, else as `path`.
    const isAbsolute = /^https?:\/\//i.test(pageUrl);
    const path = isAbsolute
      ? undefined
      : pageUrl.replace(/^\/+/, '');

    const response = await Client({
      method: 'GET',
      ...(isAbsolute ? { fullPath: pageUrl } : { path }),
    });

    const payload = response?.data ?? {};
    const rows =
      payload?.data ??
      payload?.[distructurer]?.data ??
      payload?.[distructurer] ??
      [];

    const next = payload?.next_page_url ?? null;
    const prev = payload?.prev_page_url ?? null;

    setPage(prevList => {
      const merged = [...(prevList ?? []), ...rows];
      if (setLastViewedList) setLastViewedList(merged);
      return merged;
    });

    if (setNextPage) setNextPage(next);
    if (setPrevPage) setPrevPage(prev);
  } catch (error) {
    console.warn('handleViewMore failed:', error?.message ?? error);
  }
};

export default handleViewMore;