// Customer/src/lib/pagination.ts
import { getPaginatedItems } from '../state/actions/user/getPaginatedItems';

interface HandleViewMoreArgs {
  dispatch: any;
  pageUrl: string | null | undefined;
  distructurer: string;
  setNextPage: (url: string | null) => void;
  setPrevPage: (url: string | null) => void;
  setPage: (updater: (prev: any[]) => any[]) => void;
  setLastViewedList: (updater: (prev: any[]) => any[]) => void;
}

export const handleViewMore = ({
  dispatch,
  pageUrl,
  distructurer,
  setNextPage,
  setPrevPage,
  setPage,
  setLastViewedList,
}: HandleViewMoreArgs) => {
  if (!pageUrl) return;
  dispatch(
    getPaginatedItems({
      path: pageUrl,
      callBack: (payload: any) => {
        const bucket = payload?.[distructurer];
        const data = bucket?.data ?? [];
        setPage(prev => [...prev, ...data]);
        setLastViewedList(prev => [...prev, ...data]);
        setNextPage(bucket?.next_page_url ?? null);
        setPrevPage(bucket?.prev_page_url ?? null);
      },
    }),
  );
};